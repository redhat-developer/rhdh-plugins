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
import { Agent } from 'undici';

import { OgxModelEntityProvider } from './OgxModelEntityProvider';
import type { OgxEntityProviderConfig } from '../types';

jest.mock('undici', () => ({
  Agent: jest.fn(() => ({ mocked: true })),
}));

const MockAgent = Agent as jest.MockedClass<typeof Agent>;

const mockFetch = jest.fn() as jest.MockedFunction<typeof global.fetch>;
global.fetch = mockFetch;

const defaultConfig: OgxEntityProviderConfig = {
  baseUrl: 'http://localhost:8321',
};

const PEM = '-----BEGIN CERTIFICATE-----\nTEST\n-----END CERTIFICATE-----';

function respond(body: unknown, init?: { ok?: boolean; status?: number }) {
  mockFetch.mockResolvedValueOnce({
    ok: init?.ok ?? true,
    status: init?.status ?? 200,
    json: async () => body,
  } as Response);
}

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

/** Run one native burst exactly as the incremental engine does. */
async function ingest(
  provider: OgxModelEntityProvider,
): Promise<EntityIteratorResult<never>> {
  let result: EntityIteratorResult<never> | undefined;
  await provider.around(async context => {
    result = await provider.next(context);
  });
  if (!result) throw new Error('burst was not invoked');
  return result;
}

function entitiesOf(result: EntityIteratorResult<never>): Entity[] {
  return (result.entities ?? []).map(deferred => deferred.entity);
}

function modelEntity(result: EntityIteratorResult<never>): Entity {
  const entity = entitiesOf(result).find(e => e.kind === 'AiModelServerAPI');
  if (!entity) throw new Error('model entity missing');
  return entity;
}

