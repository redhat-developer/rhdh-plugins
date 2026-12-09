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

import { TestDatabases } from '@backstage/backend-test-utils';
import {
  ConformanceProvider,
  createConformanceHost,
  passiveLocation,
  targetAsset,
} from './__testUtils__/nativeConformanceFixtures';

describe('SDK contracts through Backstage native incremental ingestion', () => {
  const databases = TestDatabases.create({ ids: ['SQLITE_3'] });

  it('submits pages across platform bursts and accepts a short final page after enumerating the whole source scope', async () => {
    const a = passiveLocation('source-a');
    const b = passiveLocation('source-b');
    const provider = new ConformanceProvider([
      {
        done: false,
        entities: [a, targetAsset('asset-a', a), targetAsset('extra-a', a)],
      },
      { done: true, entities: [b, targetAsset('asset-b', b)] },
    ]);
    const host = await createConformanceHost(databases, provider);
    try {
      expect(
        (await host.scheduler.getScheduledTasks()).filter(
          task => task.id === provider.getProviderName(),
        ),
      ).toHaveLength(1);
      await host.tick();
      expect((await host.status()).status.current_action).toBe('interstitial');
      expect(provider.calls).toEqual([{ cursor: undefined, burst: 1 }]);
      const partial = await host.waitForEntities(
        current => current.length === 3,
      );
      expect(partial.map(entity => entity.metadata.name)).not.toContain(
        'asset-b',
      );
      expect(provider.pageResults[0].done).toBe(false);

      await host.tick();
      expect((await host.status()).status.current_action).toBe('resting');
      expect(provider.calls).toEqual([
        { cursor: undefined, burst: 1 },
        { cursor: 1, burst: 2 },
      ]);
      const complete = await host.waitForEntities(
        current => current.length === 5,
      );
      expect(complete.map(entity => entity.metadata.name).sort()).toEqual([
        'asset-a',
        'asset-b',
        'extra-a',
        'source-a',
        'source-b',
      ]);
      expect(provider.pageResults.map(page => page.entities?.length)).toEqual([
        3, 2,
      ]);
      expect(provider.pageResults.map(page => page.done)).toEqual([
        false,
        true,
      ]);
    } finally {
      await host.stop();
    }
  });

  it.each(['HTTP 429', 'HTTP 503', 'unreadable collection'])(
    'does not sweep an unread source after %s and recovers on a later platform invocation',
    async failure => {
      const a = passiveLocation('source-a');
      const b = passiveLocation('source-b');
      const provider = new ConformanceProvider([
        {
          done: true,
          entities: [
            a,
            b,
            targetAsset('asset-a', a),
            targetAsset('asset-b', b),
          ],
        },
      ]);
      const host = await createConformanceHost(databases, provider);
      try {
        await host.tick();
        await host.waitForEntities(current => current.length === 4);
        provider.pages = [
          { done: false, entities: [a, targetAsset('asset-a', a, '2.0.0')] },
          new Error(failure),
        ];
        // The first platform invocation ends its zero-duration rest; the
        // next invocation begins a new source enumeration.
        await host.tick();
        await host.tick();
        const partial = await host.waitForEntities(current =>
          current.some(
            entity =>
              entity.metadata.name === 'asset-a' &&
              entity.metadata.annotations?.['rhdh.io/ai-asset-version'] ===
                '2.0.0',
          ),
        );
        expect(partial.map(entity => entity.metadata.name)).toContain(
          'asset-b',
        );

        const beforeFailure = provider.calls.length;
        const beforeResults = provider.pageResults.length;
        await host.tick();
        expect(provider.calls).toHaveLength(beforeFailure + 1);
        expect(provider.pageResults).toHaveLength(beforeResults);
        expect((await host.status()).status.current_action).toBe('backing off');
        expect(
          (await host.entities()).map(entity => entity.metadata.name),
        ).toContain('asset-b');

        provider.pages[1] = { done: true, entities: [b] };
        // Backstage owns the backoff transition and invokes the same native
        // continuation on a later scheduler tick. The adapter has no retry.
        await host.tick();
        expect(provider.calls).toHaveLength(beforeFailure + 1);
        await host.tick();
        expect(provider.calls.at(-1)?.cursor).toBe(1);
        expect((await host.status()).status.current_action).toBe('resting');
        const complete = await host.waitForEntities(
          current =>
            current.length === 3 &&
            !current.some(entity => entity.metadata.name === 'asset-b'),
        );
        expect(complete.map(entity => entity.metadata.name).sort()).toEqual([
          'asset-a',
          'source-a',
          'source-b',
        ]);
      } finally {
        await host.stop();
      }
    },
  );

  it('removes all assets after valid empty enumeration while keeping each configured Location', async () => {
    const a = passiveLocation('empty-a');
    const b = passiveLocation('empty-b');
    const provider = new ConformanceProvider([
      {
        done: true,
        entities: [a, b, targetAsset('asset-a', a), targetAsset('asset-b', b)],
      },
    ]);
    const host = await createConformanceHost(databases, provider);
    try {
      await host.tick();
      await host.waitForEntities(current => current.length === 4);
      provider.pages = [
        { done: false, entities: [a] },
        { done: true, entities: [b] },
      ];
      await host.tick();
      await host.tick();
      expect(
        (await host.entities()).some(
          entity => entity.metadata.name === 'asset-b',
        ),
      ).toBe(true);
      expect((await host.status()).status.current_action).toBe('interstitial');
      await host.tick();
      const empty = await host.waitForEntities(current => current.length === 2);
      expect(empty.map(entity => entity.metadata.name).sort()).toEqual([
        'empty-a',
        'empty-b',
      ]);
      expect(empty.every(entity => entity.kind === 'Location')).toBe(true);
      expect((await host.status()).status.current_action).toBe('resting');
    } finally {
      await host.stop();
    }
  });

  it('isolates rejected records, preserves source context and warnings, and permits normal completed-scan removal', async () => {
    const source = passiveLocation('validated');
    const options = { dateFormat: 'YYYY-DD-MM' } as const;
    const provider = new ConformanceProvider(
      [
        {
          done: true,
          entities: [
            source,
            targetAsset('rejected', source, '2026-13-01', options),
          ],
        },
      ],
      options,
    );
    const host = await createConformanceHost(databases, provider);
    try {
      await host.tick();
      await host.waitForEntities(current => current.length === 2);
      const rejected = targetAsset('rejected', source, '2026-13-01', options);
      delete rejected.metadata.annotations!['rhdh.io/ai-asset-category'];
      const invalidIdentity = targetAsset('', source, '2026-13-01', options);
      const valid = Array.from({ length: 9 }, (_, index) =>
        targetAsset(`valid-${index}`, source, '2026-13-01', options),
      );
      valid[0].metadata.annotations!['rhdh.io/ai-asset-version-scheme'] =
        'external-v1';
      provider.pages = [
        { done: true, entities: [source, rejected, invalidIdentity, ...valid] },
      ];
      await host.tick();
      await host.tick();
      const current = await host.waitForEntities(
        entities =>
          entities.length === 10 &&
          !entities.some(entity => entity.metadata.name === 'rejected'),
      );
      expect(provider.diagnostics).toHaveLength(2);
      expect(provider.diagnostics[0]).toContain('airesource:default/rejected');
      expect(provider.logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('external-v1'),
      );
      expect(provider.warnings).toHaveLength(1);
      expect(
        current.find(entity => entity.metadata.name === 'valid-1')?.metadata
          .annotations,
      ).toMatchObject({
        'rhdh.io/ai-asset-version': '0.0.0-20260113',
        'rhdh.io/ai-asset-version-original': '2026-13-01',
        'rhdh.io/ai-asset-source': 'location:sources/validated',
      });
      expect((await host.status()).status.current_action).toBe('resting');
    } finally {
      await host.stop();
    }
  });
});
