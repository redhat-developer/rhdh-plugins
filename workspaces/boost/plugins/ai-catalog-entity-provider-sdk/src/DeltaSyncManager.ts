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

import type { Entity } from '@backstage/catalog-model';
import type { EntityProviderConnection } from '@backstage/plugin-catalog-node';

/**
 * Persisted state for a sync cursor.
 *
 * @public
 */
export interface CursorState {
  /** The opaque cursor value (e.g. ETag, page token). */
  cursor: string;
  /** ISO-8601 timestamp of the last successful sync. */
  lastSyncTimestamp: string;
}

/**
 * Abstraction for persisting sync cursors.
 *
 * Implementations may use the catalog database, a cache service, or
 * any other durable storage. The SDK ships this interface so that
 * consuming backend plugins can provide a concrete implementation
 * backed by their own database connection.
 *
 * Retained legacy contract: the `get`/`set`/`delete(locationKey)`
 * signatures and opaque cursor semantics are unchanged and no `clear`
 * method is required. A stored cursor may be a pagination cursor or a
 * change token; it is not relabeled as a {@link SourceChangeStateStore}
 * token until its actual meaning is established. Native incremental
 * providers never store module-owned pagination cursors or marks here.
 *
 * @public
 */
export interface CursorStore {
  /**
   * Retrieve the cursor state for a provider.
   *
   * @param locationKey - The location key identifying the provider's
   *   entities (e.g. `"ogx/default"`).
   * @returns The persisted cursor state, or `undefined` if no cursor
   *   has been stored (first sync or after a clear).
   */
  get(locationKey: string): Promise<CursorState | undefined>;

  /**
   * Persist a cursor state for a provider.
   *
   * Called after a successful delta sync to record the cursor for
   * the next polling cycle.
   *
   * @param locationKey - The location key identifying the provider's
   *   entities.
   * @param state - The cursor state to persist.
   */
  set(locationKey: string, state: CursorState): Promise<void>;

  /**
   * Delete the stored cursor state for a provider.
   *
   * Deletion does not initiate a full refresh. The consuming provider
   * owns missing-cursor recovery and refresh orchestration.
   *
   * @param locationKey - The location key identifying the provider's
   *   entities.
   */
  delete(locationKey: string): Promise<void>;
}

/**
 * Input to {@link DeltaSyncManager.applyDelta}.
 *
 * Represents the changes reported by a connector since the last
 * sync cursor.
 *
 * @public
 */
export interface ApplyDeltaOptions {
  /** Entities that were added since the last cursor. */
  added: Entity[];
  /**
   * Entities that were updated since the last cursor.
   * Optional — connectors that do not distinguish additions from
   * updates may report everything via `added`. Defaults to `[]`.
   */
  updated?: Entity[];
  /** Entity references that were removed since the last cursor. */
  removed: Array<{ entityRef: string }>;
  /**
   * Cursor to persist for the next polling cycle.
   * When omitted, the existing cursor is left unchanged.
   */
  nextCursor?: string;
}

/**
 * Options for constructing a {@link DeltaSyncManager}.
 *
 * @public
 */
export interface DeltaSyncManagerOptions {
  /** The catalog entity provider connection. */
  connection: EntityProviderConnection;
  /** Storage backend for sync cursors. */
  cursorStore: CursorStore;
  /**
   * Location key identifying this provider's entities in the catalog.
   * Used in `applyMutation` calls so the catalog knows which
   * entities belong to this provider.
   */
  locationKey: string;
}

/**
 * Delta sync framework wrapping Backstage's
 * `applyMutation({ type: 'delta' })` API.
 *
 * Translates connector-reported additions, updates, and deletions
 * into catalog delta mutations, and manages cursor persistence so
 * providers can resume incremental sync across polling cycles.
 *
 * When no cursor is available (first run or after
 * {@link DeltaSyncManager.clearCursor}), the consuming provider
 * should fall back to a full refresh. This helper does not
 * orchestrate synchronization — consuming providers own durable
 * persistence, first/full refresh, source-cursor recovery, and
 * the choice to request deltas.
 *
 * Retained legacy helper, not a required path. It has no enumeration,
 * scheduling, pacing, retry or sweep engine, and it is not a wrapper of
 * the Backstage incremental ingestion module: native providers
 * ({@link AIAssetIncrementalEntityProvider}) let that module own
 * scheduling, page mutations, pagination state and mark/sweep, and must
 * not run this helper for the same ownership scope. Safety contract:
 * the mutation is applied before the cursor is saved, so a failed save is
 * recovered by idempotent reprocessing on a later scheduled invocation;
 * `removed` removes exactly the listed refs owned by this `locationKey`
 * (including all owned assets) without a tombstone, history or
 * acknowledgment store; {@link DeltaSyncManager.clearCursor} only deletes
 * this manager's stored cursor and starts no fetch, retry, catalog
 * mutation or sweep. Absence of `DeltaSyncManager` usage is not native
 * nonconformance.
 *
 * @example
 * ```ts
 * const manager = new DeltaSyncManager({
 *   connection,
 *   cursorStore: myCursorStore,
 *   locationKey: 'my-provider',
 * });
 *
 * const cursor = await manager.getCursor();
 * if (!cursor) {
 *   // First run — perform full refresh
 *   await connection.applyMutation({ type: 'full', entities: [...] });
 * } else {
 *   // Incremental sync
 *   const delta = await connector.fetchDelta(cursor);
 *   await manager.applyDelta({
 *     added: delta.added,
 *     removed: delta.removed,
 *     nextCursor: delta.nextCursor,
 *   });
 * }
 * ```
 *
 * @public
 */
