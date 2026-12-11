/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { Knex } from 'knex';
import { Filters, EventDatabase, UserConfig } from '../event-database';
import { Event } from '../../models/Event';
import { LoggerService } from '@backstage/backend-plugin-api';
import {
  DailyUser,
  Grouping,
  ResponseData,
  ResponseWithGrouping,
  TimeSavedTotals,
} from '../../types/event';
import { convertToTargetTimezone } from '../../utils/date';

export abstract class BaseDatabaseAdapter implements EventDatabase {
  protected db: Knex;
  private readonly logger: LoggerService;
  protected filters?: Filters;
  protected config?: UserConfig;

  constructor(db: Knex, logger: LoggerService) {
    this.db = db;
    this.logger = logger;
  }

  setFilters(filters: Filters) {
    this.filters = filters;
    return this;
  }
  setConfig(config: UserConfig) {
    this.config = config;
    return this;
  }

  async insertFailedEvent(
    event: string,
    errorMessage: string,
    retryAttempts = 0,
  ) {
    const db = this.db;
    try {
      await db('failed_events').insert({
        event_data: event,
        error_message: errorMessage,
        retry_attempts: retryAttempts,
        created_at: new Date().toISOString(),
      });

      this.logger.info(`[DB] Failed event logged: ${event}`);
    } catch (error) {
      this.logger.error(`[DB] Error inserting failed event:`, error);
    }
  }

  async insertEvents(events: Event[]): Promise<void> {
    try {
      await this.db.transaction(async trx => {
        const evts = events.map(event => event.toJSON());
        await trx('events').insert(evts); // Bulk insert into events table ('events')
      });
      this.logger.info(
        `[DB] Successfully inserted ${events.length} events in bulk`,
      );
    } catch (error) {
      this.logger.error(`[DB] Error inserting batch:`, error);
      throw error; // Re-throw the error for retry handling
    }
  }

  protected selectFromEvents(
    queryBuilder: Knex.QueryBuilder,
    columns: (string | Knex.Raw<any>)[],
    dateRange?: [string, string],
  ): Knex.QueryBuilder {
    const query = queryBuilder
      .select(columns)
      .from('events')
      .andWhere('action', 'navigate');

    if (dateRange) {
      query.whereBetween('created_at', dateRange);
    }

    return query;
  }

  async getDailyUsers(): Promise<Knex.QueryBuilder> {
    this.ensureFiltersSet();
    const { start_date, end_date } = this.filters!;
    const db = this.db;

    const groupedEventsQuery = db('events')
      .select(
        db.raw(this.getDynamicDateGrouping({ useTimestamp: true })),
        'user_ref',
      )
      .whereBetween('created_at', [start_date, end_date])
      .groupByRaw('date, user_ref');

    const firstSeenQuery = db('events')
      .select('user_ref')
      .min('created_at as first_seen')
      .groupBy('user_ref');

    const query = db
      .from(db.raw('(?) as ge', [groupedEventsQuery]))
      .leftJoin(
        db.raw('(?) as fs', [firstSeenQuery]),
        'ge.user_ref',
        'fs.user_ref',
      )
      .select(
        'ge.date',
        db.raw('CAST(COUNT(*) as INTEGER) as total_users'),
        db.raw(
          `CAST(SUM(CASE WHEN fs.first_seen >= ${this.getFormatedDate(
            'ge.date',
          )} THEN 1 ELSE 0 END) as INTEGER) as new_users`,
        ),
        db.raw(
          `CAST(SUM(CASE WHEN fs.first_seen < ${this.getFormatedDate(
            'ge.date',
          )} THEN 1 ELSE 0 END) as INTEGER) as returning_users`,
        ),
      )
      .groupBy('ge.date')
      .orderBy('ge.date');

    return query.then(data => this.getResponseWithGrouping<DailyUser[]>(data));
  }

