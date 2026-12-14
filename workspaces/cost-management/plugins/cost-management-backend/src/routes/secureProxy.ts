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

import type { RequestHandler, Request } from 'express';
import type { RouterOptions } from '../models/RouterOptions';
import {
  authorize,
  filterAuthorizedClustersAndProjects,
} from '../util/checkPermissions';
import {
  rosPluginPermissions,
  costPluginPermissions,
} from '@red-hat-developer-hub/plugin-cost-management-common/permissions';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { getTokenFromApi, SsoAuthenticationError } from '../util/tokenUtil';
import { DEFAULT_COST_MANAGEMENT_PROXY_BASE_URL } from '../util/constant';
import { resolveActor, emitAuditLog } from '../util/auditLog';

const CACHE_TTL = 15 * 60 * 1000;

interface AccessResult {
  decision: string;
  clusterFilters: string[];
  projectFilters: string[];
  filterStyle: 'ros' | 'cost';
}

/**
 * Determines the RBAC scope for a given proxy path and resolves
 * the authorized cluster/project filters server-side.
 */
async function resolveAccess(
  req: Request,
  proxyPath: string,
  options: RouterOptions,
): Promise<AccessResult> {
  const isOptimizations = proxyPath.startsWith('recommendations/');

  if (isOptimizations) {
    return resolveOptimizationsAccess(req, options);
  }
  return resolveCostManagementAccess(req, options);
}

interface CacheConfig {
  clusterKey: string;
  projectKey: string;
}

type DataFetcher = (
  options: RouterOptions,
) => Promise<{ clusters: Record<string, string>; projects: string[] } | null>;

/**
 * Common RBAC resolution: check plugin-level permission, fetch + cache
 * cluster/project data, filter authorised entries, and return the result.
 */
async function resolveAccessForSection(
  req: Request,
  options: RouterOptions,
  pluginPerms: typeof rosPluginPermissions,
  filterStyle: AccessResult['filterStyle'],
  cacheKeys: CacheConfig,
  fetchData: DataFetcher,
): Promise<AccessResult> {
  const { permissions, httpAuth, cache } = options;
  const deny = (): AccessResult => ({
    decision: 'DENY',
    clusterFilters: [],
    projectFilters: [],
    filterStyle,
  });

  const pluginDecision = await authorize(
    req,
    pluginPerms,
    permissions,
    httpAuth,
  );
  if (pluginDecision.result === AuthorizeResult.ALLOW) {
    return {
      decision: 'ALLOW',
      clusterFilters: [],
      projectFilters: [],
      filterStyle,
    };
  }

  let clusterDataMap: Record<string, string> = {};
  let allProjects: string[] = [];

  const cachedClusters = (await cache.get(cacheKeys.clusterKey)) as
    | Record<string, string>
    | undefined;
  const cachedProjects = (await cache.get(cacheKeys.projectKey)) as
    | string[]
    | undefined;

  if (cachedClusters && cachedProjects) {
    clusterDataMap = cachedClusters;
    allProjects = cachedProjects;
  } else {
    const result = await fetchData(options);
    if (!result) return deny();

    clusterDataMap = result.clusters;
    allProjects = result.projects;

    await Promise.all([
      cache.set(cacheKeys.clusterKey, clusterDataMap, { ttl: CACHE_TTL }),
      cache.set(cacheKeys.projectKey, allProjects, { ttl: CACHE_TTL }),
    ]);
  }

  const { authorizedClusterIds, authorizedClusterProjects } =
    await filterAuthorizedClustersAndProjects(
      req,
      permissions,
      httpAuth,
      clusterDataMap,
      allProjects,
      ...(filterStyle === 'cost' ? (['cost'] as const) : []),
    );

  const finalClusters = [
    ...new Set([
      ...authorizedClusterIds,
      ...authorizedClusterProjects.map(r => r.cluster),
    ]),
  ];
  const finalProjects = authorizedClusterProjects.map(r => r.project);

  if (finalClusters.length === 0) return deny();

  return {
    decision: 'ALLOW',
    clusterFilters: finalClusters,
    projectFilters: finalProjects,
    filterStyle,
  };
}

async function resolveOptimizationsAccess(
  req: Request,
  options: RouterOptions,
): Promise<AccessResult> {
  return resolveAccessForSection(
    req,
    options,
    rosPluginPermissions,
    'ros',
    { clusterKey: 'all_clusters_map', projectKey: 'all_projects' },
    async opts => {
      const token = await getTokenFromApi(opts);
      const response = await opts.optimizationApi.getRecommendationList(
        { query: { limit: -1, orderHow: 'desc', orderBy: 'last_reported' } },
        { token },
      );
      const list = await response.json();

      if ((list as any).errors || !list.data) return null;

      const clusters: Record<string, string> = {};
      list.data.forEach(r => {
        if (r.clusterAlias && r.clusterUuid) {
          clusters[r.clusterAlias] = r.clusterUuid;
        }
      });
      const projects = [...new Set(list.data.map(r => r.project))].filter(
        (p): p is string => p !== undefined,
      );

      return { clusters, projects };
    },
  );
}

