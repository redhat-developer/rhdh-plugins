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
  SchedulerServiceTaskInvocationDefinition,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import type { EntityProviderConnection } from '@backstage/plugin-catalog-node';
import {
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  AI_ASSET_VERSION_SCHEME_ANNOTATION,
  AI_SOURCE_REF_ANNOTATION,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import {
  OgxAgentOrdinaryEntityProvider,
  OgxModelOrdinaryEntityProvider,
} from './OgxOrdinaryEntityProviders';
import { OgxModelEntityProvider } from '../providers/OgxModelEntityProvider';
import { OgxAgentEntityProvider } from '../providers/OgxAgentEntityProvider';
import type { OgxEntityProviderConfig } from '../types';

const mockFetch = jest.fn() as jest.MockedFunction<typeof global.fetch>;
global.fetch = mockFetch;

class TaskRunnerMock implements SchedulerServiceTaskRunner {
  readonly tasks: SchedulerServiceTaskInvocationDefinition[] = [];

  async run(task: SchedulerServiceTaskInvocationDefinition) {
    this.tasks.push(task);
  }

  async runAll() {
    for (const task of this.tasks) {
      await task.fn(new AbortController().signal);
    }
  }
}

const config: OgxEntityProviderConfig = {
  baseUrl: 'http://localhost:8321',
  serverVersion: 'v0.2.1',
  agents: [{ id: 'router', name: 'Router', version: 'v1.0.0' }],
};

function connection() {
  return {
    applyMutation: jest.fn(),
    refresh: jest.fn(),
  } as unknown as EntityProviderConnection & { applyMutation: jest.Mock };
}

function respondModels(models: unknown[]) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => ({ data: models }),
  } as Response);
}

/** Start a fresh ordinary model provider: a new process with no cache. */
async function startModel(conn: EntityProviderConnection) {
  const taskRunner = new TaskRunnerMock();
  const provider = new OgxModelOrdinaryEntityProvider({
    config,
    logger: mockServices.logger.mock(),
    taskRunner,
  });
  await provider.connect(conn);
  return { provider, taskRunner };
}

async function nativePage(
  provider: OgxModelEntityProvider | OgxAgentEntityProvider,
) {
  let entities: unknown;
  await provider.around(async context => {
    entities = (await provider.next(context as never)).entities;
  });
  return entities;
}

describe('ordinary rollback artifact (task 1.9)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('schedules the original refresh task IDs under the original provider names', async () => {
    const { provider, taskRunner } = await startModel(connection());
    const agentRunner = new TaskRunnerMock();
    const agent = new OgxAgentOrdinaryEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner: agentRunner,
    });
    await agent.connect(connection());

    expect(provider.getProviderName()).toBe('ogx-model-entity-provider');
    expect(agent.getProviderName()).toBe('ogx-agent-entity-provider');
    expect(taskRunner.tasks.map(t => t.id)).toEqual([
      'ogx-model-entity-provider:refresh',
    ]);
    expect(agentRunner.tasks.map(t => t.id)).toEqual([
      'ogx-agent-entity-provider:refresh',
    ]);
  });

  it('reconciles successfully with the same adopted page as the native providers', async () => {
    respondModels([{ id: 'granite' }]);
    respondModels([{ id: 'granite' }]);
    const conn = connection();
    const { taskRunner } = await startModel(conn);
    await taskRunner.runAll();

    const agentConn = connection();
    const agentRunner = new TaskRunnerMock();
    await new OgxAgentOrdinaryEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner: agentRunner,
    }).connect(agentConn);
    await agentRunner.runAll();

    const modelMutation = conn.applyMutation.mock.calls[0][0];
    const agentMutation = agentConn.applyMutation.mock.calls[0][0];
    expect(modelMutation.type).toBe('full');
    expect(agentMutation.type).toBe('full');

    const logger = mockServices.logger.mock();
    expect(modelMutation.entities).toEqual(
      await nativePage(new OgxModelEntityProvider({ config, logger })),
    );
    expect(agentMutation.entities).toEqual(
      await nativePage(new OgxAgentEntityProvider({ config, logger })),
    );

    const model = modelMutation.entities.find(
      (d: any) => d.entity.kind === 'AiModelServerAPI',
    ).entity;
    const location = modelMutation.entities.find(
      (d: any) => d.entity.kind === 'Location',
    ).entity;
    expect(model.metadata.name).toBe('ogx-model-server');
    expect(model.metadata.annotations).toMatchObject({
      [AI_ASSET_SOURCE_ANNOTATION]: 'location:default/ai-source-ogx-models',
      [AI_ASSET_VERSION_ANNOTATION]: '0.2.1',
      [AI_ASSET_VERSION_SCHEME_ANNOTATION]: 'semver',
      [AI_ASSET_VERSION_ORIGINAL_ANNOTATION]: 'v0.2.1',
    });
    expect(location.metadata.annotations[AI_SOURCE_REF_ANNOTATION]).toBe(
      model.metadata.annotations[AI_ASSET_SOURCE_ANNOTATION],
    );
    for (const deferred of [
      ...modelMutation.entities,
      ...agentMutation.entities,
    ]) {
      expect(deferred.entity.metadata.annotations).not.toMatchObject({
        [AI_ASSET_SOURCE_ANNOTATION]: 'ogx',
      });
    }
    expect(agentMutation.entities.map((d: any) => d.locationKey)).toEqual([
      'ogx-agent-entity-provider',
      'ogx-agent-entity-provider',
    ]);
  });

  it('reconciles a valid empty model list with the aggregate entity and Location', async () => {
    respondModels([]);
    const conn = connection();
    const { taskRunner } = await startModel(conn);
    await taskRunner.runAll();
    const mutation = conn.applyMutation.mock.calls[0][0];
    expect(mutation.entities.map((d: any) => d.entity.kind)).toEqual([
      'Location',
      'AiModelServerAPI',
    ]);
  });

  it.each([
    [
      'HTTP 503',
      () =>
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: 503,
          json: async () => ({}),
        } as Response),
    ],
    [
      'network error',
      () => mockFetch.mockRejectedValueOnce(new TypeError('fetch failed')),
    ],
    [
      'malformed body',
      () =>
        mockFetch.mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ unexpected: true }),
        } as Response),
    ],
  ])(
    'submits no replacement after a %s, including after restart without cached data',
    async (_name, failRead) => {
      // A previous process reconciled successfully.
      respondModels([{ id: 'granite' }]);
      const before = connection();
      const first = await startModel(before);
      await first.taskRunner.runAll();
      expect(before.applyMutation).toHaveBeenCalledTimes(1);

      // Same process: the failed read submits nothing.
      failRead();
      await first.taskRunner.runAll();
      expect(before.applyMutation).toHaveBeenCalledTimes(1);

      // Restart: a new provider without any cache also submits nothing.
      failRead();
      const restarted = connection();
      const second = await startModel(restarted);
      await second.taskRunner.runAll();
      expect(restarted.applyMutation).not.toHaveBeenCalled();
    },
  );
});
