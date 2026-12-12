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

import { createHash, randomUUID } from 'node:crypto';
import type {
  AuthService,
  DiscoveryService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import type { CatalogApi } from '@backstage/catalog-client';
import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import { InputError } from '@backstage/errors';
import {
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  buildVersionAnnotations,
  validateAIAssetMetadata,
  type AIAssetIncrementalEntityProvider,
  type EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import { calculateReconciliationPlan } from './reconciliation-planner';
import type {
  PendingAcknowledgment,
  PendingDelta,
  ReconciliationStore,
} from './reconciliation-store';
import type { NativeSkillsView, PendingNativePage } from './native-state';
import { consumeSnapshot } from './snapshot-consumer';
import { withRequestTimeout } from './request-timeout';
import { buildSkillsSourceLocation } from './source-location';
import type {
  CommittedSourceState,
  ExternalOwnership,
  PlannedRemoval,
  SkillsCatalogProviderConfig,
  SourceConsumerConfig,
} from './types';

/** Native pagination points into a durable source observation, not live memory. @public */
export interface SkillsNativeCursor {
  viewId: string;
  offset: number;
}
/** Per-burst delivery evidence is deliberately not reconstructed from native marks. @public */
export interface SkillsBurstContext {
  initialized: boolean;
  emitted: boolean;
  lastPage?: PendingNativePage;
}

// Bounded connector snapshots contain at most 1,000 records each. Native pages
// remain smaller so a view can continue across bursts and process restarts.
const NATIVE_PAGE_SIZE = 100;

class SupersededRevisionError extends Error {
  constructor(revision: string) {
    super(`Revision ${revision} has been superseded`);
    this.name = 'SupersededRevisionError';
  }
}

/**
 * One native provider for configured NPX and OCI snapshot sources. The upstream
 * engine owns scheduling, cursor/marks, mutations and whole-provider sweep.
 * Durable views preserve source observations; a pending range is replayed after
 * interrupted delivery. Neither a saved cursor nor a mark commits source state.
 * @public
 */
export class SkillsCatalogProvider
  implements
    AIAssetIncrementalEntityProvider<SkillsNativeCursor, SkillsBurstContext>
{
  private readonly logger: LoggerService;
  private readonly configuration: string;

  constructor(
    private readonly config: SkillsCatalogProviderConfig,
    private readonly discovery: DiscoveryService,
    private readonly auth: AuthService,
    logger: LoggerService,
    private readonly store: ReconciliationStore,
    private readonly catalogApi: Pick<CatalogApi, 'getEntitiesByRefs'>,
  ) {
    if (!catalogApi || typeof catalogApi.getEntitiesByRefs !== 'function') {
      throw new InputError(
        'SkillsCatalogProvider requires catalog visibility verification',
      );
    }
    this.logger = logger.child({
      plugin: 'skills-catalog-provider',
      target: this.getProviderName(),
    });
    this.configuration = createHash('sha256')
      .update(
        JSON.stringify({
          id: config.id,
          sources: config.sources,
          namespace: config.namespace,
          defaultOwner: config.defaultOwner,
          defaultLifecycle: config.defaultLifecycle,
        }),
      )
      .digest('hex');
  }

  getProviderName(): string {
    return `SkillsCatalogProvider:${this.config.id}`;
  }

  async around(
    burst: (context: SkillsBurstContext) => Promise<void>,
  ): Promise<void> {
    // Existing OCI content-release checks are best-effort compatibility work.
    // Even a failed ACK must never suppress native pages or healthy NPX imports.
    try {
      for (const ack of await this.store.getAllPendingAcknowledgments()) {
        if (
          !this.config.sources.some(
            source =>
              source.sourceType === ack.sourceType &&
              source.sourceId === ack.sourceId,
          )
        )
          continue;
        try {
          await this.tryDeliverAcknowledgment(ack);
        } catch {
          this.logger.warn(
            `Source ${ack.sourceId}: acknowledgment deferred until a later native invocation`,
          );
        }
      }
    } catch {
      this.logger.warn(
        'Source acknowledgments unavailable; continuing native ingestion',
      );
    }
    const context: SkillsBurstContext = { initialized: false, emitted: false };
    await burst(context);
    // The engine awaits applyMutation before resolving burst. On rejection this
    // line is not reached and the exact pending range remains recoverable.
    await this.confirmLastPage(context);
  }

  async next(
    context: SkillsBurstContext,
    cursor?: SkillsNativeCursor,
  ): Promise<EntityIteratorResult<SkillsNativeCursor>> {
    // Reaching next again in this same callback proves the preceding page was
    // applied. A cursor supplied by a new process does not prove that.
    await this.confirmLastPage(context);
    if (!context.initialized) {
      context.initialized = true;
      const pending = await this.store.getPendingNativePage();
      if (pending) {
        const view = await this.loadView(pending.viewId);
        if (cursor) {
          this.assertCursor(cursor);
          if (cursor.viewId === pending.viewId) {
            if (
              cursor.offset !== pending.start &&
              cursor.offset !== pending.end
            )
              throw new Error(
                'Skills source delivery range is incompatible with the saved cursor',
              );
          } else {
            const prior = await this.loadView(cursor.viewId);
            if (
              prior.complete ||
              cursor.offset !== prior.entities.length ||
              pending.start !== 0
            )
              throw new Error(
                'Skills source view does not match the saved cursor',
              );
          }
        }
        // A supported fresh native scan has no cursor: replay the whole durable
        // view so every entity is marked, rather than resuming at an old offset.
        return this.emitPage(context, view, cursor ? pending.start : 0);
      }
    }
    let view: NativeSkillsView;
    let offset: number;
    if (cursor) {
      this.assertCursor(cursor);
      view = await this.loadView(cursor.viewId);
      offset = cursor.offset;
      if (offset > view.entities.length)
        throw new Error('Skills source cursor exceeds its durable view');
      if (offset === view.entities.length && !view.complete) {
        if (context.emitted)
          throw new Error(
            'Skills source inventory is incomplete; waiting for the next Backstage invocation',
          );
        // One new observation per around invocation, including when the cursor
        // reached a failed peer. This avoids freezing healthy sources behind it.
        view = await this.createView();
        offset = 0;
      }
    } else {
      view = await this.createView();
      offset = 0;
    }
    return this.emitPage(context, view, offset);
  }

  private assertCursor(cursor: SkillsNativeCursor): void {
    if (
      !cursor ||
      typeof cursor.viewId !== 'string' ||
      !Number.isSafeInteger(cursor.offset) ||
      cursor.offset < 0
    )
      throw new Error('Invalid Skills native source-view cursor');
  }

  private async loadView(id: string): Promise<NativeSkillsView> {
    const view = await this.store.getNativeView(id);
    if (
      !view ||
      view.id !== id ||
      view.configuration !== this.configuration ||
      !Array.isArray(view.entities) ||
      !Array.isArray(view.sources)
    ) {
      throw new Error(
        'Skills source view is missing or incompatible; the scan remains incomplete',
      );
    }
    return view;
  }

  private async emitPage(
    context: SkillsBurstContext,
    view: NativeSkillsView,
    offset: number,
  ): Promise<EntityIteratorResult<SkillsNativeCursor>> {
    const end = Math.min(offset + NATIVE_PAGE_SIZE, view.entities.length);
    const done = end === view.entities.length && view.complete;
    const page: PendingNativePage = {
      viewId: view.id,
      start: offset,
      end,
      done,
    };
    await this.store.savePendingNativePage(page);
    context.lastPage = page;
    context.emitted = true;
    return {
      entities: view.entities.slice(offset, end),
      cursor: { viewId: view.id, offset: end },
      done,
    };
  }

  private async confirmLastPage(context: SkillsBurstContext): Promise<void> {
    const page = context.lastPage;
    if (!page) return;
    const view = await this.loadView(page.viewId);
    if (page.end === view.entities.length) {
      for (const entry of view.sources) {
        if (entry.recoveryBlocked) continue;
        const previous = await this.store.getCommittedState(
          entry.source.sourceType,
          entry.source.sourceId,
        );
        // An incomplete instance cannot authorize absences: retain ownership
        // until a complete whole-provider sweep, even when this source is ready.
        const state = view.complete
          ? entry.state
          : this.retainAbsences(previous, entry.state);
        let stateCommitted = false;
        if (view.complete && entry.acknowledgment) {
          try {
            const existingAck = await this.store.getPendingAcknowledgment(
              entry.source.sourceType,
              entry.source.sourceId,
            );
            if (!existingAck) {
              await this.store.commitStateAndSaveAcknowledgment(
                entry.source.sourceType,
                entry.source.sourceId,
                state,
                entry.acknowledgment,
              );
              stateCommitted = true;
            }
          } catch {
            // OCI release is optional demo compatibility. A failed ACK-table
            // operation must not roll back successful native source delivery.
            this.logger.warn(
              `Source ${entry.source.sourceId}: acknowledgment persistence deferred; native imports continue`,
            );
          }
        }
        if (!stateCommitted) {
          await this.store.commitStateAndClearPending(
            entry.source.sourceType,
            entry.source.sourceId,
            state,
          );
        }
      }
    }
    await this.store.clearPendingNativePage();
    await this.store.pruneNativeViews(view.id);
    context.lastPage = undefined;
  }

  private retainAbsences(
    previous: CommittedSourceState,
    next: CommittedSourceState,
  ): CommittedSourceState {
    const retained = new Map(
      previous.entities.map(owned => [stringifyEntityRef(owned.entity), owned]),
    );
    for (const owned of next.entities)
      retained.set(stringifyEntityRef(owned.entity), owned);
    return { ...next, entities: [...retained.values()] };
  }

  private canonicalizeState(
    state: CommittedSourceState,
    sourceRef: string,
  ): CommittedSourceState {
    return {
      ...state,
      entities: state.entities.map(owned => {
        const entity: Entity = {
          ...owned.entity,
          metadata: {
            ...owned.entity.metadata,
            annotations: { ...owned.entity.metadata.annotations },
          },
        };
        const annotations = entity.metadata.annotations!;
        // Pre-adoption state did not retain a raw version. Do not reinterpret its
        // old digest display fallback as a declared source version during replay.
        if (!annotations['rhdh.io/ai-asset-version-scheme']) {
          delete annotations[AI_ASSET_VERSION_ORIGINAL_ANNOTATION];
          Object.assign(annotations, buildVersionAnnotations(undefined));
        }
        annotations[AI_ASSET_CATEGORY_ANNOTATION] = 'skill';
        annotations[AI_ASSET_SOURCE_ANNOTATION] = sourceRef;
        validateAIAssetMetadata(entity, {
          warn: message => this.logger.warn(message),
        });
        return { ...owned, entity };
      }),
    };
  }

  private async createView(): Promise<NativeSkillsView> {
    const states = await this.store.getAllCommittedStates();
    const pending = await this.store.getAllPendingDeltas();
    const view: NativeSkillsView = {
      id: randomUUID(),
      configuration: this.configuration,
      complete: true,
      sources: [],
      entities: [],
    };
    for (const source of this.config.sources) {
      const location = buildSkillsSourceLocation(this.config, source);
      const sourceRef = stringifyEntityRef(location);
      const previous = this.canonicalizeState(
        await this.store.getCommittedState(source.sourceType, source.sourceId),
        sourceRef,
      );
      let state = previous;
      let acknowledgment: PendingAcknowledgment | undefined;
      let recoveryBlocked = false;
      const recovery = pending.find(
        delta =>
          delta.sourceType === source.sourceType &&
          delta.sourceId === source.sourceId,
      );
      if (recovery) {
        view.complete = false;
        try {
          this.assertRecoverableLegacyDelta(recovery, previous);
          // Recover known original roots through native marking before newer
          // polling; a later qualified sweep owns their actual removals.
          state = this.retainAbsences(
            previous,
            this.canonicalizeState(recovery.nextState, sourceRef),
          );
        } catch {
          recoveryBlocked = true;
          this.logger.warn(
            `Source ${source.sourceId}: legacy pending ownership is unresolved; retaining pending work and deferring this source`,
          );
        }
      } else {
        try {
          const baseUrl = await withRequestTimeout(() =>
            this.discovery.getBaseUrl(source.connectorPluginId),
          );
          const { token } = await withRequestTimeout(async () =>
            this.auth.getPluginRequestToken({
              onBehalfOf: await this.auth.getOwnServiceCredentials(),
              targetPluginId: source.connectorPluginId,
            }),
          );
          const result = await withRequestTimeout(signal =>
            consumeSnapshot(
              baseUrl,
              token,
              source,
              this.config.namespace,
              this.config.defaultOwner,
              this.config.defaultLifecycle,
              this.logger,
              signal,
              sourceRef,
            ),
          );
          if (!result.ok)
            throw new Error('Connector snapshot could not be validated');
          const externalOwnership: ExternalOwnership[] = [
            ...states,
            ...view.sources.map(entry => entry.state),
          ]
            .filter(
              other =>
                other.sourceType !== source.sourceType ||
                other.sourceId !== source.sourceId,
            )
            .flatMap(other =>
              other.entities.map(owned => ({
                entityRef: stringifyEntityRef(owned.entity),
                catalogName: owned.catalogName,
                tuple: owned.tuple,
              })),
            );
          const plan = calculateReconciliationPlan({
            previousState: previous,
            snapshotStatus: result.status,
            snapshotObservedAt: result.observedAt,
            mappedEntities: result.entities,
            externalOwnership,
            reemitUnchanged: true,
          });
          state = plan.nextState;
          for (const collision of plan.collisions)
            this.logger.warn(
              `Source ${source.sourceId}: catalog identity collision on ${collision.catalogName}; record skipped`,
            );
          const ready =
            result.status === 'ready' &&
            !(plan.noOp && plan.reason === 'stale-observation');
          if (!ready) view.complete = false;
          if (ready && source.sourceType === 'oci' && result.revision)
            acknowledgment = this.buildAcknowledgment(
              source,
              result.revision,
              state,
              plan.removals,
            );
        } catch {
          view.complete = false;
          this.logger.warn(
            `Source ${source.sourceId}: observation incomplete; preserving owned entities until the next Backstage invocation`,
          );
        }
      }
      view.sources.push({
        source,
        state,
        ...(recoveryBlocked ? { recoveryBlocked: true } : {}),
        ...(acknowledgment ? { acknowledgment } : {}),
      });
      const locationKey = this.buildLocationKey(source);
      view.entities.push(
        ...state.entities.map(owned => ({ entity: owned.entity, locationKey })),
        { entity: location, locationKey },
      );
    }
    await this.store.saveNativeView(view);
    this.logger.info(
      `Built native skills source view: ${view.entities.length} entities, complete=${view.complete}`,
    );
    return view;
  }

  private assertRecoverableLegacyDelta(
    delta: PendingDelta,
    previous: CommittedSourceState,
  ): void {
    const next = delta.nextState;
    if (
      next.sourceType !== delta.sourceType ||
      next.sourceId !== delta.sourceId
    ) {
      throw new Error(
        'Legacy pending next state has incompatible source ownership',
      );
    }
    const sameOwnedIdentity = (
      a: CommittedSourceState['entities'][number],
      b: CommittedSourceState['entities'][number],
    ) =>
      a.catalogName === b.catalogName &&
      a.digest === b.digest &&
      stringifyEntityRef(a.entity) === stringifyEntityRef(b.entity) &&
      a.tuple.type === b.tuple.type &&
      a.tuple.id === b.tuple.id &&
      a.tuple.key === b.tuple.key;
    for (const upsert of delta.upserts) {
      if (!next.entities.some(owned => sameOwnedIdentity(owned, upsert))) {
        throw new Error(
          'Legacy pending upsert is absent from its intended state',
        );
      }
    }
    for (const removal of delta.removals) {
      const originals = previous.entities.filter(
        owned =>
          owned.catalogName === removal.catalogName &&
          owned.tuple.type === removal.tuple.type &&
          owned.tuple.id === removal.tuple.id &&
          owned.tuple.key === removal.tuple.key &&
          (!removal.entityRef ||
            stringifyEntityRef(owned.entity) === removal.entityRef),
      );
      if (
        originals.length !== 1 ||
        next.entities.some(
          owned =>
            stringifyEntityRef(owned.entity) ===
            stringifyEntityRef(originals[0].entity),
        )
      ) {
        throw new Error(
          'Original legacy pending removal identity cannot be recovered unambiguously',
        );
      }
    }
  }

  private buildLocationKey(source: SourceConsumerConfig): string {
    return `skills-catalog-provider:${this.config.id}:${source.sourceType}:${source.sourceId}`;
  }

  private buildAcknowledgment(
    source: SourceConsumerConfig,
    revision: string,
    nextState: CommittedSourceState,
    removals: PlannedRemoval[],
  ): PendingAcknowledgment {
    // Unique digests from committed last-known-good entities
    const retainedDigests = [...new Set(nextState.entities.map(e => e.digest))];

    // Expected entity refs → TechDocs URLs for visibility verification
    const expectedEntityUrls: Record<string, string> = {};
    for (const owned of nextState.entities) {
      const ref = stringifyEntityRef(owned.entity);
      const techdocsRef =
        owned.entity.metadata?.annotations?.['backstage.io/techdocs-ref'];
      if (!techdocsRef)
        throw new Error(`Missing committed TechDocs reference: ${ref}`);
      expectedEntityUrls[ref] = techdocsRef;
    }

    // Entity refs expected to be absent (removed)
    const expectedRemovals = removals.map(removal => {
      if (!removal.entityRef)
        throw new Error('Missing persisted removal reference');
      return removal.entityRef;
    });

    return {
      sourceType: source.sourceType,
      sourceId: source.sourceId,
      connectorPluginId: source.connectorPluginId,
      revision,
      retainedDigests,
      expectedEntityUrls,
      expectedRemovals,
    };
  }

  private async tryDeliverAcknowledgment(
    ack: PendingAcknowledgment,
    signal?: AbortSignal,
  ): Promise<boolean> {
    try {
      const visible = await withRequestTimeout(
        () => this.verifyCatalogVisibility(ack),
        signal,
      );
      if (!visible) {
        this.logger.info(
          `Source ${ack.sourceId}: catalog processing not yet visible, deferring acknowledgment revision=${ack.revision}`,
        );
        return false;
      }
      await withRequestTimeout(
        requestSignal => this.sendReconcileRequest(ack, requestSignal),
        signal,
      );

      // Clear the pending acknowledgment on success
      await this.store.clearPendingAcknowledgment(ack.sourceType, ack.sourceId);

      this.logger.info(
        `Source ${ack.sourceId}: acknowledgment delivered ` +
          `revision=${ack.revision}`,
      );
      return true;
    } catch (error) {
      if (error instanceof SupersededRevisionError) {
        // 409: discard superseded acknowledgment and permit new poll
        this.logger.warn(
          `Source ${ack.sourceId}: acknowledgment revision=${ack.revision} ` +
            `superseded (409), discarding`,
        );
        // If clearing fails, rethrow so retryPendingAcknowledgments
        // blocks this source's polling until the next run.
        await this.store.clearPendingAcknowledgment(
          ack.sourceType,
          ack.sourceId,
        );
        return true;
      }
      // Transport/auth/server errors: retain for retry.
      // Re-throw so retryPendingAcknowledgments can catch the error
      // and block this source's polling until the next scheduled run.
      throw error;
    }
  }

  /**
   * Verifies that the catalog has processed entities with the expected
   * TechDocs URLs and that removed entities are absent.
   *
   * @returns `true` if all visibility checks pass.
   */
  private async verifyCatalogVisibility(
    ack: PendingAcknowledgment,
  ): Promise<boolean> {
    const { token } = await this.auth.getPluginRequestToken({
      onBehalfOf: await this.auth.getOwnServiceCredentials(),
      targetPluginId: 'catalog',
    });

    // Check expected entity URLs
    const entityRefs = Object.keys(ack.expectedEntityUrls);
    if (entityRefs.length > 0) {
      try {
        const response = await this.catalogApi.getEntitiesByRefs(
          { entityRefs },
          { token },
        );

        for (let i = 0; i < entityRefs.length; i++) {
          const entity = response.items[i];
          if (
            response.items.length !== entityRefs.length ||
            !entity ||
            stringifyEntityRef(entity) !== entityRefs[i]
          ) {
            this.logger.debug(
              `Visibility check: ${entityRefs[i]} not yet in catalog`,
            );
            return false;
          }
          const actualUrl =
            entity.metadata?.annotations?.['backstage.io/techdocs-ref'];
          const expectedUrl = ack.expectedEntityUrls[entityRefs[i]];
          if (actualUrl !== expectedUrl) {
            this.logger.debug(
              `Visibility check: ${entityRefs[i]} has stale techdocs-ref ` +
                `(expected=${expectedUrl}, actual=${actualUrl})`,
            );
            return false;
          }
        }
      } catch (error) {
        this.logger.warn(`Visibility check: catalog query failed: ${error}`);
        return false;
      }
    }

    // Check expected removals
    if (ack.expectedRemovals.length > 0) {
      try {
        const response = await this.catalogApi.getEntitiesByRefs(
          { entityRefs: ack.expectedRemovals },
          { token },
        );

        for (let i = 0; i < ack.expectedRemovals.length; i++) {
          if (
            response.items.length !== ack.expectedRemovals.length ||
            response.items[i]
          ) {
            this.logger.debug(
              `Visibility check: ${ack.expectedRemovals[i]} not yet removed`,
            );
            return false;
          }
        }
      } catch (error) {
        this.logger.warn(
          `Visibility check: catalog removal query failed: ${error}`,
        );
        return false;
      }
    }

    return true;
  }

  /**
   * Sends the reconcile request to the connector's
   * `POST /skilldocs/:sourceId/reconcile` endpoint.
   *
   * @throws SupersededRevisionError on 409 (superseded revision)
   * @throws Error on other failures
   */
  private async sendReconcileRequest(
    ack: PendingAcknowledgment,
    signal: AbortSignal,
  ): Promise<void> {
    const connectorBaseUrl = await this.discovery.getBaseUrl(
      ack.connectorPluginId,
    );
    const url = `${connectorBaseUrl.replace(
      /\/+$/,
      '',
    )}/skilldocs/${encodeURIComponent(ack.sourceId)}/reconcile`;

    const { token } = await this.auth.getPluginRequestToken({
      onBehalfOf: await this.auth.getOwnServiceCredentials(),
      targetPluginId: ack.connectorPluginId,
    });

    const response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        revision: ack.revision,
        retainedDigests: ack.retainedDigests,
      }),
    });

    await response.body?.cancel();
    if (response.status === 204) {
      return; // Success
    }

    if (response.status === 409) {
      throw new SupersededRevisionError(ack.revision);
    }

    throw new Error(`Reconcile request failed with ${response.status}`);
  }
}
