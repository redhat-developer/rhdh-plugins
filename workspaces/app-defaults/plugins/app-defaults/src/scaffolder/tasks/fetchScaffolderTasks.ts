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

import { ResponseError } from '@backstage/errors';
import type {
  DiscoveryApi,
  FetchApi,
  IdentityApi,
} from '@backstage/frontend-plugin-api';

/**
 * The fields the scaffolder backend can order tasks by.
 *
 * @internal
 */
export type ScaffolderTaskOrderField = 'created_at' | 'status' | 'created_by';

/**
 * Which tasks to list: only the ones the signed-in user created, or all.
 *
 * @internal
 */
export type ScaffolderTaskOwnership = 'owned' | 'all';

/**
 * All task statuses, in the order a task usually moves through them.
 *
 * @internal
 */
export const scaffolderTaskStatuses = [
  'open',
  'processing',
  'completed',
  'failed',
  'cancelled',
  'skipped',
] as const;

/**
 * The statuses a scaffolder task can have.
 *
 * @internal
 */
export type ScaffolderTaskStatus = (typeof scaffolderTaskStatuses)[number];

/**
 * A task as returned by the scaffolder backend task list.
 *
 * @internal
 */
export type ScaffolderTaskRow = {
  id: string;
  status: string;
  createdAt: string;
  createdBy?: string;
  spec?: {
    templateInfo?: { entityRef?: string };
    user?: { ref?: string };
  };
};

/**
 * @internal
 */
export type FetchScaffolderTasksRequest = {
  ownership: ScaffolderTaskOwnership;
  /** Only list tasks in one of these statuses; empty or omitted lists all. */
  statuses?: readonly ScaffolderTaskStatus[];
  limit: number;
  offset: number;
  order?: { field: ScaffolderTaskOrderField; direction: 'asc' | 'desc' };
  signal?: AbortSignal;
};

/**
 * Lists scaffolder tasks straight from the backend. The scaffolder frontend
 * client does not pass on the `order` parameter, so this calls the
 * `/v2/tasks` endpoint itself to get server-side sorting.
 *
 * @internal
 */
export async function fetchScaffolderTasks(
  apis: {
    discoveryApi: DiscoveryApi;
    fetchApi: FetchApi;
    identityApi: IdentityApi;
  },
  request: FetchScaffolderTasksRequest,
): Promise<{ tasks: ScaffolderTaskRow[]; totalTasks: number }> {
  const query = new URLSearchParams();
  if (request.ownership === 'owned') {
    const { userEntityRef } = await apis.identityApi.getBackstageIdentity();
    query.set('createdBy', userEntityRef);
  }
  for (const status of request.statuses ?? []) {
    query.append('status', status);
  }
  query.set('limit', String(request.limit));
  query.set('offset', String(request.offset));
  if (request.order) {
    query.set('order', `${request.order.direction}:${request.order.field}`);
  }

  const baseUrl = await apis.discoveryApi.getBaseUrl('scaffolder');
  const response = await apis.fetchApi.fetch(`${baseUrl}/v2/tasks?${query}`, {
    signal: request.signal,
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }
  const body = await response.json();
  const tasks: ScaffolderTaskRow[] = body.tasks ?? [];
  return { tasks, totalTasks: body.totalTasks ?? tasks.length };
}