describe('OgxModelEntityProvider (native)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    MockAgent.mockClear();
  });

  it.each([
    ['http://localhost:8321/', 'http://localhost:8321/v1/models'],
    ['http://localhost:8321///', 'http://localhost:8321/v1/models'],
    ['http://localhost:8321/api/', 'http://localhost:8321/api/v1/models'],
  ])(
    'normalizes trailing slashes before querying %s',
    async (baseUrl, expectedUrl) => {
      respond({ data: [] });
      await ingest(
        new OgxModelEntityProvider({
          config: { baseUrl },
          logger: mockServices.logger.mock(),
        }),
      );
      expect(mockFetch).toHaveBeenCalledWith(expectedUrl, expect.any(Object));
    },
  );

  it('returns the existing provider name', () => {
    const provider = new OgxModelEntityProvider({
      config: defaultConfig,
      logger: mockServices.logger.mock(),
    });
    expect(provider.getProviderName()).toBe('ogx-model-entity-provider');
  });

  it('completes a single page with the aggregate entity and passive Location and no cursor', async () => {
    respond({
      object: 'list',
      data: [
        { id: 'meta-llama/Llama-3.1-8B-Instruct', owned_by: 'meta' },
        { id: 'ibm/granite-3.0', owned_by: 'ibm' },
      ],
    });
    const provider = new OgxModelEntityProvider({
      config: defaultConfig,
      logger: mockServices.logger.mock(),
    });

    const result = await ingest(provider);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:8321/v1/models',
      expect.anything(),
    );
    expect(result.done).toBe(true);
    expect(result.cursor).toBeUndefined();
    expect(result.entities).toHaveLength(2);
    for (const deferred of result.entities ?? []) {
      expect(deferred.locationKey).toBe('ogx-model-entity-provider');
    }

    const entity = modelEntity(result);
    expect(entity.metadata.name).toBe('ogx-model-server');
    expect(entity.metadata.namespace).toBeUndefined();
    expect(entity.spec).toMatchObject({
      type: 'ai-model-server',
      lifecycle: 'production',
      owner: 'user:default/meta',
      serverType: 'openai-v1',
      serverUrl: 'http://localhost:8321',
      models: {
        discoverable: true,
        available: ['meta-llama/Llama-3.1-8B-Instruct', 'ibm/granite-3.0'],
      },
    });
    expect(entity.metadata.annotations).toMatchObject({
      'backstage.io/managed-by-location':
        'ogx-model-entity-provider:ogx-model-server',
      'backstage.io/managed-by-origin-location':
        'ogx-model-entity-provider:ogx-model-server',
      [AI_ASSET_CATEGORY_ANNOTATION]: 'model-server',
      [AI_ASSET_SOURCE_ANNOTATION]: 'location:default/ai-source-ogx-models',
    });

    const location = entitiesOf(result).find(e => e.kind === 'Location');
    expect(location).toEqual({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Location',
      metadata: expect.objectContaining({
        name: 'ai-source-ogx-models',
        namespace: 'default',
        annotations: expect.objectContaining({
          [AI_SOURCE_REF_ANNOTATION]: 'location:default/ai-source-ogx-models',
        }),
      }),
      spec: {},
    });
    expect(location?.metadata.annotations?.[AI_SOURCE_REF_ANNOTATION]).toBe(
      entity.metadata.annotations?.[AI_ASSET_SOURCE_ANNOTATION],
    );
  });

  it('accepts a direct array response', async () => {
    respond([{ id: 'model-a' }]);
    const provider = new OgxModelEntityProvider({
      config: defaultConfig,
      logger: mockServices.logger.mock(),
    });
    const entity = modelEntity(await ingest(provider));
    expect((entity.spec as any).models.available).toEqual(['model-a']);
    expect(entity.spec?.owner).toBe('unknown');
  });

  it('keeps the aggregate entity and Location for a valid empty model list', async () => {
    respond({ data: [] });
    const provider = new OgxModelEntityProvider({
      config: defaultConfig,
      logger: mockServices.logger.mock(),
    });
    const result = await ingest(provider);
    expect(result.done).toBe(true);
    expect(entitiesOf(result).map(e => e.kind)).toEqual([
      'Location',
      'AiModelServerAPI',
    ]);
    expect((modelEntity(result).spec as any).models.available).toEqual([]);
  });

  it('uses a declared serverVersion as the raw version source', async () => {
    respond({ data: [] });
    const provider = new OgxModelEntityProvider({
      config: { ...defaultConfig, serverVersion: 'v0.2.1' },
      logger: mockServices.logger.mock(),
    });
    expect(modelEntity(await ingest(provider)).metadata.annotations).toEqual(
      expect.objectContaining({
        [AI_ASSET_VERSION_ANNOTATION]: '0.2.1',
        [AI_ASSET_VERSION_SCHEME_ANNOTATION]: 'semver',
        [AI_ASSET_VERSION_ORIGINAL_ANNOTATION]: 'v0.2.1',
      }),
    );
  });

  it('omits the original for an unchanged declared version', async () => {
    respond({ data: [] });
    const provider = new OgxModelEntityProvider({
      config: { ...defaultConfig, serverVersion: '1.4.0' },
      logger: mockServices.logger.mock(),
    });
    const annotations = modelEntity(await ingest(provider)).metadata
      .annotations!;
    expect(annotations[AI_ASSET_VERSION_ANNOTATION]).toBe('1.4.0');
    expect(annotations[AI_ASSET_VERSION_SCHEME_ANNOTATION]).toBe('semver');
    expect(annotations).not.toHaveProperty(
      AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
    );
  });

  it('does not guess a date format for a date-shaped serverVersion', async () => {
    respond({ data: [] });
    const provider = new OgxModelEntityProvider({
      config: { ...defaultConfig, serverVersion: '2026-12-10' },
      logger: mockServices.logger.mock(),
    });
    const annotations = modelEntity(await ingest(provider)).metadata
      .annotations!;
    expect(annotations[AI_ASSET_VERSION_SCHEME_ANNOTATION]).toBe('opaque');
    expect(annotations[AI_ASSET_VERSION_ORIGINAL_ANNOTATION]).toBe(
      '2026-12-10',
    );
  });

  it('uses no synthetic fallback when serverVersion is absent', async () => {
    respond({ data: [] });
    const provider = new OgxModelEntityProvider({
      config: defaultConfig,
      logger: mockServices.logger.mock(),
    });
    const annotations = modelEntity(await ingest(provider)).metadata
      .annotations!;
    expect(annotations[AI_ASSET_VERSION_ANNOTATION]).toBe('0.0.0-unknown');
    expect(annotations[AI_ASSET_VERSION_SCHEME_ANNOTATION]).toBe('unknown');
    expect(annotations).not.toHaveProperty(
      AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
    );
  });

  it.each([null, 42, {}])(
    'keeps model IDs when optional owned_by is %p',
    async ownedBy => {
      respond({
        data: [
          { id: 'unknown-owner', owned_by: ownedBy },
          { id: 'known-owner', owned_by: 'ibm' },
        ],
      });
      const provider = new OgxModelEntityProvider({
        config: defaultConfig,
        logger: mockServices.logger.mock(),
      });
      const entity = modelEntity(await ingest(provider));
      expect(entity.spec?.models).toEqual({
        discoverable: true,
        available: ['unknown-owner', 'known-owner'],
      });
      expect(entity.spec?.owner).toBe('user:default/ibm');
    },
  );

  it('skips malformed model entries by index and emits valid peers', async () => {
    respond({
      data: [
        { id: 'good-1' },
        { id: '' },
        'not-an-object',
        { id: 42, secret: 'hidden-value' },
        null,
        { id: 'good-2', owned_by: 'ibm' },
      ],
    });
    const { logger, child } = childLogger();
    const provider = new OgxModelEntityProvider({
      config: defaultConfig,
      logger,
    });

    const result = await ingest(provider);

    expect(result.done).toBe(true);
    expect((modelEntity(result).spec as any).models.available).toEqual([
      'good-1',
      'good-2',
    ]);
    expect(child.warn).toHaveBeenCalledTimes(4);
    const warnings = child.warn.mock.calls.map(call => String(call[0]));
    expect(warnings[0]).toContain('index 1');
    expect(warnings.join('\n')).not.toContain('hidden-value');
  });

  it.each([
    ['HTTP 429', () => respond({}, { ok: false, status: 429 })],
    ['HTTP 503', () => respond({}, { ok: false, status: 503 })],
    [
      'network error',
      () => mockFetch.mockRejectedValueOnce(new TypeError('fetch failed')),
    ],
    [
      'unreadable body',
      () =>
        mockFetch.mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => {
            throw new SyntaxError('Unexpected token');
          },
        } as unknown as Response),
    ],
    ['unexpected shape', () => respond({ models: 'nope' })],
  ])(
    'throws from around() without a completed page on %s',
    async (_name, arrange) => {
      arrange();
      const provider = new OgxModelEntityProvider({
        config: { ...defaultConfig, apiKey: 'super-secret-key' },
        logger: mockServices.logger.mock(),
      });
      const burst = jest.fn();

      const error = await provider.around(burst).then(
        () => undefined,
        (reason: unknown) => reason,
      );

      expect(String(error)).toMatch(/OGX/);
      expect(String(error)).not.toContain('super-secret-key');
      expect(burst).not.toHaveBeenCalled();
      // No provider retry: exactly one request per burst.
      expect(mockFetch).toHaveBeenCalledTimes(1);
    },
  );

  it('sends the Authorization header when apiKey is configured', async () => {
    respond({ data: [] });
    const provider = new OgxModelEntityProvider({
      config: { ...defaultConfig, apiKey: 'test-api-key' },
      logger: mockServices.logger.mock(),
    });
    await ingest(provider);
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:8321/v1/models',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer test-api-key',
        }),
      }),
    );
  });

  describe('TLS configuration', () => {
    it('does not create a dispatcher when neither caData nor skipTLSVerify is set', async () => {
      respond({ data: [] });
      const provider = new OgxModelEntityProvider({
        config: defaultConfig,
        logger: mockServices.logger.mock(),
      });
      await ingest(provider);
      expect(MockAgent).not.toHaveBeenCalled();
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8321/v1/models',
        expect.not.objectContaining({ dispatcher: expect.anything() }),
      );
    });

    it('verifies against a custom CA when caData is set', async () => {
      respond({ data: [{ id: 'model-1' }] });
      const provider = new OgxModelEntityProvider({
        config: {
          ...defaultConfig,
          baseUrl: 'https://ogx.example.com',
          caData: PEM,
        },
        logger: mockServices.logger.mock(),
      });
      await ingest(provider);
      expect(MockAgent).toHaveBeenCalledWith({
        connect: { ca: PEM, rejectUnauthorized: true },
      });
      expect(mockFetch).toHaveBeenCalledWith(
        'https://ogx.example.com/v1/models',
        expect.objectContaining({ dispatcher: expect.anything() }),
      );
    });

    it('gives skipTLSVerify precedence, warns once and reuses the dispatcher', async () => {
      respond({ data: [] });
      respond({ data: [] });
      respond({ data: [] });
      const { logger, child } = childLogger();
      const provider = new OgxModelEntityProvider({
        config: {
          ...defaultConfig,
          skipTLSVerify: true,
          caData: PEM,
          apiKey: 'key',
        },
        logger,
      });

      await ingest(provider);
      await ingest(provider);
      await ingest(provider);

      expect(MockAgent).toHaveBeenCalledTimes(1);
      expect(MockAgent).toHaveBeenCalledWith({
        connect: { rejectUnauthorized: false },
      });
      const tlsWarnings = child.warn.mock.calls.filter(call =>
        String(call[0]).includes('TLS certificate verification is disabled'),
      );
      expect(tlsWarnings).toHaveLength(1);
      expect(mockFetch).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({
          dispatcher: expect.anything(),
          headers: expect.objectContaining({ Authorization: 'Bearer key' }),
        }),
      );
    });

    it('treats non-2xx responses as failed reads under TLS settings', async () => {
      respond({}, { ok: false, status: 500 });
      const provider = new OgxModelEntityProvider({
        config: { ...defaultConfig, caData: PEM },
        logger: mockServices.logger.mock(),
      });
      await expect(provider.around(jest.fn())).rejects.toThrow('500');
    });

    it('logs invalid PEM only once across scheduled reads', async () => {
      respond({ data: [] });
      respond({ data: [] });
      const { logger, child } = childLogger();
      const provider = new OgxModelEntityProvider({
        config: { ...defaultConfig, caData: 'not-a-pem' },
        logger,
      });
      await ingest(provider);
      await ingest(provider);
      expect(child.error).toHaveBeenCalledTimes(1);
      expect(child.error).toHaveBeenCalledWith(
        expect.stringContaining('-----BEGIN CERTIFICATE-----'),
      );
    });

    it('does not log a PEM error for valid PEM markers', async () => {
      respond({ data: [] });
      const { logger, child } = childLogger();
      const provider = new OgxModelEntityProvider({
        config: { ...defaultConfig, caData: PEM },
        logger,
      });
      await ingest(provider);
      expect(child.error).not.toHaveBeenCalled();
    });
  });
});