async function resolveCostManagementAccess(
  req: Request,
  options: RouterOptions,
): Promise<AccessResult> {
  return resolveAccessForSection(
    req,
    options,
    costPluginPermissions,
    'cost',
    { clusterKey: 'cost_clusters', projectKey: 'cost_projects' },
    async opts => {
      let token: string;
      try {
        token = await getTokenFromApi(opts);
      } catch {
        return null;
      }

      try {
        const [clustersResp, projectsResp] = await Promise.all([
          opts.costManagementApi.searchOpenShiftClusters('', {
            token,
            limit: 1000,
          }),
          opts.costManagementApi.searchOpenShiftProjects('', {
            token,
            limit: 1000,
          }),
        ]);

        const clustersData = await clustersResp.json();
        const projectsData = await projectsResp.json();

        if (
          (clustersData as any).errors ||
          (projectsData as any).errors ||
          !clustersData.data ||
          !projectsData.data
        ) {
          return null;
        }

        const clusters: Record<string, string> = {};
        clustersData.data.forEach(
          (c: { value: string; cluster_alias: string }) => {
            if (c.cluster_alias && c.value) clusters[c.cluster_alias] = c.value;
          },
        );
        const projects = [
          ...new Set(projectsData.data.map((p: { value: string }) => p.value)),
        ].filter((p): p is string => p !== undefined);

        return { clusters, projects };
      } catch {
        return null;
      }
    },
  );
}

function isPathTraversal(proxyPath: string): boolean {
  return /(?:^|\/)\.\.(\/|$)/.test(proxyPath) || proxyPath.startsWith('/');
}

/**
 * Parses the raw query string, stripping RBAC-controlled keys and
 * decoding percent-encoded parameters. Returns null if encoding is malformed.
 */
function parseClientQueryParams(
  originalUrl: string,
  rbacControlledKeys: Set<string>,
): { key: string; value: string }[] | null {
  const rawQuery = originalUrl.split('?')[1] || '';
  const rawParams = rawQuery.split('&').filter(p => p.length > 0);
  const result: { key: string; value: string }[] = [];

  for (const param of rawParams) {
    const eqIdx = param.indexOf('=');
    const rawKey = eqIdx >= 0 ? param.substring(0, eqIdx) : param;
    const rawVal = eqIdx >= 0 ? param.substring(eqIdx + 1) : '';

    try {
      const decodedKey = decodeURIComponent(rawKey);
      const decodedVal = decodeURIComponent(rawVal);
      if (!rbacControlledKeys.has(decodedKey)) {
        result.push({ key: decodedKey, value: decodedVal });
      }
    } catch {
      return null;
    }
  }

  return result;
}

/**
 * Appends RBAC-authorized cluster/project filters to the upstream URL
 * using `filter[exact:…]` keys.
 */
function injectRbacFilters(targetUrl: URL, access: AccessResult): void {
  access.clusterFilters.forEach(c =>
    targetUrl.searchParams.append('filter[exact:cluster]', c),
  );
  access.projectFilters.forEach(p =>
    targetUrl.searchParams.append('filter[exact:project]', p),
  );
}

/**
 * Decide exact filter values for one dimension (cluster or project):
 * - no RBAC ceiling → keep what the UI sent
 * - UI sent nothing → use the full RBAC ceiling
 * - both → intersection (UI may narrow, never widen)
 *
 * @internal Visible for testing
 */
export function resolveExactFilterValues(
  clientValues: string[],
  rbacCeiling: string[],
): string[] {
  if (rbacCeiling.length === 0) return clientValues;
  if (clientValues.length === 0) return rbacCeiling;
  return clientValues.filter(v => rbacCeiling.includes(v));
}

/**
 * resource-types APIs reject filter[exact:…]. For scoped users, drop those
 * query params and filter the JSON response to authorized names instead.
 *
 * @internal Visible for testing
 */
export function filterResourceTypesResponse(
  proxyPath: string,
  body: { data?: Array<Record<string, string>> },
  access: Pick<AccessResult, 'clusterFilters' | 'projectFilters'>,
): { data?: Array<Record<string, string>> } {
  if (!Array.isArray(body?.data)) {
    return body;
  }

  if (proxyPath.includes('openshift-projects')) {
    if (access.projectFilters.length === 0) {
      return body;
    }
    const allowed = new Set(access.projectFilters);
    return {
      ...body,
      data: body.data.filter(item => item.value && allowed.has(item.value)),
    };
  }

  if (proxyPath.includes('openshift-clusters')) {
    if (access.clusterFilters.length === 0) {
      return body;
    }
    const allowed = new Set(access.clusterFilters);
    return {
      ...body,
      data: body.data.filter(
        item =>
          (item.cluster_alias && allowed.has(item.cluster_alias)) ||
          (item.value && allowed.has(item.value)),
      ),
    };
  }

  return body;
}

