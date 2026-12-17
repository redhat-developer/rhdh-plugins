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

/**
 * Key of a {@link SourceChangeStateStore} entry.
 *
 * @public
 */
export interface SourceChangeStateKey {
  /** Stable registered provider name (`getProviderName()`). */
  providerName: string;
  /**
   * Canonical full entity reference of the configured source Location,
   * e.g. `location:default/ai-source-oci-quay-prod`.
   */
  sourceRef: string;
}

/**
 * Verified source change token state for one configured source.
 *
 * @public
 */
export interface SourceChangeState {
  /**
   * JSON-serializable change-feed token with documented changed-record
   * semantics. An ETag alone does not establish such a feed.
   */
  token: string;
  /**
   * ISO-8601 timestamp of the last successful source sync, following the
   * {@link CursorState.lastSyncTimestamp} convention.
   */
  lastSyncTimestamp: string;
}

/**
 * Contract for additional cross-scan source change-token state.
 *
 * Use it only when an adapter consumes a verified server-side change feed.
 * Native pagination cursors and mark/sweep state belong to the Backstage
 * incremental ingestion module and must never be copied into this store;
 * native-only enumeration needs no store. Artifact digests and observation
 * revisions are not change tokens.
 *
 * The contract has no acknowledgment, last-good-entity or pagination fields.
 * The SDK ships no production implementation: a concrete adopter that needs
 * this state owns durable storage and migrations. A generic cache is not
 * evidence of crash durability. Legacy {@link CursorStore} cursors are not
 * change tokens until their actual meaning is established.
 *
 * @public
 */
export interface SourceChangeStateStore {
  /** Resolve the stored state for the key, or `undefined` when none exists. */
  get(key: SourceChangeStateKey): Promise<SourceChangeState | undefined>;
  /** Persist state for the key only; other sources are unaffected. */
  set(key: SourceChangeStateKey, state: SourceChangeState): Promise<void>;
  /** Delete state for the key only. Deletion starts no source work. */
  delete(key: SourceChangeStateKey): Promise<void>;
}
