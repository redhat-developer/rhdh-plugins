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

// Type-only imports: importing the SDK never loads, registers or starts the
// incremental ingestion module.
import type {
  EntityIteratorResult,
  IncrementalEntityProvider,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

/**
 * Native incremental AI asset provider: a type-only alias of Backstage's
 * `IncrementalEntityProvider` from
 * `@backstage/plugin-catalog-backend-module-incremental-ingestion`.
 *
 * Adapters implement `getProviderName()`, `next(context, cursor?)` and
 * `around(burst)`, returning `EntityIteratorResult` pages with explicit
 * `done`/`cursor` semantics. `around` must rebuild the context `next` needs
 * for every burst; no hidden state from a prior process is assumed.
 *
 * Register providers with
 * `incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`
 * with the incremental module installed in the host. The module owns
 * scheduling, burst/rest pacing, backoff, pagination cursors and marks, page
 * mutations and sweep. Do not run a second scheduler or mutation loop, or
 * collect every page into one full mutation, for the same ownership scope.
 *
 * Return `done: true` only after the provider's entire registered ownership
 * scope is enumerated — every configured source, including each passive
 * source Location, even when a source has no assets. A failed or partial
 * source read must be thrown back to the module (no SDK retry, wait or
 * timer) rather than reported as an empty completed page.
 *
 * The legacy {@link AIAssetEntityProvider} remains available; it is not this
 * native contract and no `entities()` or `refresh()` method is required here.
 *
 * @public
 */
export type AIAssetIncrementalEntityProvider<TCursor, TContext> =
  IncrementalEntityProvider<TCursor, TContext>;

/**
 * Native incremental-ingestion page result, re-exported without runtime loading.
 *
 * @public
 */
export type { EntityIteratorResult };