  async getUsers(): Promise<Knex.QueryBuilder> {
    this.ensureFiltersSet();
    const { start_date, end_date } = this.filters!;
    const db = this.db;
    const query = db('events')
      .select(db.raw('CAST(COUNT(*) as INTEGER) as logged_in_users'))
      .from(
        db('events')
          .select('user_ref')
          .whereBetween('created_at', [start_date, end_date])
          .groupBy('user_ref')
          .as('sub'),
      );

    return query.then(result => {
      const { licensedUsers } = this.config!;
      result[0] = { ...result[0], licensed_users: licensedUsers } as any;
      return this.getResponseData(result);
    });
  }

  private buildTemplateClickCountsQuery(
    dateRange: [string, string],
  ): Knex.QueryBuilder {
    const db = this.db;
    return db('events')
      .select(
        db.raw(`context->>'entityRef' AS entityref`),
        db.raw('CAST(COUNT(*) as INTEGER) AS count'),
        db.raw(this.getLastUsedDate()),
      )
      .where({
        action: 'click',
        subject: 'Create',
        plugin_id: 'scaffolder',
      })
      .whereBetween('created_at', dateRange)
      .groupByRaw('entityref');
  }

  private buildTemplateRunTotalsQuery(
    dateRange: [string, string],
  ): Knex.QueryBuilder {
    const db = this.db;
    return db('events')
      .select(
        db.raw(`context->>'entityRef' AS entityref`),
        db.raw('CAST(COUNT(*) as INTEGER) AS runs'),
        db.raw('COALESCE(SUM(CAST(value as DOUBLE PRECISION)), 0) AS minutes'),
      )
      .where({
        action: 'create',
        subject: 'Task has been created',
        plugin_id: 'scaffolder',
      })
      .whereBetween('created_at', dateRange)
      .whereRaw(`NULLIF(context->>'entityRef', '') IS NOT NULL`)
      .groupByRaw('entityref');
  }

  /**
   * Create-click buckets for each template, matching the top_plugins trend
   * series. Templates with no Create clicks are absent.
   */
  private buildTemplateClickTrendsQuery(
    dateRange: [string, string],
  ): Knex.QueryBuilder {
    const db = this.db;
    return db
      .with('trend_data', qb =>
        qb
          .select(
            db.raw(`context->>'entityRef' AS entityref`),
            db.raw(this.getDynamicDateGrouping({ useTimestamp: false })),
            db.raw('CAST(COUNT(*) as INTEGER) AS count'),
          )
          .from('events')
          .where({
            action: 'click',
            subject: 'Create',
            plugin_id: 'scaffolder',
          })
          .whereBetween('created_at', dateRange)
          .groupByRaw('entityref, date'),
      )
      .with('aggregated_trends', qb =>
        qb
          .select(
            'entityref',
            db.raw(`
              json(${this.getJsonAggregationQuery('date', 'count')}) AS trend,
              COALESCE((SELECT count FROM trend_data td WHERE td.entityref = t.entityref ORDER BY date LIMIT 1), 0) AS first_count,
              COALESCE((SELECT count FROM trend_data td WHERE td.entityref = t.entityref ORDER BY date DESC LIMIT 1), 0) AS last_count
            `),
          )
          .from('trend_data AS t')
          .groupBy('entityref'),
      )
      .select(
        'entityref',
        'trend',
        db.raw(`
          CASE
          WHEN first_count = 0 THEN NULL
          ELSE ROUND(((last_count - first_count) * 100.0) / NULLIF(first_count, 0), 2)
          END AS trend_percentage
        `),
      )
      .from('aggregated_trends');
  }

