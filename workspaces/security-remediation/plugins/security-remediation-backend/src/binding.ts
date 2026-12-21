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
import type {
  SecurityRemediationBinding,
  SecurityRemediationSourceStatus,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { buildCoverage } from './coverage';
import type { SbomRecord } from './providers/types';

export interface EntityBindingOptions {
  entity: Entity;
  sboms: SbomRecord[];
  provider: string;
  sources?: SecurityRemediationSourceStatus[];
  /** Whether the SBOM inventory was capped, so a match may be out of view. */
  inventoryTruncated?: boolean;
}

export interface EntityBindingResult {
  binding: SecurityRemediationBinding;
  inventoryTruncated: boolean;
}

/**
 * Resolves the binding for a single entity.
 *
 * The entity tab goes through the same matching code as the coverage report so
 * both surfaces agree on the state, including an incomplete inventory.
 */
export function resolveEntityBinding(
  options: EntityBindingOptions,
): EntityBindingResult {
  const coverage = buildCoverage({
    components: [options.entity],
    sboms: options.sboms,
    provider: options.provider,
    sources: options.sources,
    inventoryTruncated: options.inventoryTruncated,
  });

  return {
    binding: coverage.rows[0],
    inventoryTruncated: coverage.inventory?.truncated ?? false,
  };
}
