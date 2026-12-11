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
    expect(result.entities).toHaveLength(1);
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

  it('completes with an empty page for a genuine empty inventory', async () => {
    (fetchModelCatalogKeys as jest.Mock).mockResolvedValue([]);
    const { providers } = createProvider();

    const result = await runBurst(providers[0]);

    expect(result).toEqual({ done: true, entities: [] });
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
    expect(result.entities.map(e => e.entity.metadata.name)).toEqual([
      'test-model-server',
    ]);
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
    expect(result.entities.map(e => e.entity.metadata.name)).toEqual([
      'test-model-server',
    ]);
    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining('Skipping unmappable'),
      expect.objectContaining({ name: 'TypeError' }),
    );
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
