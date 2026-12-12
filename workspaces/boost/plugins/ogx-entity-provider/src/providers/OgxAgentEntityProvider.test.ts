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

import { mockServices } from '@backstage/backend-test-utils';
import type { Entity } from '@backstage/catalog-model';
import {
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  AI_ASSET_VERSION_SCHEME_ANNOTATION,
  AI_SOURCE_REF_ANNOTATION,
  type EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import { OgxAgentEntityProvider } from './OgxAgentEntityProvider';
import type { OgxAgentConfig, OgxEntityProviderConfig } from '../types';

const BASE_URL = 'http://localhost:8321';

function childLogger() {
  const child = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    child: jest.fn(),
  };
  const logger = {
    ...mockServices.logger.mock(),
    child: jest.fn().mockReturnValue(child),
  };
  return { logger, child };
}

async function ingest(
  agents: OgxAgentConfig[] | undefined,
  logger = mockServices.logger.mock(),
): Promise<EntityIteratorResult<never>> {
  const config: OgxEntityProviderConfig = { baseUrl: BASE_URL, agents };
  const provider = new OgxAgentEntityProvider({ config, logger });
  let result: EntityIteratorResult<never> | undefined;
  await provider.around(async context => {
    result = await provider.next(context);
  });
  if (!result) throw new Error('burst was not invoked');
  return result;
}

function agentsOf(result: EntityIteratorResult<never>): Entity[] {
  return (result.entities ?? [])
    .map(deferred => deferred.entity)
    .filter(entity => entity.kind === 'AiResource');
}

function locationOf(result: EntityIteratorResult<never>): Entity | undefined {
  return (result.entities ?? [])
    .map(deferred => deferred.entity)
    .find(entity => entity.kind === 'Location');
}