/**
 * Server-side proxy that keeps the SSO token on the backend and enforces
 * RBAC before forwarding requests to the Cost Management API.
 *
 * Replaces the previous architecture where the frontend received the SSO
 * token via GET /token and called the Backstage proxy directly.
 */
export const secureProxy: (options: RouterOptions) => RequestHandler =
  options => async (req, res) => {
    const { config } = options;
    const proxyPath = req.params[0];

    if (!proxyPath) {
      return res.status(400).json({ error: 'Missing proxy path' });
    }

    if (isPathTraversal(proxyPath)) {
      return res
        .status(400)
        .json({ error: 'Invalid proxy path: traversal not allowed' });
    }

    try {
      const access = await resolveAccess(req, proxyPath, options);
      const actor = await resolveActor(req, options);

      if (access.decision !== 'ALLOW') {
        emitAuditLog(options, {
          actor,
          action: 'data_access',
          resource: proxyPath,
          decision: 'DENY',
          filters: {
            clusters: access.clusterFilters,
            projects: access.projectFilters,
          },
        });
        return res.status(403).json({ error: 'Access denied by RBAC policy' });
      }

      const token = await getTokenFromApi(options);

      const targetBase =
        config?.getOptionalString('costManagementProxyBaseUrl') ??
        DEFAULT_COST_MANAGEMENT_PROXY_BASE_URL;
      const basePath = `${targetBase}/cost-management/v1/`;
      const targetUrl = new URL(proxyPath, basePath);

      if (!targetUrl.pathname.startsWith(new URL(basePath).pathname)) {
        return res
          .status(400)
          .json({ error: 'Invalid proxy path: traversal not allowed' });
      }

      // Same strip set as before — exact keys are decided below, not passed through.
      const rbacControlledKeys = new Set([
        'filter[exact:cluster]',
        'filter[exact:project]',
      ]);

      // Parse all params (empty strip set) so we can read UI exact filters.
      const allParams = parseClientQueryParams(req.originalUrl, new Set());
      if (!allParams) {
        return res
          .status(400)
          .json({ error: 'Malformed percent-encoding in query string' });
      }

      const clientClusters = allParams
        .filter(p => p.key === 'filter[exact:cluster]')
        .map(p => p.value);
      const clientProjects = allParams
        .filter(p => p.key === 'filter[exact:project]')
        .map(p => p.value);

      // Old code always injected access.*Filters. Now resolve per dimension so
      // OpenShift Cost "exact" works for full-access and scoped users.
      const clusters = resolveExactFilterValues(
        clientClusters,
        access.clusterFilters,
      );
      const projects = resolveExactFilterValues(
        clientProjects,
        access.projectFilters,
      );
      // UI exact value outside the ceiling → empty result (do not fall back).
      if (
        (clientClusters.length > 0 && clusters.length === 0) ||
        (clientProjects.length > 0 && projects.length === 0)
      ) {
        return res.status(200).json({ data: [], meta: { count: 0 } });
      }

      for (const { key, value } of allParams) {
        if (!rbacControlledKeys.has(key)) {
          targetUrl.searchParams.append(key, value);
        }
      }

      // resource-types rejects filter[exact:…]; enforce ceiling on the response.
      const isResourceTypes = proxyPath.startsWith('resource-types/');
      if (!isResourceTypes) {
        injectRbacFilters(targetUrl, {
          ...access,
          clusterFilters: clusters,
          projectFilters: projects,
        });
      }

      emitAuditLog(options, {
        actor,
        action: 'data_access',
        resource: proxyPath,
        decision: 'ALLOW',
        filters: {
          clusters: access.clusterFilters,
          projects: access.projectFilters,
        },
      });

      const upstreamResponse = await fetch(targetUrl.toString(), {
        headers: {
          'Content-Type': 'application/json',
          Accept: req.headers.accept || 'application/json',
          Authorization: `Bearer ${token}`,
        },
        method: 'GET',
      });

      const contentType = upstreamResponse.headers.get('content-type') || '';
      res.status(upstreamResponse.status);

      if (contentType.includes('application/json')) {
        const body = await upstreamResponse.json();
        if (isResourceTypes) {
          return res.json(filterResourceTypesResponse(proxyPath, body, access));
        }
        return res.json(body);
      }

      res.set('Content-Type', contentType);
      return res.send(await upstreamResponse.text());
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      options.logger.error(
        `Secure proxy error for path "${proxyPath}": ${errorMessage}`,
        error instanceof Error ? { stack: error.stack } : {},
      );

      if (error instanceof SsoAuthenticationError) {
        return res.status(502).json({
          error:
            'Unable to authenticate with the hybrid cloud console. ' +
            'Please check your service account credentials (clientId/clientSecret) in the RHDH Cost Management configuration.',
        });
      }

      return res
        .status(500)
        .json({ error: `Internal proxy error: ${errorMessage}` });
    }
  };
