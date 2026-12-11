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
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import { OgxAgentEntityProvider } from './OgxAgentEntityProvider';
import type { OgxEntityProviderConfig } from '../types';

class TaskRunnerMock implements SchedulerServiceTaskRunner {
  private tasks: SchedulerServiceTaskInvocationDefinition[] = [];

  async run(task: SchedulerServiceTaskInvocationDefinition) {
    this.tasks.push(task);
  }

  async runAll() {
    const abortSignal = jest.fn() as unknown as AbortSignal;
    for (const task of this.tasks) {
      await task.fn(abortSignal);
    }
  }
}

const mockConnection: EntityProviderConnection = {
  applyMutation: jest.fn(),
  refresh: jest.fn(),
} as unknown as EntityProviderConnection;

describe('OgxAgentEntityProvider', () => {
  let taskRunner: TaskRunnerMock;

  beforeEach(() => {
    jest.clearAllMocks();
    taskRunner = new TaskRunnerMock();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return the correct provider name', () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    expect(provider.getProviderName()).toBe('ogx-agent-entity-provider');
  });

  it('should emit AiResource entities for configured agents', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        {
          id: 'code-assistant',
          name: 'Code Assistant',
          version: '1.2.3',
          description: 'Helps with code',
          model: 'meta-llama/Llama-3.1-8B-Instruct',
          tools: ['resource:default/web-search-tool'],
          createdBy: 'user:default/admin',
          lifecycleStage: 'published',
        },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    expect(mockConnection.applyMutation).toHaveBeenCalledTimes(1);

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(mutation.type).toBe('full');
    expect(mutation.entities).toHaveLength(1);

    const entity = mutation.entities[0].entity;
    expect(entity.kind).toBe('AiResource');
    expect(entity.spec.type).toBe('agent');
    expect(entity.spec.lifecycle).toBe('production');
    expect(entity.spec.owner).toBe('user:default/admin');
    expect(entity.spec.instructions).toBe('Helps with code');
    expect(entity.metadata.title).toBe('Code Assistant');
    expect(entity.metadata.annotations[AI_ASSET_VERSION_ANNOTATION]).toBe(
      '1.2.3',
    );
    expect(entity.spec.model).toBe('meta-llama/Llama-3.1-8B-Instruct');
    expect(entity.spec.tools).toEqual(['resource:default/web-search-tool']);
    expect(
      entity.metadata.annotations['ai-catalog.rhdh.com/model'],
    ).toBeUndefined();
    expect(entity.metadata.annotations[AI_ASSET_CATEGORY_ANNOTATION]).toBe(
      'agent',
    );
    expect(entity.metadata.annotations[AI_ASSET_SOURCE_ANNOTATION]).toBe('ogx');
    expect(entity.metadata.labels).toBeUndefined();
  });

  it('uses unknown when an agent does not provide an owner', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [{ id: 'ownerless-agent', name: 'Ownerless Agent' }],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(mutation.entities[0].entity.spec.owner).toBe('unknown');
  });

  it('should include all three required AI asset annotations', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        {
          id: 'annotated-agent',
          name: 'Annotated Agent',
          version: '1.2.3',
        },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    const entity = mutation.entities[0].entity;

    expect(entity.metadata.annotations[AI_ASSET_CATEGORY_ANNOTATION]).toBe(
      'agent',
    );
    expect(entity.metadata.annotations[AI_ASSET_SOURCE_ANNOTATION]).toBe('ogx');
    expect(entity.metadata.annotations[AI_ASSET_VERSION_ANNOTATION]).toBe(
      '1.2.3',
    );
  });

  it('should normalize version when no explicit version is set', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        {
          id: 'no-version-agent',
          name: 'No Version',
        },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    const entity = mutation.entities[0].entity;

    expect(entity.metadata.annotations[AI_ASSET_VERSION_ANNOTATION]).toBe(
      '0.0.0-unknown',
    );
  });

  // SDK 3 normalizer migration fixtures: [agent version, SDK 2.x, SDK 3.x].
  it.each([
    ['1.2.3', '1.2.3', '1.2.3'],
    ['v1.2.3', '0.0.0-unknown', '1.2.3'],
    ['2.1', '0.0.0-unknown', '2.1.0'],
    [
      'a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2',
      '0.0.0-unknown',
      '0.0.0-a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2',
    ],
    ['deadbeef', '0.0.0-deadbeef', '0.0.0-unknown'],
    ['20260708', '0.0.0-20260708', '0.0.0-unknown'],
  ])(
    'emits the SDK 3 version for agent version %j (SDK 2.x: %s) without changing identity',
    async (version, _v2, expected) => {
      jest.spyOn(console, 'warn').mockImplementation(() => {});
      const provider = new OgxAgentEntityProvider({
        config: {
          baseUrl: 'http://localhost:8321',
          agents: [{ id: 'versioned-agent', name: 'Versioned', version }],
        },
        logger: mockServices.logger.mock(),
        taskRunner,
      });

      await provider.connect(mockConnection);
      await taskRunner.runAll();

      const entity = (mockConnection.applyMutation as jest.Mock).mock
        .calls[0][0].entities[0].entity;
      expect(entity.metadata.annotations[AI_ASSET_VERSION_ANNOTATION]).toBe(
        expected,
      );
      expect(entity.metadata.name).toBe('ogx-agent-versioned-agent');
    },
  );

  it('should emit empty entities when no agents configured', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(mutation.entities).toHaveLength(0);
  });

  it('should include handoffs for handoff targets', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        {
          id: 'orchestrator',
          name: 'Orchestrator',
          handoffs: ['code-assistant'],
        },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    const entity = mutation.entities[0].entity;

    expect(entity.spec.handoffs).toEqual([
      'airesource:default/ogx-agent-code-assistant',
    ]);
  });

  it('should prefer instructions over description for spec.instructions', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        {
          id: 'router',
          name: 'Router',
          description: 'Routes requests',
          instructions:
            'You are a triage agent. Route to the appropriate specialist.',
        },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    const entity = mutation.entities[0].entity;

    expect(entity.spec.instructions).toBe(
      'You are a triage agent. Route to the appropriate specialist.',
    );
    expect(entity.metadata.description).toBe('Routes requests');
  });

  it('should include handoffDescription and enableRAG on entity spec', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        {
          id: 'legal',
          name: 'Legal',
          handoffDescription: 'Handles legal and compliance questions',
          enableRAG: true,
        },
        {
          id: 'support',
          name: 'Support',
          enableRAG: false,
        },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];

    const legal = mutation.entities[0].entity;
    expect(legal.spec.handoffDescription).toBe(
      'Handles legal and compliance questions',
    );
    expect(legal.spec.enableRAG).toBe(true);

    const support = mutation.entities[1].entity;
    expect(support.spec.handoffDescription).toBeUndefined();
    expect(support.spec.enableRAG).toBe(false);
  });

  it('should map lifecycle stages correctly', async () => {
    const config: OgxEntityProviderConfig = {
      baseUrl: 'http://localhost:8321',
      agents: [
        { id: 'draft', name: 'Draft', lifecycleStage: 'draft' },
        { id: 'pending', name: 'Pending', lifecycleStage: 'pending' },
        { id: 'published', name: 'Published', lifecycleStage: 'published' },
        { id: 'archived', name: 'Archived', lifecycleStage: 'archived' },
      ],
    };

    const provider = new OgxAgentEntityProvider({
      config,
      logger: mockServices.logger.mock(),
      taskRunner,
    });

    await provider.connect(mockConnection);
    await taskRunner.runAll();

    const mutation = (mockConnection.applyMutation as jest.Mock).mock
      .calls[0][0];

    const lifecycles = mutation.entities.map(
      (e: { entity: { spec: { lifecycle: string } } }) =>
        e.entity.spec.lifecycle,
    );
    expect(lifecycles).toEqual([
      'experimental',
      'experimental',
      'production',
      'deprecated',
    ]);
  });
});
