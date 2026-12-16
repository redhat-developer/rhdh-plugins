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

import type {
  BackstageCredentials,
  BackstageUserPrincipal,
  CacheService,
  HttpAuthService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import type { Entity } from '@backstage/catalog-model';
import type { CatalogService } from '@backstage/plugin-catalog-node';
import type { JsonValue } from '@backstage/types';
import {
  type SecurityRemediationBinding,
  type SecurityRemediationCoverage,
  type SecurityRemediationSourceStatus,
  type SecurityRemediationSourceSummary,
  type SecurityRemediationSummary,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';
import {
  AuthorizeResult,
  type BasicPermission,
  type PermissionEvaluator,
} from '@backstage/plugin-permission-common';
import express from 'express';
import Router from 'express-promise-router';

import type { SecurityRemediationRuntimeConfig } from './config';
import { resolveEntityBinding } from './binding';
import { buildCoverage } from './coverage';
import {
  buildDevSpacesUrl,
  devfilePathFromEntity,
  repositoryUrlFromEntity,
} from './devspaces';
import {
  securityRemediationSbomReadPermission,
  securityRemediationSbomUploadPermission,
} from './permissions';
import {
  ProviderError,
  type SbomRecord,
  type RemediationProvider,
  type SbomSource,
} from './providers/types';

const SUMMARY_TTL_MS = 60_000;
const SBOM_LIST_TTL_MS = 30_000;
const BINDING_TTL_MS = 60_000;
const COVERAGE_TTL_MS = 300_000;

export interface RouterOptions {
  logger: LoggerService;
  httpAuth: HttpAuthService;
  cache: CacheService;
  catalog: CatalogService;
  config: SecurityRemediationRuntimeConfig;
  /** Required SBOM source (TPA today). */
  source: SbomSource;
  /** Optional remediation providers, in configuration order. */
  providers: RemediationProvider[];
  /** Permission evaluator; reads and uploads are authorized before any cache. */
  permissions: PermissionEvaluator;
}

/**
 * Checks one permission for the caller.
 *
 * The check happens before cache lookups so a cached payload is never served
 * to a caller that may not read it.
 */
type AuthorizeOptions = Parameters<PermissionEvaluator['authorize']>[1];

async function isAllowed(
  evaluator: PermissionEvaluator,
  permission: BasicPermission,
  credentials: BackstageCredentials<BackstageUserPrincipal>,
): Promise<boolean> {
  // The credentials are required at runtime: without them the service cannot
  // mint an on-behalf-of token and the permission backend answers 401.
  const [decision] = await evaluator.authorize([{ permission }], {
    credentials,
  } as AuthorizeOptions);
  return decision.result === AuthorizeResult.ALLOW;
}

function sendForbidden(res: express.Response, message: string): void {
  sendError(res, 403, 'FORBIDDEN', message);
}

function sendError(
  res: express.Response,
  status: number,
  code: string,
  message: string,
): void {
  res.status(status).json({ error: { code, message } });
}

function userEntityRef(
  credentials: BackstageCredentials<BackstageUserPrincipal>,
): string {
  return credentials.principal.userEntityRef;
}

function mapProviderError(res: express.Response, error: unknown): boolean {
  if (error instanceof ProviderError) {
    sendError(res, error.status ?? 502, error.code, error.message);
    return true;
  }
  return false;
}

async function listComponents(
  catalog: CatalogService,
  credentials: BackstageCredentials,
): Promise<Entity[]> {
  const items: Entity[] = [];
  let cursor: string | undefined;

  do {
    const page = await catalog.queryEntities(
      cursor
        ? { cursor, limit: 500 }
        : { filter: { kind: 'component' }, limit: 500 },
      { credentials },
    );
    items.push(...page.items);
    cursor = page.pageInfo.nextCursor;
  } while (cursor);

  return items;
}

function sourceStatus(
  source: SbomSource,
  error?: unknown,
): SecurityRemediationSourceStatus {
  return error
    ? {
        id: source.id,
        type: source.type,
        status: 'unavailable',
        error: error instanceof Error ? error.message : String(error),
      }
    : { id: source.id, type: source.type, status: 'available' };
}

/** Builds the plugin router. */
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const {
    logger,
    httpAuth,
    cache,
    catalog,
    config,
    source,
    providers,
    permissions,
  } = options;
  const router = Router();

  /** Applies every configured remediation provider to a source summary. */
  const enrich = async (
    summary: SecurityRemediationSummary,
  ): Promise<SecurityRemediationSummary> => {
    let enriched = summary;
    for (const provider of providers) {
      try {
        enriched = await provider.enrich(enriched);
      } catch (error) {
        logger.warn(
          `Remediation provider ${provider.id} failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return enriched;
  };

  router.use(express.json({ limit: '50mb' }));

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/sboms', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (
      !(await isAllowed(
        permissions,
        securityRemediationSbomReadPermission,
        credentials,
      ))
    ) {
      sendForbidden(res, 'You do not have permission to read SBOM data');
      return;
    }

    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const requested = Number(req.query.limit ?? 20);
    const limit = Number.isFinite(requested)
      ? Math.min(Math.max(requested, 1), 100)
      : 20;

    const cacheKey = `security-remediation:sboms:${userEntityRef(
      credentials,
    )}:${q ?? ''}:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const items = await source.listSboms({ q, limit });
      const body = { items };
      await cache.set(cacheKey, body as unknown as JsonValue, {
        ttl: SBOM_LIST_TTL_MS,
      });
      res.json(body);
    } catch (error) {
      if (!mapProviderError(res, error)) {
        throw error;
      }
    }
  });

  router.get('/summary', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (
      !(await isAllowed(
        permissions,
        securityRemediationSbomReadPermission,
        credentials,
      ))
    ) {
      sendForbidden(res, 'You do not have permission to read SBOM data');
      return;
    }

    const entityRef =
      typeof req.query.entityRef === 'string' ? req.query.entityRef : '';
    const sbomId = typeof req.query.sbomId === 'string' ? req.query.sbomId : '';

    if (!entityRef) {
      sendError(res, 400, 'ENTITY_REF_REQUIRED', 'entityRef is required');
      return;
    }
    if (!sbomId) {
      sendError(res, 400, 'SBOM_ID_REQUIRED', 'sbomId is required');
      return;
    }

    // Component access is checked before the cache: a cached summary is only
    // served to a caller who may see the component it belongs to.
    const entity = await catalog
      .getEntityByRef(entityRef, { credentials })
      .catch(() => undefined);
    if (!entity) {
      sendError(
        res,
        404,
        'ENTITY_NOT_FOUND',
        `No catalog entity matches ${entityRef}`,
      );
      return;
    }

    const cacheKey = `security-remediation:summary:${userEntityRef(
      credentials,
    )}:${entityRef}:${sbomId}`;
    const cached = (await cache.get(cacheKey)) as unknown as
      | SecurityRemediationSummary
      | undefined;
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const summary = await source.getSummary(entityRef, sbomId);
      const enriched = await enrich(summary);
      await cache.set(cacheKey, enriched as unknown as JsonValue, {
        ttl: SUMMARY_TTL_MS,
      });
      res.json(enriched);
    } catch (error) {
      if (!mapProviderError(res, error)) {
        throw error;
      }
    }
  });

  router.get('/coverage', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (
      !(await isAllowed(
        permissions,
        securityRemediationSbomReadPermission,
        credentials,
      ))
    ) {
      sendForbidden(res, 'You do not have permission to read SBOM data');
      return;
    }
    const refresh = req.query.refresh === '1';
    const cacheKey = `security-remediation:coverage:${userEntityRef(
      credentials,
    )}`;

    if (!refresh) {
      const cached = await cache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }
    }

    const components = await listComponents(catalog, credentials);
    const statuses: SecurityRemediationSourceStatus[] = [];

    let coverage: SecurityRemediationCoverage;
    let cacheable = true;
    try {
      const [inventory, sourceSummary] = await Promise.all([
        source.listSbomInventory(),
        source.getSourceSummary().catch(error => {
          logger.warn(
            `Source summary ${source.id} could not be queried: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          return undefined;
        }),
      ]);
      statuses.push(sourceStatus(source));
      const newestSbom = inventory.items.reduce<SbomRecord | undefined>(
        (newest, item) => {
          if (!newest) {
            return item;
          }
          return (Date.parse(item.ingestedAt ?? '') || 0) >
            (Date.parse(newest.ingestedAt ?? '') || 0)
            ? item
            : newest;
        },
        undefined,
      );
      const summary: SecurityRemediationSourceSummary = {
        lastSbom: newestSbom
          ? {
              id: newestSbom.id,
              name: newestSbom.name,
              ingestedAt: newestSbom.ingestedAt,
              url: config.tpa.uiBaseUrl
                ? `${config.tpa.uiBaseUrl}/sboms/${encodeURIComponent(
                    newestSbom.id,
                  )}`
                : undefined,
            }
          : undefined,
        advisories: sourceSummary?.advisories,
      };
      coverage = buildCoverage({
        components,
        sboms: inventory.items,
        provider: source.id,
        sources: statuses,
        inventoryTruncated: inventory.truncated,
      });
      coverage.sourceSummary = summary;
    } catch (error) {
      // Still list the catalog so the page can show which components exist
      // and why coverage is unavailable. Do not cache a failed query: a
      // corrected configuration should be visible on the next request.
      cacheable = false;
      logger.warn(
        `SBOM source ${source.id} could not be queried: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      statuses.push(sourceStatus(source, error));
      coverage = buildCoverage({
        components,
        sboms: [],
        sources: statuses,
        unavailableReason:
          'The SBOM source could not be queried; coverage is unknown',
      });
    }

    if (cacheable) {
      await cache.set(cacheKey, coverage as unknown as JsonValue, {
        ttl: COVERAGE_TTL_MS,
      });
    }
    res.json(coverage);
  });

  router.get('/binding', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (
      !(await isAllowed(
        permissions,
        securityRemediationSbomReadPermission,
        credentials,
      ))
    ) {
      sendForbidden(res, 'You do not have permission to read SBOM data');
      return;
    }
    const entityRef =
      typeof req.query.entityRef === 'string' ? req.query.entityRef : '';

    if (!entityRef) {
      sendError(res, 400, 'ENTITY_REF_REQUIRED', 'entityRef is required');
      return;
    }

    const refresh = req.query.refresh === '1';
    const cacheKey = `security-remediation:binding:${userEntityRef(
      credentials,
    )}:${entityRef}`;
    if (!refresh) {
      const cached = await cache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }
    }

    const entity = await catalog
      .getEntityByRef(entityRef, { credentials })
      .catch(() => undefined);
    if (!entity) {
      sendError(
        res,
        404,
        'ENTITY_NOT_FOUND',
        `No catalog entity matches ${entityRef}`,
      );
      return;
    }

    try {
      const inventory = await source.listSbomInventory();
      const { binding, inventoryTruncated } = resolveEntityBinding({
        entity,
        sboms: inventory.items,
        provider: source.id,
        sources: [sourceStatus(source)],
        inventoryTruncated: inventory.truncated,
      });
      const repositoryUrl = repositoryUrlFromEntity(entity);
      const devspacesUrl =
        repositoryUrl && config.devspaces.baseUrl
          ? buildDevSpacesUrl({
              baseUrl: config.devspaces.baseUrl,
              repositoryUrl,
              editor: config.devspaces.editor,
              devfilePath: devfilePathFromEntity(entity),
            })
          : undefined;
      const payload: SecurityRemediationBinding = {
        ...binding,
        repositoryUrl,
        devspacesUrl,
        inventoryTruncated: inventoryTruncated || undefined,
      };

      await cache.set(cacheKey, payload as unknown as JsonValue, {
        ttl: BINDING_TTL_MS,
      });
      res.json(payload);
    } catch (error) {
      if (!mapProviderError(res, error)) {
        throw error;
      }
    }
  });

  router.post('/sbom', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (
      !(await isAllowed(
        permissions,
        securityRemediationSbomUploadPermission,
        credentials,
      ))
    ) {
      sendForbidden(res, 'You do not have permission to upload an SBOM');
      return;
    }

    const format = req.query.format === 'spdx' ? 'spdx' : 'cyclonedx';
    const document = req.body;
    if (
      !document ||
      typeof document !== 'object' ||
      Array.isArray(document) ||
      Object.keys(document).length === 0
    ) {
      sendError(
        res,
        400,
        'INVALID_SBOM',
        'Request body must be a CycloneDX document',
      );
      return;
    }

    try {
      const result = await source.uploadSbom(document, format);
      res.status(201).json({ id: result.id, documentId: result.documentId });
    } catch (error) {
      if (!mapProviderError(res, error)) {
        throw error;
      }
    }
  });

  router.use(
    (
      error: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      logger.error(`Unhandled Security remediation error: ${error.message}`);
      if (!res.headersSent) {
        sendError(
          res,
          500,
          'SECURITY_REMEDIATION_INTERNAL_ERROR',
          error.message,
        );
      }
    },
  );

  return router;
}
