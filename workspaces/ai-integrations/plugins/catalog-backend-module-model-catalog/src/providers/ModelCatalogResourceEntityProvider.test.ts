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
import { parseLocationRef } from '@backstage/catalog-model';
import { mockServices } from '@backstage/backend-test-utils';
import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import { ModelCatalog } from '@redhat-ai-dev/model-catalog-types';

import {
  fetchModelCatalogFromKey,
  fetchModelCatalogKeys,
} from '../clients/BridgeResourceConnector';
import { ModelCatalogResourceEntityProvider } from './ModelCatalogResourceEntityProvider';

jest.mock('../clients/BridgeResourceConnector', () => ({
  ...jest.requireActual('../clients/BridgeResourceConnector'),
  fetchModelCatalogKeys: jest.fn(),
  fetchModelCatalogFromKey: jest.fn(),
}));

const CONFIG = {
  catalog: {
    providers: {
      modelCatalog: {
        development: {},
      },
    },
  },
} as const;

const fakeCatalog: ModelCatalog = {
  modelServer: {
    name: 'test-model-server',
    description: 'Test model server',
    lifecycle: 'production',
    owner: 'example-user',
    API: {
      url: 'https://api.example.com',
      type: 'openapi' as any,
      spec: 'https://example.com/openapi.json',
    },
  },
  models: [
    {
      name: 'ibm-granite',
      description: 'IBM Granite code model',
      lifecycle: 'production',
      owner: 'example-user',
    },
  ],
};

function httpError(status: number, statusText: string) {
  return Object.assign(new Error(statusText), { status });
}

function createProvider(data: object = CONFIG) {
  const logger = mockServices.logger.mock();
  const getPluginRequestToken = jest
    .fn()
    .mockResolvedValue({ token: 'mock-token' });
  const providers = ModelCatalogResourceEntityProvider.fromConfig({
    config: mockServices.rootConfig({ data }),
    logger: mockServices.logger.mock({ child: () => logger }),
    discovery: mockServices.discovery.mock({
      getBaseUrl: jest.fn().mockResolvedValue('http://localhost:9090'),
    }),
    auth: mockServices.auth.mock({
      getOwnServiceCredentials: jest.fn().mockResolvedValue({}),
      getPluginRequestToken,
    }),
  });
  return { providers, logger, getPluginRequestToken };
}

/** Runs one native burst cycle the way the incremental engine does. */
async function runBurst(
  provider: ModelCatalogResourceEntityProvider,
): Promise<{ done: boolean; entities: DeferredEntity[] }> {
  let result: { done: boolean; entities: DeferredEntity[] } | undefined;
  await provider.around(async context => {
    const page = await provider.next(context);
    result = { done: page.done, entities: page.entities ?? [] };
  });
  if (!result) throw new Error('burst was not invoked');
  return result;
}

describe('ModelCatalogResourceEntityProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates one provider per instance and keeps provider names', () => {
    const { providers } = createProvider({
      catalog: { providers: { modelCatalog: { a: {}, b: {} } } },
    });
    expect(providers.map(p => p.getProviderName())).toEqual([
      'ModelCatalogResourceEntityProvider:a',
      'ModelCatalogResourceEntityProvider:b',
    ]);
  });

  it('targets the receiving connector plugin for auth', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue([]);
    const { providers, getPluginRequestToken } = createProvider();
    await runBurst(providers[0]);
    expect(getPluginRequestToken).toHaveBeenCalledWith(
      expect.objectContaining({ targetPluginId: 'development' }),
    );
  });

  it('returns a single complete page with the mapped entities', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(['ibm-granite']);
    (fetchModelCatalogFromKey as jest.Mock).mockResolvedValue(fakeCatalog);
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);

    expect(result.done).toBe(true);
    expect(result.entities).toHaveLength(2);
    const [{ entity, locationKey }] = result.entities;
    expect(locationKey).toBe('ModelCatalogResourceEntityProvider:development');
    expect(entity.kind).toBe('AiModelServerAPI');
    expect(entity.metadata.name).toBe('test-model-server');
    expect(entity.metadata.annotations).toEqual(
      expect.objectContaining({
        'backstage.io/managed-by-location':
          'ModelCatalogResourceEntityProvider:development',
        'backstage.io/managed-by-origin-location':
          'ModelCatalogResourceEntityProvider:development',
      }),
    );
    expect(entity.spec?.models).toEqual({
      available: ['ibm-granite'],
      default: 'ibm-granite',
    });
  });

  it('completes with only its source Location for a genuine empty inventory', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue([]);
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);

    expect(result.done).toBe(true);
    expect(result.entities.map(item => item.entity.kind)).toEqual(['Location']);
    expect(fetchModelCatalogFromKey).not.toHaveBeenCalled();
  });

  it.each([
    [404, 'Not Found'],
    [503, 'Service Unavailable'],
  ])(
    'reports /list %s as not ready/incomplete without producing a page',
    async (status, text) => {
      (fetchModelCatalogKeys as jest.Mock).mockRejectedValue(
        httpError(status, text),
      );
      const { providers, logger } = createProvider();
      const burst = jest.fn();

      await expect(providers[0].around(burst)).rejects.toThrow(
        `(HTTP ${status})`,
      );
      expect(burst).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        expect.stringContaining('not ready or its inventory is incomplete'),
      );
      expect(fetchModelCatalogKeys).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    [429, 'Too Many Requests'],
    [500, 'Internal Server Error'],
  ])(
    'treats /list %s as a failed scan with no false empty result or retry',
    async (status, text) => {
      (fetchModelCatalogKeys as jest.Mock).mockRejectedValue(
        httpError(status, text),
      );
      const { providers, logger } = createProvider();
      const burst = jest.fn();

      await expect(providers[0].around(burst)).rejects.toThrow();
      expect(burst).not.toHaveBeenCalled();
      expect(fetchModelCatalogKeys).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to list model catalogs'),
        expect.objectContaining({ status }),
      );
    },
  );

  it('fails a transport error without producing a page', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockRejectedValue(
      new TypeError('fetch failed'),
    );
    const { providers } = createProvider();
    const burst = jest.fn();

    await expect(providers[0].around(burst)).rejects.toThrow(
      'enumeration from development failed',
    );
    expect(burst).not.toHaveBeenCalled();
  });

  it.each([[null], [undefined], [{}], [[1, 2]]])(
    'rejects an invalid /list body (%p) instead of completing empty',
    async body => {
      (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(body);
      const { providers } = createProvider();
      const burst = jest.fn();

      await expect(providers[0].around(burst)).rejects.toThrow(
        'invalid /list response',
      );
      expect(burst).not.toHaveBeenCalled();
    },
  );

  it('fails the scan when a detail read fails', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(['a', 'b']);
    (fetchModelCatalogFromKey as jest.Mock)
      .mockResolvedValueOnce(fakeCatalog)
      .mockRejectedValueOnce(httpError(500, 'Internal Server Error'));
    const { providers } = createProvider();
    const burst = jest.fn();

    await expect(providers[0].around(burst)).rejects.toThrow(
      'scan is incomplete',
    );
    expect(burst).not.toHaveBeenCalled();
  });

  it('skips an individually unmappable record and keeps the others', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(['bad', 'good']);
    (fetchModelCatalogFromKey as jest.Mock)
      .mockResolvedValueOnce({ models: [] })
      .mockResolvedValueOnce(fakeCatalog);
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);

    expect(result.done).toBe(true);
    expect(
      result.entities
        .filter(e => e.entity.kind !== 'Location')
        .map(e => e.entity.metadata.name),
    ).toEqual(['test-model-server']);
  });

  it('isolates a mapper exception and emits a successfully mapped peer', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(['bad', 'good']);
    // A fetched JSON document with null models throws in the real generator.
    (fetchModelCatalogFromKey as jest.Mock)
      .mockResolvedValueOnce({ ...fakeCatalog, models: null })
      .mockResolvedValueOnce(fakeCatalog);
    const { providers, logger } = createProvider();

    const result = await runBurst(providers[0]);

    expect(result.done).toBe(true);
    expect(
      result.entities
        .filter(e => e.entity.kind !== 'Location')
        .map(e => e.entity.metadata.name),
    ).toEqual(['test-model-server']);
    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining('Skipping unmappable'),
      expect.objectContaining({ name: 'TypeError' }),
    );
  });

  it('emits a validated passive source even for a ready empty inventory', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue([]);
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);

    expect(result).toEqual({
      done: true,
      entities: [
        {
          locationKey: 'ModelCatalogResourceEntityProvider:development',
          entity: {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Location',
            metadata: {
              name: 'ai-source-0685408c9ea85b4a288bff3c941614b3f938f351',
              namespace: 'default',
              annotations: {
                'backstage.io/managed-by-location':
                  'ModelCatalogResourceEntityProvider:development:ai-source-0685408c9ea85b4a288bff3c941614b3f938f351',
                'backstage.io/managed-by-origin-location':
                  'ModelCatalogResourceEntityProvider:development:ai-source-0685408c9ea85b4a288bff3c941614b3f938f351',
                'rhdh.io/ai-source-ref':
                  'location:default/ai-source-0685408c9ea85b4a288bff3c941614b3f938f351',
              },
            },
            spec: {},
          },
        },
      ],
    });
    expect(fetchModelCatalogFromKey).not.toHaveBeenCalled();
  });

  it('correlates source metadata and replaces copied version annotations without renaming the asset', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(['server']);
    (fetchModelCatalogFromKey as jest.Mock).mockResolvedValue({
      ...fakeCatalog,
      modelServer: {
        ...fakeCatalog.modelServer,
        annotations: {
          'rhdh.io/ai-asset-category': 'agent',
          'rhdh.io/ai-asset-source': 'untrusted-source',
          'rhdh.io/ai-asset-version': '9.9.9',
          'rhdh.io/ai-asset-version-scheme': 'semver',
          'rhdh.io/ai-asset-version-original': 'v9.9.9',
          'example.com/original': 'preserved',
        },
      },
    });
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);
    const asset = result.entities.find(
      item => item.entity.kind === 'AiModelServerAPI',
    )!.entity;
    const sourcePage = result.entities.find(
      item => item.entity.kind === 'Location',
    );
    expect(sourcePage).toBeDefined();
    const source = sourcePage!.entity;

    expect(asset.metadata.name).toBe('test-model-server');
    expect(asset.metadata.annotations).toEqual(
      expect.objectContaining({
        'rhdh.io/ai-asset-category': 'model-server',
        'rhdh.io/ai-asset-source':
          source.metadata.annotations!['rhdh.io/ai-source-ref'],
        'rhdh.io/ai-asset-version': '0.0.0-unknown',
        'rhdh.io/ai-asset-version-scheme': 'unknown',
        'example.com/original': 'preserved',
      }),
    );
    expect(asset.metadata.annotations).not.toHaveProperty(
      'rhdh.io/ai-asset-version-original',
    );
    expect(source.spec).toEqual({});
    expect(source.metadata.annotations).not.toHaveProperty(
      'rhdh.io/ai-asset-category',
    );
    expect(source.metadata.annotations).not.toHaveProperty(
      'rhdh.io/ai-asset-version',
    );
  });

  it('supplies parseable catalog management provenance on every emitted root', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue(['server']);
    (fetchModelCatalogFromKey as jest.Mock).mockResolvedValue(fakeCatalog);
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);

    for (const { entity } of result.entities) {
      for (const key of [
        'backstage.io/managed-by-location',
        'backstage.io/managed-by-origin-location',
      ]) {
        const ref = entity.metadata.annotations?.[key];
        expect(ref).toBeDefined();
        expect(() => parseLocationRef(ref!)).not.toThrow();
      }
    }
  });

  it('keeps source identities deterministic and distinct across configured instances', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue([]);
    const { providers } = createProvider({
      catalog: { providers: { modelCatalog: { development: {}, other: {} } } },
    });
    const first = await runBurst(providers[0]);
    const again = await runBurst(providers[0]);
    const second = await runBurst(providers[1]);

    expect(again).toEqual(first);
    expect(second.entities).toHaveLength(1);
    expect(first.entities).toHaveLength(1);
    expect(second.entities[0].entity.metadata.annotations).toEqual(
      expect.objectContaining({
        'rhdh.io/ai-source-ref':
          'location:default/ai-source-d04ac7de87b6efda0967cbca0102a996d74405b1',
      }),
    );
    expect(second.entities[0].entity.metadata.name).not.toBe(
      first.entities[0].entity.metadata.name,
    );
  });

  it('reports connection setup failure without exposing auth error details', async () => {
    const { providers, logger, getPluginRequestToken } = createProvider();
    getPluginRequestToken.mockRejectedValue(new Error('auth-secret-payload'));

    await expect(providers[0].around(jest.fn())).rejects.not.toThrow(
      'auth-secret-payload',
    );

    expect(
      JSON.stringify((logger.error as jest.Mock).mock.calls),
    ).not.toContain('auth-secret-payload');
  });

  it('keeps remote errors and detail keys out of diagnostics', async () => {
    const secret = 'sensitive-secret';
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue([
      `https://user:${secret}@private.example/model`,
    ]);
    (fetchModelCatalogFromKey as jest.Mock).mockRejectedValue(
      new Error(`Remote payload ${secret}`),
    );
    const { providers, logger } = createProvider();

    await expect(providers[0].around(jest.fn())).rejects.toThrow(
      'scan is incomplete',
    );

    expect(
      JSON.stringify((logger.error as jest.Mock).mock.calls),
    ).not.toContain(secret);
  });

  it('does not log the bearer token or response payloads', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockRejectedValue(
      httpError(500, 'Internal Server Error'),
    );
    const { providers, logger } = createProvider();

    await expect(providers[0].around(jest.fn())).rejects.toThrow();

    const logged = JSON.stringify([
      (logger.error as jest.Mock).mock.calls,
      (logger.info as jest.Mock).mock.calls,
      (logger.debug as jest.Mock).mock.calls,
    ]);
    expect(logged).not.toContain('mock-token');
  });
});
