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

// Legacy consumer fixtures: these use only the v2.0.1 public entry point.
import type { Entity } from '@backstage/catalog-model';
import type { EntityProviderConnection } from '@backstage/plugin-catalog-node';
import {
  DeltaSyncManager,
  InMemoryCursorStore,
  type AIAssetEntityProvider,
  type ApplyDeltaOptions,
  type CursorState,
  type CursorStore,
  type DeltaResult,
} from './index';

function entity(name: string): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'AiResource',
    metadata: { name },
    spec: { type: 'skill' },
  };
}

function mockConnection() {
  return {
    applyMutation: jest.fn().mockResolvedValue(undefined),
    refresh: jest.fn().mockResolvedValue(undefined),
  };
}

/** Existing implementer with only get/set/delete — no clear(). */
class LegacyRecordingCursorStore implements CursorStore {
  readonly calls: string[] = [];
  private readonly inner = new InMemoryCursorStore();
  failNextSet = false;

  async get(locationKey: string): Promise<CursorState | undefined> {
    this.calls.push(`get:${locationKey}`);
    return this.inner.get(locationKey);
  }

  async set(locationKey: string, state: CursorState): Promise<void> {
    this.calls.push(`set:${locationKey}`);
    if (this.failNextSet) {
      this.failNextSet = false;
      throw new Error('cursor store unavailable');
    }
    return this.inner.set(locationKey, state);
  }

  async delete(locationKey: string): Promise<void> {
    this.calls.push(`delete:${locationKey}`);
    return this.inner.delete(locationKey);
  }
}

/** Existing provider implementer: AsyncGenerator entities(), optional delta(). */
class LegacyProvider implements AIAssetEntityProvider {
  async connect(): Promise<void> {}

  async *entities(): AsyncGenerator<Entity> {
    yield entity('a');
  }

  getProviderName(): string {
    return 'Legacy';
  }

  getProviderId(): string {
    return 'default';
  }

  async delta(cursor?: string): Promise<DeltaResult> {
    return { added: [entity('b')], removed: [], nextCursor: `${cursor}-next` };
  }
}

/** Existing provider without delta(). */
class FullRefreshOnlyProvider implements AIAssetEntityProvider {
  async connect(): Promise<void> {}

  async *entities(): AsyncGenerator<Entity> {
    yield entity('c');
  }

  getProviderName(): string {
    return 'FullOnly';
  }

  getProviderId(): string {
    return 'default';
  }
}

describe('legacy provider and store implementers', () => {
  it('keep compiling and running without new required methods', async () => {
    const providers: AIAssetEntityProvider[] = [
      new LegacyProvider(),
      new FullRefreshOnlyProvider(),
    ];
    const names: string[] = [];
    for (const provider of providers) {
      await provider.connect();
      for await (const e of provider.entities()) {
        names.push(e.metadata.name);
      }
    }
    expect(names).toEqual(['a', 'c']);
    expect(providers[1].delta).toBeUndefined();
    await expect(providers[0].delta?.('t1')).resolves.toMatchObject({
      nextCursor: 't1-next',
    });
  });
});

