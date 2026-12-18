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
 * Severity buckets used by the findings table and signal cards.
 * @public
 */
export type SecurityRemediationSeverity =
  | 'critical'
  | 'high'
  | 'medium'
  | 'low'
  | 'none'
  | 'unknown';

/**
 * Per-package remediation verdict shown in the inventory table.
 * @public
 */
export type PackageVerdict =
  | 'clean'
  | 'affected'
  | 'remediated-available'
  | 'no-remediated-build'
  | 'unknown';

/**
 * A summary row for the SBOM picker.
 * @public
 */
export interface SbomListItem {
  id: string;
  documentId?: string;
  name?: string;
  ingestedAt?: string;
  packageCount?: number;
}

/**
 * Package ecosystem derived from a purl type (`maven`, `npm`, `pypi`, ...).
 *
 * The value is open on purpose: any ecosystem an SBOM can describe is valid.
 * `unknown` means the catalog entry carries no ecosystem signal at all.
 * @public
 */
export type SecurityRemediationEcosystem = string;

/**
 * A single CVE row inside the findings table.
 * @public
 */
export interface SecurityRemediationFinding {
  advisoryId: string;
  cve: string;
  title?: string;
  severity: SecurityRemediationSeverity;
  status: string;
  fixedVersions: string[];
  affectedPurls: string[];
  advisoryUrl?: string;
}

/**
 * Remediation facts contributed by the provider that can fix a package.
 *
 * Nothing here is specific to one vendor: a provider may report a published
 * build, a patched release, a pull request or nothing at all.
 * @public
 */
export interface SecurityRemediationFix {
  /** Integration id that supplied these facts, e.g. `lightwell`. */
  provider?: string;
  securityLevel?: string;
  repository?: string;
  /** Every remediated build the provider publishes for this package. */
  builds?: string[];
}

/**
 * A single package row in the inventory table.
 * @public
 */
export interface SecurityRemediationPackage {
  purl: string;
  name: string;
  version?: string;
  ecosystem?: string;
  licenses: string[];
  verdict: PackageVerdict;
  recommendedVersion?: string;
  recommendedPurl?: string;
  /** Versions named by affected advisories; availability is not verified. */
  advisoryFixedVersions?: string[];
  remediation?: SecurityRemediationFix;
}

/**
 * Signals rendered as cards above the tables.
 * @public
 */
export interface SecurityRemediationSignals {
  packages: number;
  findings: Record<SecurityRemediationSeverity, number>;
  remediation: {
    actionable: number;
    unavailable: number;
    coveragePct: number;
  };
  freshness: {
    ageHours: number | null;
  };
  runtime: {
    state: 'not-configured';
  };
}

/**
 * Aggregated payload returned by `GET /api/security-remediation/summary`.
 * @public
 */
export interface SecurityRemediationSummary {
  /** Integration id that produced this summary, e.g. `lightwell`. */
  provider?: string;
  entityRef: string;
  sbom: {
    id: string;
    documentId?: string;
    name?: string;
    ingestedAt?: string;
    packageCount: number;
  };
  signals: SecurityRemediationSignals;
  findings: SecurityRemediationFinding[];
  packages: SecurityRemediationPackage[];
  /** Remediation enrichment status for this SBOM. */
  remediation: {
    provider?: string;
    enabled: boolean;
    error?: 'auth-expired' | 'unavailable';
  };
  /** Inputs for the generated `renovate.json` remediation path. */
  renovate?: {
    preset: string;
    registryUrl: string;
  };
  /** Deep link into the SBOM source UI, when the provider exposes one. */
  sourceUrl?: string;
}

/**
 * Response from `POST /api/security-remediation/sbom`.
 * @public
 */
export interface UploadSbomResponse {
  id: string;
  documentId?: string;
}

/**
 * Structured error returned by the Security remediation backend.
 * @public
 */
export interface SecurityRemediationErrorBody {
  error: {
    code: string;
    message: string;
  };
}

/**
 * How a component's SBOM was resolved.
 * @public
 */
export type SecurityRemediationBindingSource =
  | 'annotation'
  | 'label'
  | 'purl'
  | 'root-name'
  | 'sbom-name';

/**
 * How much the resolved SBOM can be trusted to describe the component.
 * @public
 */
export type SecurityRemediationBindingConfidence = 'high' | 'low';

/**
 * Severity counts for one SBOM or for an aggregate.
 * @public
 */
export interface SecurityRemediationRisk {
  critical: number;
  high: number;
  medium: number;
  low: number;
  none: number;
  unknown: number;
}

/**
 * Coverage state for one catalog component.
 * @public
 */
export type SecurityRemediationCoverageState =
  | 'connected'
  | 'ambiguous'
  | 'broken-binding'
  | 'unbound'
  | 'not-connected'
  | 'unknown-ecosystem';

