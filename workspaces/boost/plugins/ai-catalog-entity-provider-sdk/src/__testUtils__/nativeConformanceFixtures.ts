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
  mockCredentials,
  mockServices,
  startTestBackend,
  type TestDatabases,
} from '@backstage/backend-test-utils';
import {
  entitySchemaValidator,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import catalogPlugin from '@backstage/plugin-catalog-backend';
import aiModelModule from '@backstage/plugin-catalog-backend-module-ai-model';
import incrementalModule, {
  incrementalIngestionProvidersExtensionPoint,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import {
  catalogProcessingExtensionPoint,
  type EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import request from 'supertest';
import {
  AI_SOURCE_REF_ANNOTATION,
  AIAssetValidator,
  AIAssetSourceRelationsProcessor,
  buildVersionAnnotations,
  validateAIAssetMetadata,
  validateSourceLocation,
  type AIAssetIncrementalEntityProvider,
  type EntityIteratorResult,
  type VersionSourceOptions,
} from '../index';

const MANAGEMENT_ANNOTATIONS = {
  'backstage.io/managed-by-location': 'url:https://registry.example.test',
  'backstage.io/managed-by-origin-location':
    'url:https://registry.example.test',
};

export function passiveLocation(name: string): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Location',
    metadata: {
      name,
      namespace: 'sources',
      annotations: {
        ...MANAGEMENT_ANNOTATIONS,
        [AI_SOURCE_REF_ANNOTATION]: `location:sources/${name}`,
      },
    },
    spec: {},
  };
}

export function targetAsset(
  name: string,
  source: Entity,
  rawVersion: string | undefined = '1.0.0',
  sourceOptions?: VersionSourceOptions,
): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'AiResource',
    metadata: {
      name,
      annotations: {
        ...MANAGEMENT_ANNOTATIONS,
        'rhdh.io/ai-asset-category': 'skill',
        'rhdh.io/ai-asset-source': stringifyEntityRef(source),
        ...buildVersionAnnotations(rawVersion, sourceOptions),
      },
    },
    spec: { type: 'skill', lifecycle: 'production', owner: 'team-a' },
  };
}

export interface ConformancePage {
  entities: Entity[];
  done: boolean;
}

export type ObservedEntity = Entity & {
  status?: { items?: Array<{ level: string; message: string }> };
};

const validateEnvelope = entitySchemaValidator();

/** A source adapter fixture; all persistence, pacing and mutations are upstream. */
export class ConformanceProvider implements AIAssetIncrementalEntityProvider<
  number,
  { burst: number }
> {
  readonly calls: Array<{ cursor: number | undefined; burst: number }> = [];
  readonly diagnostics: string[] = [];
  readonly warnings: string[] = [];
  readonly pageResults: EntityIteratorResult<number>[] = [];
  readonly logger = mockServices.logger.mock();
  bursts = 0;

  constructor(
    public pages: Array<ConformancePage | Error>,
    readonly sourceOptions?: VersionSourceOptions,
  ) {}

  getProviderName(): string {
    return 'sdk-native-conformance';
  }

  async around(burst: (context: { burst: number }) => Promise<void>) {
    await burst({ burst: ++this.bursts });
  }

  async next(
    context: { burst: number },
    cursor?: number,
  ): Promise<EntityIteratorResult<number>> {
    this.calls.push({ cursor, burst: context.burst });
    const index = cursor ?? 0;
    const page = this.pages[index];
    if (page instanceof Error) throw page;
    if (!page) throw new Error('Collection page is unavailable');
    const entities = [];
    for (const entity of page.entities) {
      try {
        validateEnvelope(entity);
        if (entity.kind === 'Location') {
          validateSourceLocation(entity);
        } else {
          validateAIAssetMetadata(entity, {
            sourceOptions: this.sourceOptions,
            warn: message => {
              this.warnings.push(message);
              this.logger.warn(message);
            },
          });
        }
        entities.push({ entity, locationKey: 'sdk-native-conformance' });
      } catch (error) {
        this.diagnostics.push(String(error));
        this.logger.warn(String(error));
      }
    }
    const result: EntityIteratorResult<number> = page.done
      ? { done: true, entities }
      : { done: false, entities, cursor: index + 1 };
    this.pageResults.push(result);
    return result;
  }
}

/** Public backend/module registration with real SQLite and a controllable scheduler. */
export async function createConformanceHost(
  databases: TestDatabases,
  provider: ConformanceProvider,
) {
  const knex = await databases.init('SQLITE_3');
  const scheduler = mockServices.scheduler();
  let legacyConnection: EntityProviderConnection | undefined;
  const backend = await startTestBackend({
    features: [
      catalogPlugin,
      incrementalModule,
      aiModelModule,
      mockServices.rootConfig.factory({
        data: {
          catalog: {
            rules: [{ allow: ['Location', 'AiResource', 'API', 'Component'] }],
          },
        },
      }),
      mockServices.database.factory({ knex }),
      createServiceFactory({
        service: coreServices.scheduler,
        deps: {},
        factory: async () => scheduler,
      }),
      createBackendModule({
        pluginId: 'catalog',
        moduleId: 'sdk-conformance',
        register(env) {
          env.registerInit({
            deps: {
              incremental: incrementalIngestionProvidersExtensionPoint,
              catalog: catalogProcessingExtensionPoint,
            },
            async init({ incremental, catalog }) {
              catalog.addProcessor(
                new AIAssetValidator(),
                new AIAssetSourceRelationsProcessor(),
              );
              catalog.addEntityProvider({
                getProviderName: () => 'sdk-legacy-conformance',
                async connect(connection) {
                  legacyConnection = connection;
                },
              });
              incremental.addProvider({
                provider,
                options: {
                  burstInterval: { seconds: 5 },
                  // Yield after each page, exercising the real module's resume.
                  burstLength: { milliseconds: 0 },
                  restLength: { milliseconds: 0 },
                  backoff: [{ milliseconds: 0 }],
                },
              });
            },
          });
        },
      }),
    ],
  });

  const get = (path: string) =>
    request(backend.server)
      .get(path)
      .set('Authorization', mockCredentials.user.header());

  async function entities(): Promise<ObservedEntity[]> {
    const response = await get('/api/catalog/entities').expect(200);
    return response.body;
  }

  async function waitForEntities(
    predicate: (current: ObservedEntity[]) => boolean,
  ) {
    let current: ObservedEntity[] = [];
    for (let attempt = 0; attempt < 150; attempt++) {
      current = await entities();
      if (predicate(current)) return current;
      await delay(20);
    }
    throw new Error(
      `Catalog processing did not reach the expected state: ${JSON.stringify(current)}`,
    );
  }

  return {
    scheduler,
    provider,
    stop: () => backend.stop(),
    tick: () => scheduler.triggerTask(provider.getProviderName()),
    entities,
    waitForEntities,
    validate: (entity: Entity) =>
      request(backend.server)
        .post('/api/catalog/validate-entity')
        .set('Authorization', mockCredentials.user.header())
        .send({ entity, location: 'url:https://registry.example.test' }),
    async status() {
      const result = await get(
        `/api/catalog/incremental/providers/${provider.getProviderName()}`,
      ).expect(200);
      return result.body;
    },
    async publish(legacyEntities: Entity[]) {
      if (!legacyConnection) throw new Error('Legacy fixture is not connected');
      await legacyConnection.applyMutation({
        type: 'full',
        entities: legacyEntities.map(entity => ({
          entity,
          locationKey: 'sdk-legacy-conformance',
        })),
      });
    },
  };
}
