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

import { McpRegistryEntityProvider } from './McpRegistryEntityProvider';
import {
  createDefaultConfig,
  createMockLogger,
  createMockServerDoc,
} from './testUtils';

function response(servers: unknown[], nextCursor?: unknown) {
  return new Response(JSON.stringify({ servers, metadata: { nextCursor } }));
}
function server(name = 'io.example/weather', version = '1.0.0') {
  return { server: createMockServerDoc(name, version) };
}
async function page(provider: McpRegistryEntityProvider, cursor?: any) {
  let result: any;
  await provider.around(async context => {
    result = await provider.next(context, cursor);
  });
  return result;
}
function setup(responses: Response[], overrides: any = {}) {
  const fetchApi = jest.fn();
  responses.forEach(value => fetchApi.mockResolvedValueOnce(value));
  const logger = createMockLogger();
  const provider = new McpRegistryEntityProvider(
    createDefaultConfig(overrides),
    logger,
    { fetchApi },
  );
  return { provider, fetchApi, logger };
}

describe('native MCP registry pages', () => {
  it('warns when retired traversal limits remain in configuration', () => {
    const { logger } = setup([], { maxEntries: 5000, pageLimit: 10 });
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('maxEntries is retired'),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('pageLimit is retired'),
    );
  });
  it('excludes equivalent URL credential rotation from the saved identity', async () => {
    const one = await page(
      setup([response([server()], 'next')], {
        baseUrl: 'https://user:old@registry.example.com',
      }).provider,
    );
    const next = setup([response([])], {
      baseUrl: 'https://user:new@registry.example.com',
    });
    expect((await page(next.provider, one.cursor)).done).toBe(true);
    expect(JSON.stringify(one.cursor)).not.toMatch(/user|old/);
  });
  it.each([
    null,
    {},
    { version: 9 },
    { version: 1, configuration: 'unknown', nextCursor: 'next', visited: [] },
  ])('rejects malformed saved cursors before fetching: %j', async cursor => {
    const next = setup([response([])]);
    await expect(page(next.provider, cursor)).rejects.toThrow(/cursor/);
    expect(next.fetchApi).not.toHaveBeenCalled();
  });

  it('invokes burst without fetching and preserves provider identity', async () => {
    const { provider, fetchApi } = setup([]);
    const burst = jest.fn();
    await provider.around(burst);
    expect(burst).toHaveBeenCalledTimes(1);
    expect(fetchApi).not.toHaveBeenCalled();
    expect(provider.getProviderName()).toBe('mcp-registry-provider');
  });
  it('fetches one page and resumes after JSON serialization in a new process', async () => {
    const first = setup([response([server()], 'opaque+/%token')]);
    const one = await page(first.provider);
    expect(one.done).toBe(false);
    expect(first.fetchApi).toHaveBeenCalledTimes(1);
    const next = setup([response([server('io.example/next')])]);
    expect(
      (await page(next.provider, JSON.parse(JSON.stringify(one.cursor)))).done,
    ).toBe(true);
    expect(
      new URL(next.fetchApi.mock.calls[0][0]).searchParams.get('cursor'),
    ).toBe('opaque+/%token');
  });
  it('emits a stable passive Location, including authoritative empty completion', async () => {
    const result = await page(setup([response([server()])]).provider);
    const asset = result.entities.find((e: any) => e.entity.kind === 'API');
    const location = result.entities.find(
      (e: any) => e.entity.kind === 'Location',
    );
    expect(location.entity.metadata.name).toMatch(/^ai-source-[a-f0-9]{40}$/);
    expect(location.entity.spec).toEqual({});
    const sourceRef = `location:default/${location.entity.metadata.name}`;
    expect(asset.entity.metadata.annotations['rhdh.io/ai-asset-source']).toBe(
      sourceRef,
    );
    expect(location.entity.metadata.annotations['rhdh.io/ai-source-ref']).toBe(
      sourceRef,
    );
    expect(location.entity.metadata.annotations).not.toHaveProperty(
      'rhdh.io/ai-asset-category',
    );
    expect(
      result.entities.every(
        (e: any) => e.locationKey === 'mcp-registry-provider',
      ),
    ).toBe(true);
    const empty = await page(setup([response([])]).provider);
    expect(empty.done).toBe(true);
    expect(empty.entities).toEqual([location]);
  });
  it('preserves raw version mapping and projects SDK metadata last', async () => {
    const result = await page(
      setup([response([server('io.example/weather', 'v2.1.3')])]).provider,
    );
    const entity = result.entities.find(
      (e: any) => e.entity.kind === 'API',
    ).entity;
    expect(entity.spec.type).toBe('mcp-server');
    // Frozen pre-adoption identity still includes the raw leading v.
    expect(entity.metadata.name).toBe(
      'mcp.registry__io.example-weather__v2.1.3-8be48813',
    );
    expect(
      entity.metadata.annotations['backstage.io/managed-by-location'],
    ).toBe('url:https://registry.example.com');
    expect(
      entity.metadata.annotations['backstage.io/managed-by-origin-location'],
    ).toBe('url:https://registry.example.com');
    expect(entity.metadata.annotations).toEqual(
      expect.objectContaining({
        'modelcontextprotocol.io/name': 'io.example/weather',
        'modelcontextprotocol.io/version': 'v2.1.3',
        'rhdh.io/ai-asset-category': 'mcp-server',
        'rhdh.io/ai-asset-version': '2.1.3',
        'rhdh.io/ai-asset-version-scheme': 'semver',
        'rhdh.io/ai-asset-version-original': 'v2.1.3',
        'redhat.com/rhdh-mcp-registry-sync-status': 'ok',
      }),
    );
  });
  it('isolates malformed records and emits no last-good cached replacement', async () => {
    const { provider, logger } = setup([
      response([server(), null, { server: { name: 'bad' } }]),
    ]);
    const result = await page(provider);
    expect(result.done).toBe(true);
    expect(
      result.entities.filter((e: any) => e.entity.kind === 'API'),
    ).toHaveLength(1);
    expect(logger.warn).toHaveBeenCalled();
    expect(
      (
        await page(setup([response([{ server: { name: 'bad' } }])]).provider)
      ).entities.map((e: any) => e.entity.kind),
    ).toEqual(['Location']);
  });
  it('retains source filters, mapping defaults and request options', async () => {
    const packageOnly = server('io.example/package');
    packageOnly.server.remotes = [];
    const { provider, fetchApi } = setup([response([server(), packageOnly])], {
      remotesOnly: true,
      latestVersion: true,
      pageSize: 17,
      baseName: 'custom',
      defaultOwner: 'group:default/owner',
      defaultLifecycle: 'production',
    });
    const assets = (await page(provider)).entities.filter(
      (e: any) => e.entity.kind === 'API',
    );
    expect(assets).toHaveLength(1);
    expect(assets[0].entity.metadata.name).toContain('custom');
    expect(assets[0].entity.spec.owner).toBe('group:default/owner');
    expect(assets[0].entity.spec.lifecycle).toBe('production');
    const url = new URL(fetchApi.mock.calls[0][0]);
    expect(url.searchParams.get('limit')).toBe('17');
    expect(url.searchParams.get('version')).toBe('latest');
  });
  it('enumerates beyond the retired 5000-record cap without buffering all pages', async () => {
    const fetchApi = jest.fn(async (url: Parameters<typeof fetch>[0]) => {
      const offset = Number(
        new URL(String(url)).searchParams.get('cursor') ?? 0,
      );
      return response(
        Array.from({ length: 1000 }, (_, i) =>
          server(`io.example/s${offset + i}`),
        ),
        offset < 5000 ? String(offset + 1000) : undefined,
      );
    });
    const provider = new McpRegistryEntityProvider(
      createDefaultConfig({ maxEntries: 5000, pageLimit: 1 }),
      createMockLogger(),
      { fetchApi },
    );
    let cursor: any;
    let count = 0;
    for (let i = 0; i < 6; i++) {
      const result = await page(provider, cursor);
      count += result.entities.filter(
        (e: any) => e.entity.kind === 'API',
      ).length;
      expect(result.done).toBe(i === 5);
      cursor = JSON.parse(JSON.stringify(result.cursor ?? null)) ?? undefined;
    }
    expect(count).toBe(6000);
    expect(fetchApi).toHaveBeenCalledTimes(6);
  });
  it('detects repeated cursors across a restart', async () => {
    const one = await page(setup([response([server()], 'repeat')]).provider);
    await expect(
      page(setup([response([server()], 'repeat')]).provider, one.cursor),
    ).rejects.toThrow(/repeated cursor/i);
  });
  it.each([
    { baseUrl: 'https://other.example.com' },
    { apiVersion: 'v2' },
    { pageSize: 19 },
    { remotesOnly: true },
    { latestVersion: true },
    { baseName: 'new' },
    { defaultOwner: 'group:new' },
    { defaultLifecycle: 'production' },
    { hostAllowList: ['registry.example.com'] },
  ])(
    'rejects incompatible traversal config before fetching: %j',
    async override => {
      const one = await page(setup([response([server()], 'next')]).provider);
      const next = setup([response([])], override);
      await expect(page(next.provider, one.cursor)).rejects.toThrow(
        /configuration.*fresh|fresh.*configuration/i,
      );
      expect(next.fetchApi).not.toHaveBeenCalled();
    },
  );
  it('permits native pacing and retired limit changes across restart', async () => {
    const one = await page(setup([response([server()], 'next')]).provider);
    expect(
      (
        await page(
          setup([response([])], {
            ingestion: { burstLength: { minutes: 9 } },
            maxEntries: 1,
            pageLimit: 1,
          }).provider,
          one.cursor,
        )
      ).done,
    ).toBe(true);
  });
  it.each([429, 500, 503, 410])(
    'reports HTTP %s incomplete without retry or payload leakage',
    async status => {
      const { provider, fetchApi } = setup([
        new Response('top-secret-payload', { status }),
      ]);
      await expect(page(provider)).rejects.toThrow(`HTTP ${status}`);
      expect(fetchApi).toHaveBeenCalledTimes(1);
      const error = await page(
        setup([new Response('top-secret-payload', { status })]).provider,
      ).catch(failure => failure);
      expect(String(error)).not.toContain('top-secret-payload');
    },
  );
  it.each([
    null,
    {},
    { servers: [] },
    { servers: [], metadata: [] },
    { servers: [], metadata: { nextCursor: 42 } },
  ])('rejects malformed pagination envelopes: %j', async body => {
    await expect(
      page(setup([new Response(JSON.stringify(body))]).provider),
    ).rejects.toThrow();
  });
  it('a later failed page cannot return completed empty output', async () => {
    const { provider } = setup([
      response([server()], 'next'),
      new Response('error', { status: 503 }),
    ]);
    const one = await page(provider);
    expect(one.entities.some((e: any) => e.entity.kind === 'API')).toBe(true);
    await expect(page(provider, one.cursor)).rejects.toThrow();
  });
});
