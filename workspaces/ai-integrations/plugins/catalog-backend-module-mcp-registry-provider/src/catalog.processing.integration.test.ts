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

import { setTimeout as delay } from 'node:timers/promises';
import {
  coreServices,
  createBackendModule,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import {
  mockServices,
  startTestBackend,
  TestDatabases,
} from '@backstage/backend-test-utils';
import type { Entity } from '@backstage/catalog-model';
import catalogPlugin from '@backstage/plugin-catalog-backend';
import aiModelModule from '@backstage/plugin-catalog-backend-module-ai-model';
import incrementalModule from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { AIAssetSourceRelationsProcessor } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import request from 'supertest';
import mcpModule from './index';
import { createMockServerDoc } from './testUtils';

const PROVIDER = 'mcp-registry-provider';
const sourceRelations = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'mcp-test-source-relations',
  register(reg) {
    reg.registerInit({
      deps: { catalog: catalogProcessingExtensionPoint },
      async init({ catalog }) {
        catalog.addProcessor(new AIAssetSourceRelationsProcessor());
      },
    });
  },
});
const databases = TestDatabases.create({ ids: ['SQLITE_3'] });

describe('MCP packaged native ingestion', () => {
  jest.setTimeout(90_000);
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('migrates before one loop, resumes failed scans safely, and supports public fresh source enumeration', async () => {
    let failure = false;
    let empty = false;
    const mockFetch = jest.fn(async () =>
      failure
        ? new Response('secret', { status: 503 })
        : new Response(
            JSON.stringify({
              servers: empty
                ? []
                : [
                    {
                      server: createMockServerDoc(
                        'io.example/weather',
                        'v1.0.0',
                      ),
                    },
                  ],
              metadata: {},
            }),
          ),
    );
    global.fetch = mockFetch;
    const scheduler = mockServices.scheduler();
    const knex = await databases.init('SQLITE_3');
    const backend = await startTestBackend({
      features: [
        catalogPlugin,
        aiModelModule,
        incrementalModule,
        sourceRelations,
        mcpModule,
        mockServices.database.factory({ knex }),
        createServiceFactory({
          service: coreServices.scheduler,
          deps: {},
          factory: async () => scheduler,
        }),
        mockServices.rootConfig.factory({
          data: {
            catalog: {
              rules: [{ allow: ['API', 'Location'] }],
              processingInterval: { milliseconds: 10 },
              providers: {
                mcpRegistry: {
                  mcpRegistry: {
                    baseUrl: 'https://registry.example.com',
                    ingestion: { restLength: { seconds: 0 } },
                  },
                },
              },
            },
          },
        }),
        mockServices.auth.factory(),
        mockServices.httpAuth.factory(),
      ],
    });
    const getEntities = async (): Promise<Entity[]> =>
      (await request(backend.server).get('/api/catalog/entities').expect(200))
        .body;
    const waitFor = async (predicate: (entities: Entity[]) => boolean) => {
      for (let i = 0; i < 150; i++) {
        const entities = await getEntities();
        if (predicate(entities)) return entities;
        await delay(20);
      }
      throw new Error(
        `Catalog did not converge: ${JSON.stringify(await getEntities())}`,
      );
    };
    async function tick() {
      const state = (
        await request(backend.server)
          .get(`/api/catalog/incremental/providers/${PROVIDER}`)
          .expect(200)
      ).body;
      const nextActionAt = Date.parse(state.status.next_action_at ?? '');
      const now = Number.isFinite(nextActionAt)
        ? jest.spyOn(Date, 'now').mockReturnValue(nextActionAt + 1)
        : undefined;
      try {
        await scheduler.triggerTask(PROVIDER);
      } finally {
        now?.mockRestore();
      }
    }
    try {
      expect(await knex.schema.hasTable('ingestions')).toBe(true);
      const ids = (await scheduler.getScheduledTasks()).map(task => task.id);
      expect(ids.filter(id => id === PROVIDER)).toHaveLength(1);
      expect(ids).not.toContain(`${PROVIDER}:refresh`);
      await scheduler.triggerTask(PROVIDER);
      const entities = await waitFor(
        all =>
          all.some(
            e =>
              e.kind === 'Location' &&
              e.relations?.some(r => r.type === 'sourceOf'),
          ) &&
          all.some(
            e =>
              e.kind === 'API' &&
              e.relations?.some(r => r.type === 'sourcedFrom'),
          ),
      );
      const api = entities.find(e => e.kind === 'API')!;
      expect(api.spec).toEqual(expect.objectContaining({ type: 'mcp-server' }));
      expect(api.spec).not.toHaveProperty('definition');
      expect(api.metadata.annotations?.['rhdh.io/ai-asset-version']).toBe(
        '1.0.0',
      );
      failure = true;
      await tick();
      await tick();
      expect(
        (await getEntities()).some(e => e.metadata.name === api.metadata.name),
      ).toBe(true);
      failure = false;
      empty = true;
      // Normal failed-read recovery resumes the same ingestion after backoff.
      // Canceling it is not a universal way to preserve an older sweep baseline.
      await tick();
      await tick();
      await waitFor(
        all =>
          all.length === 1 &&
          all[0].kind === 'Location' &&
          !all[0].relations?.some(r => r.type === 'sourceOf'),
      );
      empty = false;
      await request(backend.server)
        .post(`/api/catalog/incremental/providers/${PROVIDER}/start`)
        .expect(200);
      await tick();
      await waitFor(all =>
        all.some(e => e.metadata.name === api.metadata.name),
      );
      expect(mockFetch).toHaveBeenCalledTimes(4);
    } finally {
      await backend.stop();
    }
  });
});
