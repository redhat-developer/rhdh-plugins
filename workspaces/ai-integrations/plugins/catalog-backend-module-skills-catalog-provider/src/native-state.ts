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

import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import type { CommittedSourceState, SourceConsumerConfig } from './types';
import type { PendingAcknowledgment } from './reconciliation-store';

/**
 * Immutable source observations for one provider config, including its ordered
 * native-page entities. Each source snapshot remains bounded by the connector
 * contract. Native cursors refer to this view; they are persisted by Backstage.
 *
 * @public
 */
export interface NativeSkillsView {
  /** Opaque identity of this immutable observation, not a source change token. */
  id: string;
  /** Nonsecret provider configuration fingerprint; excludes native pacing. */
  configuration: string;
  /** Whether every configured source provided a trustworthy complete observation. */
  complete: boolean;
  /** Intended per-source ownership and compatible OCI release context. */
  sources: Array<{
    source: SourceConsumerConfig;
    state: CommittedSourceState;
    /** Incompatible legacy work is retained until its original ownership can be recovered. */
    recoveryBlocked?: boolean;
    acknowledgment?: PendingAcknowledgment;
  }>;
  /** Stable ordered assets and passive Locations used to reconstruct each page. */
  entities: DeferredEntity[];
}

/**
 * Exact source-view delivery range awaiting confirmation for one provider config.
 * Persist before emitting the page and replay after interrupted delivery. This
 * is source recovery state, not the native engine's cursor or mark checkpoint;
 * its presence does not prove that Catalog applied the page.
 *
 * @public
 */
export interface PendingNativePage {
  /** Identity of the immutable source view containing this range. */
  viewId: string;
  /** Inclusive starting index within the view's ordered entities. */
  start: number;
  /** Exclusive ending index within the view's ordered entities. */
  end: number;
  /** Whether the prepared page ends a trustworthy complete view, not delivery proof. */
  done: boolean;
}