  private buildTopTemplatesByClicksQuery(
    dateRange: [string, string],
    limit: number,
  ): Knex.QueryBuilder {
    const db = this.db;
    const clicks = this.buildTemplateClickCountsQuery(dateRange)
      .orderBy('count', 'desc')
      .limit(limit)
      .as('template_clicks');
    const runs =
      this.buildTemplateRunTotalsQuery(dateRange).as('template_runs');
    const trends =
      this.buildTemplateClickTrendsQuery(dateRange).as('template_trends');

    return db
      .from(clicks)
      .leftJoin(runs, 'template_clicks.entityref', 'template_runs.entityref')
      .leftJoin(
        trends,
        'template_clicks.entityref',
        'template_trends.entityref',
      )
      .select(
        'template_clicks.entityref',
        'template_clicks.count',
        'template_clicks.last_used',
        db.raw('COALESCE(template_runs.runs, 0) AS runs'),
        db.raw('COALESCE(template_runs.minutes, 0) AS minutes'),
        'template_trends.trend',
        'template_trends.trend_percentage',
      )
      .orderBy('template_clicks.count', 'desc');
  }

  private buildTopTemplatesByRunsQuery(
    dateRange: [string, string],
    limit: number,
  ): Knex.QueryBuilder {
    const db = this.db;
    const runs = this.buildTemplateRunTotalsQuery(dateRange)
      .orderBy('runs', 'desc')
      .limit(limit)
      .as('template_runs');
    const clicks =
      this.buildTemplateClickCountsQuery(dateRange).as('template_clicks');
    const trends =
      this.buildTemplateClickTrendsQuery(dateRange).as('template_trends');

    return db
      .from(runs)
      .leftJoin(clicks, 'template_runs.entityref', 'template_clicks.entityref')
      .leftJoin(trends, 'template_runs.entityref', 'template_trends.entityref')
      .select(
        'template_runs.entityref',
        db.raw('COALESCE(template_clicks.count, 0) AS count'),
        'template_clicks.last_used',
        'template_runs.runs',
        'template_runs.minutes',
        'template_trends.trend',
        'template_trends.trend_percentage',
      )
      .orderBy('template_runs.runs', 'desc');
  }

  async getTopTemplates(): Promise<Knex.QueryBuilder> {
    this.ensureFiltersSet();
    const { start_date, end_date, limit, sort_by } = this.filters!;
    const dateRange: [string, string] = [start_date, end_date];
    const rowLimit = Number(limit) || 3;
    const query =
      sort_by === 'runs'
        ? this.buildTopTemplatesByRunsQuery(dateRange, rowLimit)
        : this.buildTopTemplatesByClicksQuery(dateRange, rowLimit);

    const data = await query;
    const rows = this.transformJson(
      data.map((row: Record<string, unknown>) => ({
        ...row,
        count: Number(row.count),
        runs: Number(row.runs),
        minutes: Number(row.minutes),
      })),
      'trend',
    );
    for (const row of rows) {
      if (Array.isArray(row.trend)) {
        row.trend.sort((left: { date: string }, right: { date: string }) =>
          String(left.date).localeCompare(String(right.date)),
        );
      }
    }
    return this.getResponseData(rows, 'last_used');
  }

  async getTimeSaved(): Promise<TimeSavedTotals> {
    this.ensureFiltersSet();
    const { start_date, end_date } = this.filters!;
    const query = this.db('events')
      .select(
        this.db.raw('CAST(COUNT(*) as INTEGER) AS runs'),
        this.db.raw('CAST(COUNT(value) as INTEGER) AS runs_with_estimate'),
        this.db.raw(
          'COALESCE(SUM(CAST(value as DOUBLE PRECISION)), 0) AS minutes',
        ),
      )
      .where({
        action: 'create',
        subject: 'Task has been created',
        plugin_id: 'scaffolder',
      })
      .whereBetween('created_at', [start_date, end_date]);

    const rows = await query;
    return this.getResponseData(
      rows.map(row => ({
        minutes: Number(row.minutes),
        runs: Number(row.runs),
        runs_with_estimate: Number(row.runs_with_estimate),
      })),
    );
  }

