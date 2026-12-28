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
  SbomListItem,
  SecurityRemediationSourceSummary,
  SecurityRemediationSummary,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/**
 * A provider-neutral SBOM summary.
 *
 * The source maps its own wire format onto this shape so the coverage builder
 * never has to know which tool produced the SBOM.
 */
export interface SbomRecord {
  id: string;
  documentId?: string;
  name?: string;
  ingestedAt?: string;
  packageCount?: number;
  /** Free-form labels; the keys `component`/`backstage.io/component` bind an SBOM to an entity. */
  labels?: Record<string, string>;
  /** Root packages described by the SBOM. */
  describedBy?: Array<{
    name: string;
    group?: string;
    version?: string;
    /** Root package URL, when the source exposes one. */
    purl?: string;
  }>;
  /** Severity counts of the SBOM's advisories, when the source provides them. */
  advisories?: Record<string, number>;
}

/** SBOM inventory used to build the coverage report. */
export interface ProviderInventory {
  items: SbomRecord[];
  truncated: boolean;
}

/** Result of uploading an SBOM through the source. */
export interface ProviderUploadResult {
  id: string;
  documentId?: string;
}

/**
 * The one required security data source.
 *
 * Trustify/TPA implements this today. A future source with a different subject
 * (ACS images, GitHub repositories) would implement a generalized version of
 * this contract; the SBOM shape stays the default for the current UI.
 */
export interface SbomSource {
  readonly id: string;
  readonly type: string;
  listSbomInventory(): Promise<ProviderInventory>;
  /** Freshness and size of the source inventory. */
  getSourceSummary(): Promise<SecurityRemediationSourceSummary>;
  listAllSboms(): Promise<SbomRecord[]>;
  listSboms(options: { q?: string; limit: number }): Promise<SbomListItem[]>;
  getSummary(
    entityRef: string,
    sbomId: string,
  ): Promise<SecurityRemediationSummary>;
  uploadSbom(
    document: Record<string, unknown>,
    format: 'cyclonedx' | 'spdx',
  ): Promise<ProviderUploadResult>;
}

/**
 * Optional enrichment that turns findings into actionable fixes.
 *
 * Lightwell publishes remediated builds today; Snyk or GitHub Dependabot
 * could supply upgrade versions or pull-request links through the same hook.
 */
export interface RemediationProvider {
  /** Integration id from configuration, e.g. `lightwell`. */
  readonly id: string;
  /** Integration type, e.g. `lightwell` or `snyk`. */
  readonly type: string;
  /** Returns a summary with this provider's facts applied. */
  enrich(
    summary: SecurityRemediationSummary,
  ): Promise<SecurityRemediationSummary>;
}

/** Error raised by a source or provider, carrying the HTTP status to use. */
export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number | undefined,
    readonly code: string,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}