describe('DeltaSyncManager legacy regressions', () => {
  function setup() {
    const connection = mockConnection();
    const cursorStore = new LegacyRecordingCursorStore();
    const manager = new DeltaSyncManager({
      connection: connection as unknown as EntityProviderConnection,
      cursorStore,
      locationKey: 'legacy/default',
    });
    return { connection, cursorStore, manager };
  }

  it('getCursor reads only the manager-scoped key and starts no work', async () => {
    const { connection, cursorStore, manager } = setup();
    await cursorStore.set('other/source', {
      cursor: 'other',
      lastSyncTimestamp: '2026-12-01T00:00:00.000Z',
    });
    cursorStore.calls.length = 0;
    await expect(manager.getCursor()).resolves.toBeUndefined();
    expect(cursorStore.calls).toEqual(['get:legacy/default']);
    expect(connection.applyMutation).not.toHaveBeenCalled();
    expect(connection.refresh).not.toHaveBeenCalled();
  });

  it('clearCursor deletes only the manager key and starts no fetch, mutation or sweep', async () => {
    const { connection, cursorStore, manager } = setup();
    await manager.applyDelta({ added: [], removed: [], nextCursor: 'c1' });
    await cursorStore.set('other/source', {
      cursor: 'other',
      lastSyncTimestamp: '2026-12-01T00:00:00.000Z',
    });
    connection.applyMutation.mockClear();
    cursorStore.calls.length = 0;

    await manager.clearCursor();

    expect(cursorStore.calls).toEqual(['delete:legacy/default']);
    await expect(manager.getCursor()).resolves.toBeUndefined();
    await expect(cursorStore.get('other/source')).resolves.toMatchObject({
      cursor: 'other',
    });
    expect(connection.applyMutation).not.toHaveBeenCalled();
    expect(connection.refresh).not.toHaveBeenCalled();
  });

  it('applies the mutation before saving the cursor', async () => {
    const { connection, cursorStore, manager } = setup();
    const order: string[] = [];
    connection.applyMutation.mockImplementation(async () => {
      order.push('mutation');
    });
    const originalSet = cursorStore.set.bind(cursorStore);
    jest.spyOn(cursorStore, 'set').mockImplementation(async (key, state) => {
      order.push('cursor');
      return originalSet(key, state);
    });
    await manager.applyDelta({
      added: [entity('a')],
      removed: [],
      nextCursor: 'c1',
    });
    expect(order).toEqual(['mutation', 'cursor']);
  });

  it('does not save the cursor when the mutation fails', async () => {
    const { connection, cursorStore, manager } = setup();
    connection.applyMutation.mockRejectedValueOnce(new Error('catalog down'));
    await expect(
      manager.applyDelta({
        added: [entity('a')],
        removed: [],
        nextCursor: 'c1',
      }),
    ).rejects.toThrow('catalog down');
    expect(cursorStore.calls).not.toContain('set:legacy/default');
    await expect(manager.getCursor()).resolves.toBeUndefined();
  });

  it('recovers a cursor-save failure by idempotent reprocessing on a later invocation', async () => {
    const { connection, cursorStore, manager } = setup();
    await manager.applyDelta({ added: [], removed: [], nextCursor: 'c0' });
    cursorStore.failNextSet = true;
    const delta: ApplyDeltaOptions = {
      added: [entity('a')],
      removed: [{ entityRef: 'airesource:default/gone' }],
      nextCursor: 'c1',
    };

    await expect(manager.applyDelta(delta)).rejects.toThrow(
      'cursor store unavailable',
    );
    // Mutation stood, cursor did not advance: no retry was attempted.
    expect(connection.applyMutation).toHaveBeenCalledTimes(2);
    await expect(manager.getCursor()).resolves.toBe('c0');

    // A later scheduled invocation re-reads c0 and re-applies the same delta.
    await manager.applyDelta(delta);
    expect(connection.applyMutation).toHaveBeenCalledTimes(3);
    expect(connection.applyMutation.mock.calls[1][0]).toEqual(
      connection.applyMutation.mock.calls[2][0],
    );
    await expect(manager.getCursor()).resolves.toBe('c1');
  });

  it('token reset starts no fetch, retry or mutation', async () => {
    const { connection, manager } = setup();
    const provider = new LegacyProvider();
    const deltaSpy = jest.spyOn(provider, 'delta');
    await manager.applyDelta({ added: [], removed: [], nextCursor: 'c1' });
    connection.applyMutation.mockClear();

    await manager.clearCursor();

    expect(deltaSpy).not.toHaveBeenCalled();
    expect(connection.applyMutation).not.toHaveBeenCalled();
  });

  it('keeps added/updated/removed and string nextCursor behavior', async () => {
    const { connection, manager } = setup();
    await manager.applyDelta({
      added: [entity('a')],
      updated: [entity('b')],
      removed: [{ entityRef: 'airesource:default/c' }],
      nextCursor: 'token-1',
    });
    expect(connection.applyMutation).toHaveBeenCalledWith({
      type: 'delta',
      added: [
        { entity: entity('a'), locationKey: 'legacy/default' },
        { entity: entity('b'), locationKey: 'legacy/default' },
      ],
      removed: [
        { entityRef: 'airesource:default/c', locationKey: 'legacy/default' },
      ],
    });
    await expect(manager.getCursor()).resolves.toBe('token-1');
  });

  it('preserves the stored cursor when nextCursor is omitted', async () => {
    const { manager } = setup();
    await manager.applyDelta({ added: [], removed: [], nextCursor: 'keep' });
    await manager.applyDelta({ added: [entity('a')], removed: [] });
    await expect(manager.getCursor()).resolves.toBe('keep');
  });

  it('removes all owned assets and passes duplicate removals through, scoped to the locationKey', async () => {
    const { connection, manager } = setup();
    const refs = ['airesource:default/a', 'airesource:default/b'];
    await manager.applyDelta({
      added: [],
      removed: [...refs, refs[0]].map(entityRef => ({ entityRef })),
    });
    const mutation = connection.applyMutation.mock.calls[0][0];
    expect(mutation.added).toEqual([]);
    expect(mutation.removed).toEqual([
      { entityRef: refs[0], locationKey: 'legacy/default' },
      { entityRef: refs[1], locationKey: 'legacy/default' },
      { entityRef: refs[0], locationKey: 'legacy/default' },
    ]);
  });

  it('stores the legacy cursor as an opaque CursorState, not a source change token', async () => {
    const { cursorStore, manager } = setup();
    await manager.applyDelta({ added: [], removed: [], nextCursor: 'etag-1' });
    const stored = await cursorStore.get('legacy/default');
    expect(Object.keys(stored!).sort()).toEqual([
      'cursor',
      'lastSyncTimestamp',
    ]);
    expect(stored!.cursor).toBe('etag-1');
  });
});