  async getTopSearches(): Promise<Knex.QueryBuilder> {
    const db = this.db;
    this.ensureFiltersSet();
    const { start_date, end_date, limit } = this.filters!;
    const query = db('events')
      .select(
        db.raw(this.getDynamicDateGrouping({ useTimestamp: true })),
        db.raw('CAST(COUNT(*) as INTEGER) AS count'),
      )
      .whereBetween('created_at', [start_date, end_date])
      .andWhere('action', 'search')
      .groupByRaw('date')
      .orderBy('date', 'asc')
      .limit(Number(limit) || 3);

    return query.then(data => this.getResponseWithGrouping(data));
  }

  private applyTechDocsFilters(
    query: Knex.QueryBuilder,
    dateRange: [string, string],
  ): Knex.QueryBuilder {
    return query
      .whereBetween('created_at', dateRange)
      .andWhere('action', 'navigate')
      .andWhere('plugin_id', 'techdocs');
  }

  private buildTechDocsViewsQuery(
    dateRange: [string, string],
  ): Knex.QueryBuilder {
    const db = this.db;
    const query = db('events').select(
      db.raw('CAST(COUNT(*) as INTEGER) AS count'),
      db.raw(this.getLastUsedDate()),
      db.raw(`COALESCE(LOWER(attributes->>'kind'), '') AS kind`),
      db.raw(`COALESCE(attributes->>'name', '') AS name`),
      db.raw(`COALESCE(attributes->>'namespace', '') AS namespace`),
    );
    return this.applyTechDocsFilters(query, dateRange).groupByRaw(
      'name, kind, namespace',
    );
  }

  /**
   * TechDocs visit buckets for each docs entity. The percent compares the
   * first date bucket with the last, the same way top_plugins does.
   */
  private buildTechDocsTrendsQuery(
    dateRange: [string, string],
  ): Knex.QueryBuilder {
    const db = this.db;
    const sameEntity = `
      td.kind = t.kind
      AND td.name = t.name
      AND td.namespace = t.namespace
    `;

    return db
      .with('trend_data', qb => {
        qb.select(
          db.raw(`COALESCE(LOWER(attributes->>'kind'), '') AS kind`),
          db.raw(`COALESCE(attributes->>'name', '') AS name`),
          db.raw(`COALESCE(attributes->>'namespace', '') AS namespace`),
          db.raw(this.getDynamicDateGrouping({ useTimestamp: false })),
          db.raw('CAST(COUNT(*) as INTEGER) AS count'),
        ).from('events');
        this.applyTechDocsFilters(qb, dateRange).groupByRaw(
          'name, kind, namespace, date',
        );
      })
      .with('aggregated_trends', qb =>
        qb
          .select(
            'kind',
            'name',
            'namespace',
            db.raw(`
              json(${this.getJsonAggregationQuery('date', 'count')}) AS trend,
              COALESCE((SELECT count FROM trend_data td WHERE ${sameEntity} ORDER BY date LIMIT 1), 0) AS first_count,
              COALESCE((SELECT count FROM trend_data td WHERE ${sameEntity} ORDER BY date DESC LIMIT 1), 0) AS last_count
            `),
          )
          .from('trend_data AS t')
          .groupByRaw('kind, name, namespace'),
      )
      .select(
        'kind',
        'name',
        'namespace',
        'trend',
        db.raw(`
          CASE
          WHEN first_count = 0 THEN NULL
          ELSE ROUND(((last_count - first_count) * 100.0) / NULLIF(first_count, 0), 2)
          END AS trend_percentage
        `),
      )
      .from('aggregated_trends');
  }