describe('OgxAgentEntityProvider (native)', () => {
  it('returns the existing provider name', () => {
    const provider = new OgxAgentEntityProvider({
      config: { baseUrl: BASE_URL },
      logger: mockServices.logger.mock(),
    });
    expect(provider.getProviderName()).toBe('ogx-agent-entity-provider');
  });

  it('completes a single config-backed page with agents and the passive Location', async () => {
    const result = await ingest([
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
    ]);

    expect(result.done).toBe(true);
    expect(result.cursor).toBeUndefined();
    expect(result.entities).toHaveLength(2);
    for (const deferred of result.entities ?? []) {
      expect(deferred.locationKey).toBe('ogx-agent-entity-provider');
    }

    const [entity] = agentsOf(result);
    expect(entity.metadata.name).toBe('ogx-agent-code-assistant');
    expect(entity.metadata.namespace).toBeUndefined();
    expect(entity.metadata.title).toBe('Code Assistant');
    expect(entity.metadata.labels).toBeUndefined();
    expect(entity.spec).toEqual({
      type: 'agent',
      lifecycle: 'production',
      owner: 'user:default/admin',
      model: 'meta-llama/Llama-3.1-8B-Instruct',
      tools: ['resource:default/web-search-tool'],
      instructions: 'Helps with code',
    });
    expect(entity.metadata.annotations).toEqual({
      'backstage.io/managed-by-location':
        'ogx-agent-entity-provider:ogx-agent-code-assistant',
      'backstage.io/managed-by-origin-location':
        'ogx-agent-entity-provider:ogx-agent-code-assistant',
      [AI_ASSET_CATEGORY_ANNOTATION]: 'agent',
      [AI_ASSET_SOURCE_ANNOTATION]: 'location:default/ai-source-ogx-agents',
      [AI_ASSET_VERSION_ANNOTATION]: '1.2.3',
      [AI_ASSET_VERSION_SCHEME_ANNOTATION]: 'semver',
    });

    const location = locationOf(result);
    expect(location?.metadata).toMatchObject({
      name: 'ai-source-ogx-agents',
      namespace: 'default',
    });
    expect(location?.spec).toEqual({});
    expect(location?.metadata.annotations?.[AI_SOURCE_REF_ANNOTATION]).toBe(
      entity.metadata.annotations?.[AI_ASSET_SOURCE_ANNOTATION],
    );
    expect(JSON.stringify(location)).not.toContain(BASE_URL);
  });

  it('builds version metadata from the raw agent version without a synthetic fallback', async () => {
    const result = await ingest([
      { id: 'prefixed', name: 'Prefixed', version: 'v2.0.0' },
      { id: 'missing', name: 'Missing' },
      { id: 'commitish', name: 'Commitish', version: 'abc1234' },
    ]);
    const byName = Object.fromEntries(
      agentsOf(result).map(e => [e.metadata.name, e.metadata.annotations!]),
    );
    expect(byName['ogx-agent-prefixed']).toMatchObject({
      [AI_ASSET_VERSION_ANNOTATION]: '2.0.0',
      [AI_ASSET_VERSION_SCHEME_ANNOTATION]: 'semver',
      [AI_ASSET_VERSION_ORIGINAL_ANNOTATION]: 'v2.0.0',
    });
    expect(byName['ogx-agent-missing']).toMatchObject({
      [AI_ASSET_VERSION_ANNOTATION]: '0.0.0-unknown',
      [AI_ASSET_VERSION_SCHEME_ANNOTATION]: 'unknown',
    });
    expect(byName['ogx-agent-missing']).not.toHaveProperty(
      AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
    );
    expect(byName['ogx-agent-commitish']).toMatchObject({
      [AI_ASSET_VERSION_SCHEME_ANNOTATION]: 'opaque',
      [AI_ASSET_VERSION_ORIGINAL_ANNOTATION]: 'abc1234',
    });
  });

  it.each([
    ['absent', undefined],
    ['empty', []],
  ])(
    'treats %s agent configuration as a valid empty enumeration',
    async (_name, agents) => {
      const result = await ingest(agents);
      expect(result.done).toBe(true);
      expect(agentsOf(result)).toHaveLength(0);
      expect(result.entities).toHaveLength(1);
      expect(locationOf(result)?.metadata.name).toBe('ai-source-ogx-agents');
    },
  );

  it('omits every agent whose ID sanitizes to a colliding name, independent of order', async () => {
    const long = 'a'.repeat(70);
    const colliding: OgxAgentConfig[] = [
      { id: `${long}-one`, name: 'One' },
      { id: `${long}-two`, name: 'Two' },
      { id: 'Router', name: 'Router upper' },
      { id: 'router', name: 'Router lower' },
    ];
    const peer: OgxAgentConfig = { id: 'helper', name: 'Helper' };

    const { logger, child } = childLogger();
    const forward = await ingest([...colliding, peer], logger);
    const reverse = await ingest([peer, ...colliding].reverse());

    const names = (result: EntityIteratorResult<never>) =>
      (result.entities ?? []).map(d => d.entity.metadata.name).sort();
    expect(names(forward)).toEqual([
      'ai-source-ogx-agents',
      'ogx-agent-helper',
    ]);
    expect(names(reverse)).toEqual(names(forward));

    const warnings = child.warn.mock.calls.map(call => String(call[0]));
    expect(warnings).toHaveLength(2);
    expect(warnings.join('\n')).toContain(`"${long}-one"`);
    expect(warnings.join('\n')).toContain(`"${long}-two"`);
    expect(warnings.join('\n')).toContain('"Router", "router"');
  });

  it('maps handoffs, instructions, RAG and lifecycle stages', async () => {
    const result = await ingest([
      {
        id: 'router',
        name: 'Router',
        description: 'Routes requests',
        handoffs: ['legal', 'support'],
        lifecycleStage: 'draft',
      },
      {
        id: 'legal',
        name: 'Legal',
        instructions: 'Answer legal questions',
        description: 'Legal desk',
        handoffDescription: 'Legal questions',
        enableRAG: true,
        lifecycleStage: 'archived',
      },
      { id: 'support', name: 'Support', enableRAG: false },
    ]);
    const byName = Object.fromEntries(
      agentsOf(result).map(e => [e.metadata.name, e]),
    );
    expect(byName['ogx-agent-router'].spec).toMatchObject({
      handoffs: [
        'airesource:default/ogx-agent-legal',
        'airesource:default/ogx-agent-support',
      ],
      instructions: 'Routes requests',
      lifecycle: 'experimental',
      owner: 'unknown',
    });
    expect(byName['ogx-agent-legal'].spec).toMatchObject({
      instructions: 'Answer legal questions',
      handoffDescription: 'Legal questions',
      enableRAG: true,
      lifecycle: 'deprecated',
    });
    expect(byName['ogx-agent-support'].spec).toMatchObject({
      instructions: 'OGX agent: Support',
      enableRAG: false,
    });
    expect(byName['ogx-agent-support'].spec).not.toHaveProperty(
      'handoffDescription',
    );
  });
});
