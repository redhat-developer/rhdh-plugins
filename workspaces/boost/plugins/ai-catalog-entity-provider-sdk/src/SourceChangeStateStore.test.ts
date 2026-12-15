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
  SourceChangeState,
  SourceChangeStateKey,
  SourceChangeStateStore,
} from './SourceChangeStateStore';

/**
 * Test-only store that serializes state the way a durable adopter store
 * would (JSON round trip). Not a production implementation.
 */
class JsonTestSourceChangeStateStore implements SourceChangeStateStore {
  private readonly rows: Record<string, string> = {};

  private static rowKey(key: SourceChangeStateKey): string {
    return JSON.stringify([key.providerName, key.sourceRef]);
  }

  async get(key: SourceChangeStateKey): Promise<SourceChangeState | undefined> {
    const row = this.rows[JsonTestSourceChangeStateStore.rowKey(key)];
    return row === undefined ? undefined : JSON.parse(row);
  }

  async set(
    key: SourceChangeStateKey,
    state: SourceChangeState,
  ): Promise<void> {
    this.rows[JsonTestSourceChangeStateStore.rowKey(key)] =
      JSON.stringify(state);
  }

  async delete(key: SourceChangeStateKey): Promise<void> {
    delete this.rows[JsonTestSourceChangeStateStore.rowKey(key)];
  }
}

/** Shared contract suite any adopter store implementation can run. */
function describeSourceChangeStateStoreContract(
  name: string,
  createStore: () => SourceChangeStateStore,
) {
  describe(`SourceChangeStateStore contract: ${name}`, () => {
    const sourceA: SourceChangeStateKey = {
      providerName: 'oci-skills',
      sourceRef: 'location:default/ai-source-oci-quay-prod',
    };
    const sourceB: SourceChangeStateKey = {
      providerName: 'oci-skills',
      sourceRef: 'location:default/ai-source-oci-quay-dev',
    };
    const otherProvider: SourceChangeStateKey = {
      providerName: 'mcp-registry',
      sourceRef: sourceA.sourceRef,
    };
    const stateA: SourceChangeState = {
      token: 'change-feed-token-1',
      lastSyncTimestamp: '2026-12-03T18:30:00.000Z',
    };

    it('resolves undefined for an unknown key', async () => {
      await expect(createStore().get(sourceA)).resolves.toBeUndefined();
    });

    it('isolates sources of one provider', async () => {
      const store = createStore();
      await expect(store.set(sourceA, stateA)).resolves.toBeUndefined();
      await expect(store.get(sourceB)).resolves.toBeUndefined();
      await expect(store.get(sourceA)).resolves.toEqual(stateA);
    });

    it('isolates providers sharing a source ref', async () => {
      const store = createStore();
      await store.set(sourceA, stateA);
      await expect(store.get(otherProvider)).resolves.toBeUndefined();
    });

    it('round-trips the ISO-8601 timestamp unchanged', async () => {
      const store = createStore();
      await store.set(sourceA, stateA);
      const stored = await store.get(sourceA);
      expect(stored?.lastSyncTimestamp).toBe('2026-12-03T18:30:00.000Z');
      expect(new Date(stored!.lastSyncTimestamp).toISOString()).toBe(
        stored!.lastSyncTimestamp,
      );
    });

    it('overwrites state for the same key only', async () => {
      const store = createStore();
      await store.set(sourceA, stateA);
      await store.set(sourceB, { ...stateA, token: 'b-1' });
      await store.set(sourceA, {
        token: 'change-feed-token-2',
        lastSyncTimestamp: '2026-12-04T00:00:00.000Z',
      });
      await expect(store.get(sourceA)).resolves.toEqual({
        token: 'change-feed-token-2',
        lastSyncTimestamp: '2026-12-04T00:00:00.000Z',
      });
      await expect(store.get(sourceB)).resolves.toEqual({
        ...stateA,
        token: 'b-1',
      });
    });

    it('deletes one key without affecting others', async () => {
      const store = createStore();
      await store.set(sourceA, stateA);
      await store.set(sourceB, stateA);
      await expect(store.delete(sourceA)).resolves.toBeUndefined();
      await expect(store.get(sourceA)).resolves.toBeUndefined();
      await expect(store.get(sourceB)).resolves.toEqual(stateA);
    });

    it('stores only JSON-serializable token state', async () => {
      const store = createStore();
      await store.set(sourceA, stateA);
      const stored = await store.get(sourceA);
      expect(JSON.parse(JSON.stringify(stored))).toEqual(stateA);
      expect(Object.keys(stored!).sort()).toEqual([
        'lastSyncTimestamp',
        'token',
      ]);
    });
  });
}

describeSourceChangeStateStoreContract(
  'JSON test store',
  () => new JsonTestSourceChangeStateStore(),
);