  async getTopTechDocsViews(): Promise<Knex.QueryBuilder> {
    this.ensureFiltersSet();
    const { start_date, end_date, limit } = this.filters!;
    const dateRange: [string, string] = [start_date, end_date];
    const db = this.db;
    const views = this.buildTechDocsViewsQuery(dateRange)
      .orderBy('count', 'desc')
      .limit(Number(limit) || 3)
      .as('techdocs_views');
    const trends =
      this.buildTechDocsTrendsQuery(dateRange).as('techdocs_trends');

    const data = await db
      .from(views)
      .leftJoin(trends, function joinTechDocs() {
        this.on('techdocs_views.kind', 'techdocs_trends.kind')
          .andOn('techdocs_views.name', 'techdocs_trends.name')
          .andOn('techdocs_views.namespace', 'techdocs_trends.namespace');
      })
      .select(
        'techdocs_views.kind',
        'techdocs_views.name',
        'techdocs_views.namespace',
        'techdocs_views.last_used',
        'techdocs_views.count',
        'techdocs_trends.trend',
        'techdocs_trends.trend_percentage',
      )
      .orderBy('techdocs_views.count', 'desc');

    const rows = this.transformJson(data, 'trend');
    for (const row of rows) {
      if (Array.isArray(row.trend)) {
        row.trend.sort((left: { date: string }, right: { date: string }) =>
          String(left.date).localeCompare(String(right.date)),
        );
      }
      row.count = Number(row.count);
    }
    return this.getResponseData(rows, 'last_used');
  }

  private applyCatalogEntityFilters(
    query: Knex.QueryBuilder,
    dateRange: [string, string],
    kind?: string,
  ): Knex.QueryBuilder {
    const db = this.db;
    query
      .whereBetween('created_at', dateRange)
      .andWhere(db.raw(`attributes->>'kind' IS NOT NULL`))
      .andWhere('action', 'navigate')
      .andWhere('plugin_id', 'catalog');
    if (kind) {
      query.andWhere(db.raw(`LOWER(attributes->>'kind') = ?`, [kind]));
    }
    return query;
  }

  private buildCatalogEntityViewsQuery(
    dateRange: [string, string],
    kind?: string,
  ): Knex.QueryBuilder {
    const db = this.db;
    const query = db('events').select(
      'plugin_id',
      db.raw(`LOWER(attributes->>'kind') AS kind`),
      db.raw(`attributes->>'name' AS name`),
      db.raw(`attributes->>'namespace' AS namespace`),
      db.raw(this.getLastUsedDate()),
      db.raw('CAST(COUNT(*) as INTEGER) AS count'),
    );
    return this.applyCatalogEntityFilters(query, dateRange, kind).groupByRaw(
      'plugin_id, kind, name, namespace',
    );
  }

  /**
   * Catalog-page visit buckets for each entity. The percent compares the
   * first date bucket with the last, the same way top_plugins does.
   */
  private buildCatalogEntityTrendsQuery(
    dateRange: [string, string],
    kind?: string,
  ): Knex.QueryBuilder {
    const db = this.db;
    const sameEntity = `
      td.plugin_id = t.plugin_id
      AND td.kind = t.kind
      AND td.name = t.name
      AND COALESCE(td.namespace, '') = COALESCE(t.namespace, '')
    `;

    return db
      .with('trend_data', qb => {
        qb.select(
          'plugin_id',
          db.raw(`LOWER(attributes->>'kind') AS kind`),
          db.raw(`attributes->>'name' AS name`),
          db.raw(`attributes->>'namespace' AS namespace`),
          db.raw(this.getDynamicDateGrouping({ useTimestamp: false })),
          db.raw('CAST(COUNT(*) as INTEGER) AS count'),
        ).from('events');
        this.applyCatalogEntityFilters(qb, dateRange, kind).groupByRaw(
          'plugin_id, kind, name, namespace, date',
        );
      })
      .with('aggregated_trends', qb =>
        qb
          .select(
            'plugin_id',
            'kind',
            'name',
            'namespace',
            db.raw(`
              json(${this.getJsonAggregationQuery('date', 'count')}) AS trend,
              COALESCE((SELECT count FROM trend_data td WHERE ${sameEntity} ORDER BY date LIMIT 1), 0) AS first_count,
              COALESCE((SELECT count FROM trend_data td WHERE ${sameEntity} ORDER BY date DESC LIMIT 1), 0) AS last_count
            `),
          )
          .from('trend_data AS t')
          .groupByRaw('plugin_id, kind, name, namespace'),
      )
      .select(
        'plugin_id',
        'kind',
        'name',
        'namespace',
        'trend',
        db.raw(`
          CASE
          WHEN first_count = 0 THEN NULL
          ELSE ROUND(((last_count - first_count) * 100.0) / NULLIF(first_count, 0), 2)
          END AS trend_percentage
        `),
      )
      .from('aggregated_trends');
  }

