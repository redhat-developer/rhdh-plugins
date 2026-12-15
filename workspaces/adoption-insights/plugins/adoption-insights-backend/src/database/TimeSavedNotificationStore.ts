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
import {
  SummaryPeriod,
  TimeSavedFrequency,
  UserTimeSavedTotal,
} from '../types/notification';

const SENT_TABLE = 'time_saved_notifications';

/**
 * Smallest total that rounds to one minute. Totals below it would produce a
 * zero-minute summary, so those users are not returned.
 */
const MIN_SUMMARY_MINUTES = 0.5;

const MINUTES_SUM = 'COALESCE(SUM(CAST(events.value AS DOUBLE PRECISION)), 0)';

/**
 * Reads per-user time-saved totals for summary periods and records which
 * period was last sent to each user.
 *
 * All timestamps are ISO 8601 UTC strings in the `Date#toISOString()` format.
 * SQLite compares them as text, so they must match the stored event format.
 */
export class TimeSavedNotificationStore {
  constructor(private readonly db: Knex) {}

  /**
   * Returns every user, ordered by `userRef`, whose Scaffolder create events
   * in `period` add up to at least one minute and who have not been sent the
   * summary for this frequency and period yet.
   *
   * The result is one small row per user with runs in the period, about 1 MB
   * for 5,000 users, while the expensive part is scanning the period's events.
   * So it reads every user in one query, which scans the period once, instead
   * of paging, which would scan it again for every page.
   */
  async listDueTotals(options: {
    frequency: TimeSavedFrequency;
    period: SummaryPeriod;
  }): Promise<UserTimeSavedTotal[]> {
    const { frequency, period } = options;
    const db = this.db;

    const alreadySent = db(SENT_TABLE)
      .select(db.raw('1'))
      .whereRaw(`${SENT_TABLE}.user_ref = events.user_ref`)
      .andWhere(`${SENT_TABLE}.frequency`, frequency)
      .andWhere(`${SENT_TABLE}.period_end`, '>=', period.end);

    const query = db('events')
      .select(
        'events.user_ref',
        db.raw('CAST(COUNT(*) AS INTEGER) AS runs'),
        db.raw(`${MINUTES_SUM} AS minutes`),
      )
      .where({
        'events.plugin_id': 'scaffolder',
        'events.action': 'create',
        'events.subject': 'Task has been created',
      })
      .andWhere('events.created_at', '>=', period.start)
      .andWhere('events.created_at', '<', period.end)
      .andWhere('events.user_ref', 'like', 'user:%')
      .whereNotExists(alreadySent)
      .groupBy('events.user_ref')
      .havingRaw(`${MINUTES_SUM} >= ?`, [MIN_SUMMARY_MINUTES])
      // A stable order keeps the send order and the logs predictable.
      .orderBy('events.user_ref', 'asc');

    const rows: { user_ref: string; runs: unknown; minutes: unknown }[] =
      await query;

    return rows.map(row => ({
      userRef: row.user_ref,
      runs: Number(row.runs),
      minutes: Number(row.minutes),
    }));
  }

  /**
   * Records that the summary for the period ending at `periodEnd` was sent to
   * the user. Call only after the notifications service accepted the send.
   */
  async markSent(options: {
    userRef: string;
    frequency: TimeSavedFrequency;
    periodEnd: string;
    sentAt: string;
  }): Promise<void> {
    const { userRef, frequency, periodEnd, sentAt } = options;
    await this.db(SENT_TABLE)
      .insert({
        user_ref: userRef,
        frequency,
        period_end: periodEnd,
        sent_at: sentAt,
      })
      .onConflict(['user_ref', 'frequency'])
      .merge(['period_end', 'sent_at']);
  }
}