export class DeltaSyncManager {
  private readonly connection: EntityProviderConnection;
  private readonly cursorStore: CursorStore;
  private readonly locationKey: string;

  constructor(options: DeltaSyncManagerOptions) {
    this.connection = options.connection;
    this.cursorStore = options.cursorStore;
    this.locationKey = options.locationKey;
  }

  /**
   * Apply a delta (incremental) mutation to the catalog.
   *
   * Merges `added` and `updated` entities into the `added` array
   * of Backstage's delta mutation (Backstage treats updates as
   * upserts). Passes `removed` entity refs to the `removed` array.
   * The merge does not deduplicate: if the same entity appears in
   * both `added` and `updated`, it is passed twice, which Backstage
   * resolves idempotently via upsert.
   *
   * After a successful mutation, persists the `nextCursor` (if
   * provided) for the next polling cycle. Cursor persistence is
   * at-least-once: if `applyMutation` succeeds but `cursorStore.set`
   * throws, the mutation stands but the cursor is not advanced, so
   * the next cycle re-applies the same delta (again idempotent via
   * upsert). The error propagates to the caller.
   *
   * @param options - The delta to apply.
   */
  async applyDelta(options: ApplyDeltaOptions): Promise<void> {
    const { added, updated = [], removed, nextCursor } = options;

    // Backstage's delta API treats updates as additions (upserts)
    const allAdded = [...added, ...updated].map(entity => ({
      entity,
      locationKey: this.locationKey,
    }));

    const allRemoved = removed.map(r => ({
      entityRef: r.entityRef,
      locationKey: this.locationKey,
    }));

    await this.connection.applyMutation({
      type: 'delta',
      added: allAdded,
      removed: allRemoved,
    });

    // Persist cursor after successful mutation
    if (nextCursor) {
      await this.cursorStore.set(this.locationKey, {
        cursor: nextCursor,
        lastSyncTimestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Retrieve the last persisted sync cursor.
   *
   * Returns `undefined` when no cursor has been stored (first sync
   * or after {@link DeltaSyncManager.clearCursor}). Providers should
   * treat a missing cursor as a signal to perform a full refresh.
   *
   * Uses the `locationKey` supplied at construction time — the same
   * key used by {@link DeltaSyncManager.applyDelta} to persist the
   * cursor — so the read is always consistent with the write.
   *
   * @returns The cursor string, or `undefined` if none exists.
   */
  async getCursor(): Promise<string | undefined> {
    const state = await this.cursorStore.get(this.locationKey);
    return state?.cursor;
  }

  /**
   * Delete the stored cursor state for this provider.
   *
   * Call this when the connector rejects the cursor (e.g. HTTP 412
   * Precondition Failed). Clearing only deletes stored cursor
   * state — it does not initiate a full refresh. The consuming
   * provider is responsible for detecting the missing cursor and
   * falling back to a full refresh on the next polling cycle.
   *
   * Uses the `locationKey` supplied at construction time — the same
   * key used by {@link DeltaSyncManager.applyDelta} to persist the
   * cursor — so the delete is always consistent with the write.
   */
  async clearCursor(): Promise<void> {
    await this.cursorStore.delete(this.locationKey);
  }
}

/**
 * Simple in-memory {@link CursorStore} implementation.
 *
 * Suitable for development and testing. Cursors are lost on process
 * restart. For production use, implement {@link CursorStore} with a
 * durable backend (e.g. the catalog database).
 *
 * @public
 */
export class InMemoryCursorStore implements CursorStore {
  private readonly store = new Map<string, CursorState>();

  /** {@inheritDoc CursorStore.get} */
  async get(locationKey: string): Promise<CursorState | undefined> {
    return this.store.get(locationKey);
  }

  /** {@inheritDoc CursorStore.set} */
  async set(locationKey: string, state: CursorState): Promise<void> {
    this.store.set(locationKey, state);
  }

  /** {@inheritDoc CursorStore.delete} */
  async delete(locationKey: string): Promise<void> {
    this.store.delete(locationKey);
  }
}
