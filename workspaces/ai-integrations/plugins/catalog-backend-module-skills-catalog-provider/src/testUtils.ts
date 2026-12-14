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

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import knex, { type Knex } from 'knex';
import { DatabaseReconciliationStore } from './reconciliation-store';

import { mockServices } from '@backstage/backend-test-utils';
import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import {
  validNpxRecordFull,
  npxSource,
  ociSource,
  type SkillSnapshot,
} from '@red-hat-developer-hub/backstage-plugin-ai-skills-common';
import {
  SkillsCatalogProvider,
  type SkillsNativeCursor,
} from './SkillsCatalogProvider';
import type { SkillsCatalogProviderConfig } from './types';
import type { ReconciliationStore } from './reconciliation-store';

/** Real file-backed SQLite, reopened with a fresh connection for recovery tests. */
export async function createDurableTestDatabase() {
  const directory = await mkdtemp(join(tmpdir(), 'skills-provider-test-'));
  const connections: Knex[] = [];
  async function open(providerId = 'test') {
    const client = knex({
      client: 'better-sqlite3',
      connection: { filename: join(directory, 'state.sqlite') },
      useNullAsDefault: true,
      pool: { min: 1, max: 1 },
    });
    connections.push(client);
    const store = new DatabaseReconciliationStore(client, providerId);
    await store.initialize();
    return { client, store };
  }
  return {
    open,
    async close() {
      await Promise.all(connections.map(client => client.destroy()));
      await rm(directory, { recursive: true, force: true });
    },
  };
}

export const npx = {
  connectorPluginId: 'npx-skill-connector',
  sourceType: 'npx' as const,
  sourceId: npxSource.id,
};
export const oci = {
  connectorPluginId: 'skill-image-connector',
  sourceType: 'oci' as const,
  sourceId: ociSource.id,
};
export function snapshot(
  count = 1,
  overrides: Partial<SkillSnapshot> = {},
): SkillSnapshot {
  return {
    schemaVersion: '1',
    source: npxSource,
    status: 'ready',
    observedAt: '2026-12-11T10:00:00Z',
    skills: Array.from({ length: count }, (_, i) => ({
      ...validNpxRecordFull,
      key: `skill-${i}`,
    })),
    failedSkillKeys: [],
    ...overrides,
  };
}

/** Real source mapping/planning and file-backed SQLite; only external HTTP is faked. */
export async function createNativeFixture() {
  const database = await createDurableTestDatabase();
  const viewStore = (await database.open()).store;
  const observations = new Map<string, unknown>([[npx.sourceId, snapshot()]]);
  const entities = new Map<string, Entity>();
  const marks = new Set<string>();
  let savedCursor: SkillsNativeCursor | undefined;
  const logger = mockServices.logger.mock();
  logger.child.mockReturnValue(logger);
  const auth = mockServices.auth.mock({
    getOwnServiceCredentials: jest
      .fn()
      .mockResolvedValue({ principal: { subject: 'plugin:catalog' } }),
    getPluginRequestToken: jest.fn().mockResolvedValue({ token: 'test-token' }),
  });
  const discovery = mockServices.discovery.mock({
    getBaseUrl: async id => `http://localhost/api/${id}`,
  });
  const catalogApi = {
    getEntitiesByRefs: jest.fn(
      async ({ entityRefs }: { entityRefs: string[] }) => ({
        items: entityRefs.map(ref => entities.get(ref)),
      }),
    ),
  };
  const originalFetch = global.fetch;
  let ackStatus = 503;
  let revision: string | undefined;
  const requests = jest
    .fn()
    .mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST')
        return new Response(null, { status: ackStatus });
      const id = decodeURIComponent(new URL(url).pathname.split('/').pop()!);
      const observation = observations.get(id) ?? 503;
      return typeof observation === 'number'
        ? new Response(null, { status: observation })
        : new Response(JSON.stringify(observation), {
            status: 200,
            headers: revision
              ? { 'X-Skilldocs-Revision': revision }
              : undefined,
          });
    });
  global.fetch = requests;
  function provider(
    store: ReconciliationStore = viewStore,
    sources = [npx] as SkillsCatalogProviderConfig['sources'],
    overrides: Partial<SkillsCatalogProviderConfig> = {},
  ) {
    return new SkillsCatalogProvider(
      {
        id: 'test',
        sources,
        namespace: 'default',
        defaultOwner: 'team-skills',
        defaultLifecycle: 'production',
        ...overrides,
      },
      discovery,
      auth,
      logger,
      store,
      catalogApi,
    );
  }
  /** A bounded native callback: checkpoint, then delivery; no provider mutations. */
  async function burst(
    instance: SkillsCatalogProvider,
    start?: SkillsNativeCursor,
    maxPages = Infinity,
    failPage = -1,
  ) {
    let cursor = start;
    let done = false;
    let calls = 0;
    const pages: Entity[][] = [];
    if (!start) marks.clear();
    await instance.around(async context => {
      while (calls < maxPages) {
        const page = await instance.next(context, cursor);
        calls++;
        cursor = page.cursor;
        savedCursor = cursor;
        if (calls === failPage) throw new Error('injected delivery failure');
        const values = (page.entities ?? []).map(entry => entry.entity);
        pages.push(values);
        for (const entity of values) {
          const ref = stringifyEntityRef(entity);
          entities.set(ref, entity);
          marks.add(ref);
        }
        if (page.done) {
          for (const ref of entities.keys())
            if (!marks.has(ref)) entities.delete(ref);
          done = true;
          break;
        }
      }
    });
    return { cursor, done, pages };
  }
  return {
    database,
    viewStore,
    observations,
    entities,
    requests,
    logger,
    auth,
    discovery,
    catalogApi,
    provider,
    burst,
    get cursor() {
      return savedCursor;
    },
    setAckStatus(status: number) {
      ackStatus = status;
    },
    setRevision(value?: string) {
      revision = value;
    },
    async close() {
      global.fetch = originalFetch;
      jest.restoreAllMocks();
      await database.close();
    },
  };
}