  async getTopCatalogEntitiesViews(): Promise<Knex.QueryBuilder> {
    this.ensureFiltersSet();
    const { start_date, end_date, limit, kind } = this.filters!;
    const dateRange: [string, string] = [start_date, end_date];
    const db = this.db;
    const views = this.buildCatalogEntityViewsQuery(dateRange, kind)
      .orderBy('count', 'desc')
      .limit(Number(limit) || 3)
      .as('catalog_views');
    const trends = this.buildCatalogEntityTrendsQuery(dateRange, kind).as(
      'catalog_trends',
    );

    const data = await db
      .from(views)
      .leftJoin(trends, function joinCatalogEntity() {
        this.on('catalog_views.plugin_id', 'catalog_trends.plugin_id')
          .andOn('catalog_views.kind', 'catalog_trends.kind')
          .andOn('catalog_views.name', 'catalog_trends.name')
          .andOn(
            db.raw(
              `COALESCE(catalog_views.namespace, '') = COALESCE(catalog_trends.namespace, '')`,
            ),
          );
      })
      .select(
        'catalog_views.plugin_id',
        'catalog_views.kind',
        'catalog_views.name',
        'catalog_views.namespace',
        'catalog_views.last_used',
        'catalog_views.count',
        'catalog_trends.trend',
        'catalog_trends.trend_percentage',
      )
      .orderBy('catalog_views.count', 'desc');

    const rows = this.transformJson(data, 'trend');
    for (const row of rows) {
      if (Array.isArray(row.trend)) {
        row.trend.sort((left: { date: string }, right: { date: string }) =>
          String(left.date).localeCompare(String(right.date)),
        );
      }
      row.count = Number(row.count);
    }
    return this.getResponseData(rows, 'last_used');
  }

  async getTopPluginViews(): Promise<Knex.QueryBuilder> {
    this.ensureFiltersSet();
    const { start_date, end_date, limit = 3 } = this.filters!;
    const dateRange: [string, string] = [start_date, end_date];
    const db = this.db;

    // return grouped plugin counts by date.
    const getTrendDataQuery = (qb: Knex.QueryBuilder) => {
      const trend_data_columns = [
        'plugin_id',
        db.raw(this.getDynamicDateGrouping({ useTimestamp: false })),
        db.raw('CAST(COUNT(*) as INTEGER) AS count'),
      ];

      return this.selectFromEvents(qb, trend_data_columns, dateRange).groupBy(
        'plugin_id',
        'date',
      );
    };

    // return grouped plugin counts
    const getPluginCountsQuery = (qb: Knex.QueryBuilder) => {
      const plugin_counts_columns = [
        'plugin_id',
        db.raw('CAST(COUNT(*) as INTEGER) AS visit_count'),
      ];
      return this.selectFromEvents(
        qb,
        plugin_counts_columns,
        dateRange,
      ).groupBy('plugin_id');
    };

    // return aggregated trends JSON object and first_count, last_count to calculate the trend percentage
    const getAggregatedTrendsQuery = (qb: Knex.QueryBuilder) => {
      return qb
        .select([
          'plugin_id',
          db.raw(`
                json(${this.getJsonAggregationQuery('date', 'count')}) AS trend,
                COALESCE((SELECT count FROM trend_data td WHERE td.plugin_id = t.plugin_id ORDER BY date LIMIT 1),0) AS first_count,
                COALESCE((SELECT count FROM trend_data td WHERE td.plugin_id = t.plugin_id ORDER BY date DESC LIMIT 1),0) AS last_count
                `),
        ])
        .from('trend_data AS t')
        .groupBy('plugin_id');
    };

    // Main query to get top plugins counts, trends for the given date range.
    const query = db
      .with('trend_data', qb => getTrendDataQuery(qb))
      .with('plugin_counts', qb => getPluginCountsQuery(qb))
      .with('aggregated_trends', qb => getAggregatedTrendsQuery(qb))
      .select([
        'p.plugin_id',
        'p.visit_count',
        't.trend',
        db.raw(`
            CASE
            WHEN t.first_count = 0 THEN NULL
            ELSE ROUND(((t.last_count - t.first_count) * 100.0) / NULLIF(t.first_count, 0), 2)
            END AS trend_percentage
        `),
      ])
      .from('plugin_counts AS p')
      .leftJoin('aggregated_trends AS t', 'p.plugin_id', 't.plugin_id')
      .orderBy('p.visit_count', 'desc')
      .limit(limit);

    return query.then(data => {
      return this.getResponseWithGrouping(
        this.transformJson(data, 'trend'),
        'trend',
      );
    });
  }