/**
 * Status of one configured integration in a coverage report.
 * @public
 */
export interface SecurityRemediationSourceStatus {
  /** Integration id from configuration, e.g. `lightwell`. */
  id: string;
  /** Source type, e.g. `tpa`. */
  type: string;
  status: 'available' | 'unavailable';
  error?: string;
}

/**
 * One row of the Security remediation coverage report.
 * @public
 */
export interface SecurityRemediationCoverageRow {
  entityRef: string;
  name: string;
  title?: string;
  type?: string;
  ecosystem: SecurityRemediationEcosystem;
  state: SecurityRemediationCoverageState;
  /** Integration id that supplied this binding, e.g. `lightwell`. */
  provider?: string;
  binding?: SecurityRemediationBindingSource;
  confidence?: SecurityRemediationBindingConfidence;
  sbomId?: string;
  sbomName?: string;
  sbomDocumentId?: string;
  sbomIngestedAt?: string;
  /** Ingest records that matched this component, newest first. */
  sbomCount?: number;
  /** Number of packages in the resolved SBOM. */
  sbomPackageCount?: number;
  /** Severity counts of the resolved SBOM. */
  risk?: SecurityRemediationRisk;
  reason?: string;
}

/**
 * Binding row enriched with the component's Dev Spaces entry point.
 * @public
 */
export interface SecurityRemediationBinding
  extends SecurityRemediationCoverageRow {
  /** Git repository the component is developed in. */
  repositoryUrl?: string;
  /** OpenShift Dev Spaces factory URL for that repository. */
  devspacesUrl?: string;
  /**
   * The SBOM inventory was capped, so the matching SBOM may be out of view.
   * The coverage report reports the same condition in `inventory.truncated`.
   */
  inventoryTruncated?: boolean;
}

/**
 * An SBOM that no catalog component claims.
 * @public
 */
export interface SecurityRemediationOrphanSbom {
  id: string;
  name?: string;
  documentId?: string;
  ingestedAt?: string;
  packageCount?: number;
  /** Number of ingests collapsed into this document. */
  builds?: number;
  /** Severity counts of the SBOM. */
  risk?: SecurityRemediationRisk;
  /** Integration id that supplied this SBOM. */
  provider?: string;
}

/**
 * Coverage totals rendered as cards above the table.
 * @public
 */
export interface SecurityRemediationCoverageTotals {
  components: number;
  /** Components per package ecosystem; `unknown` is omitted. */
  byEcosystem: Record<string, number>;
  /** Components with any SBOM match (connected, unbound or ambiguous). */
  matched: number;
  connected: number;
  ambiguous: number;
  unbound: number;
  notConnected: number;
  brokenBinding: number;
  unknownEcosystem: number;
  orphanSboms: number;
  /** Ingest entries in the inventory. */
  sboms: number;
  /** Distinct SBOM documents in the inventory. */
  documents: number;
  /** SBOMs that carry a component label usable for a high-confidence binding. */
  labeledSboms: number;
  /** Severity totals over matched components. */
  risk: SecurityRemediationRisk;
  /** Severity totals over unclaimed SBOMs. */
  orphanRisk: SecurityRemediationRisk;
}

/**
 * Freshness of the security source itself.
 * @public
 */
export interface SecurityRemediationSourceSummary {
  /** Newest SBOM ingest in the inventory. */
  lastSbom?: {
    id: string;
    name?: string;
    ingestedAt?: string;
    /** Deep link into the source UI. */
    url?: string;
  };
  /** Advisory inventory, when the source exposes it. */
  advisories?: {
    /** Every advisory in the source. */
    total: number;
    /** Advisories published in the last 7 days. */
    recent: number;
    /** Newest advisory ingest. */
    lastIngested?: {
      identifier: string;
      title?: string;
      ingestedAt?: string;
      /** Deep link into the source UI. */
      url?: string;
    };
    /** Newest advisories by publish date. */
    latestPublished?: Array<{
      identifier: string;
      title?: string;
      publishedAt?: string;
      /** Deep link into the source UI. */
      url?: string;
    }>;
  };
}

/**
 * Aggregated catalog-to-SBOM coverage report.
 * @public
 */
export interface SecurityRemediationCoverage {
  generatedAt: string;
  /** Size and completeness of the SBOM inventory used for this report. */
  inventory?: { sbomEntries: number; truncated: boolean };
  /** Every security source consulted for this report. */
  sources: SecurityRemediationSourceStatus[];
  /** Label keys present on the inventory, for binding diagnostics. */
  labelKeys?: string[];
  /** Freshness and size of the source inventory. */
  sourceSummary?: SecurityRemediationSourceSummary;
  totals: SecurityRemediationCoverageTotals;
  rows: SecurityRemediationCoverageRow[];
  orphans: SecurityRemediationOrphanSbom[];
}