  abstract getDate(): string;
  abstract getLastUsedDate(): string;
  abstract isJsonSupported(): boolean;
  abstract isTimezoneSupported(): boolean;
  abstract isPartitionSupported(): boolean;
  abstract getDateBetweenQuery(): string;
  abstract getDynamicDateGrouping(options?: {
    onlyText?: boolean;
    useTimestamp?: boolean;
  }): Grouping | string;
  abstract getFormatedDate(column: string): string;
  abstract getJsonAggregationQuery(...args: any[]): string;

  // Helper methods
  transformDateRange(dateRange: [string, string]): [string, string] {
    return dateRange;
  }

  transformJson(data: any[], jsonField: string): any {
    return data.map((row: any) => ({
      ...row,
      [jsonField]: row[jsonField]
        ? JSON.parse(JSON.stringify(row[jsonField]))
        : null,
    }));
  }

  modifyDateInObject<T extends any>(
    obj: T & { [key: string]: string | number },
    datePath: string = 'date',
  ) {
    if (obj[datePath]) {
      return {
        ...obj,
        ...(this.isTimezoneSupported()
          ? {
              [datePath]: convertToTargetTimezone(
                obj[datePath] as string,
                this.filters?.timezone,
              ),
            }
          : {}),
      };
    }
    return obj;
  }

  getResponseData<T extends any[]>(
    data: T,
    datePath: string = 'date',
  ): ResponseData<T> {
    return {
      data: data.map(d => {
        if (Array.isArray(d[datePath])) {
          return {
            ...d,
            [datePath]: d[datePath].map((dp: any) =>
              this.modifyDateInObject(dp),
            ),
          };
        }
        return this.modifyDateInObject(d, datePath);
      }) as T,
    };
  }

  getResponseWithGrouping = <T extends any[]>(
    data: T,
    datePath: string = 'date',
  ): ResponseWithGrouping<T> => {
    const grouping = this.getDynamicDateGrouping({
      onlyText: true,
    }) as Grouping;

    if (grouping === 'hourly') {
      return {
        grouping,
        data: data.map(d => {
          if (Array.isArray(d[datePath])) {
            return {
              ...d,
              [datePath]: d[datePath].map((dp: any) =>
                this.modifyDateInObject(dp),
              ),
            };
          }
          return this.modifyDateInObject(d, datePath);
        }) as T,
      };
    }

    return {
      grouping,
      data,
    };
  };

  ensureFiltersSet() {
    if (!this.filters) {
      throw new Error(
        'Filters must be set using setFilters() before calling methods.',
      );
    }
  }
}
