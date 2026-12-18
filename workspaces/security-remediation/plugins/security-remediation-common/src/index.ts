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
 * Shared types, constants and the browser client for the Security remediation plugin.
 *
 * @packageDocumentation
 */

export {
  securityRemediationSbomReadPermission,
  securityRemediationSbomUploadPermission,
} from './permissions';
export {
  compareUpstreamVersions,
  rankRemediationBuilds,
  remediationRelease,
  remediationUpstream,
  selectRemediationBuild,
} from './remediationOrder';
export {
  DEFAULT_RENOVATE_PRESET,
  DEFAULT_RENOVATE_REGISTRY_URL,
  SECURITY_REMEDIATION_COMPONENT_PURL_ANNOTATION,
  SECURITY_REMEDIATION_ECOSYSTEM_ANNOTATION,
  SECURITY_REMEDIATION_PLUGIN_ID,
  SECURITY_REMEDIATION_SBOM_DOCUMENT_ID_ANNOTATION,
  SECURITY_REMEDIATION_SBOM_STORAGE_PREFIX,
} from './constants';
export {
  SecurityRemediationClient,
  SecurityRemediationClientError,
} from './client';
export type { SecurityRemediationClientOptions } from './client';
export {
  highestSeverity,
  normalizeSeverity,
  SEVERITY_COLOR,
  SEVERITY_LABEL,
  SEVERITY_ORDER,
  severityColor,
  severityHex,
} from './severity';
export type {
  SecurityRemediationBinding,
  SecurityRemediationBindingConfidence,
  SecurityRemediationBindingSource,
  SecurityRemediationCoverage,
  SecurityRemediationCoverageRow,
  SecurityRemediationCoverageState,
  SecurityRemediationCoverageTotals,
  SecurityRemediationEcosystem,
  SecurityRemediationErrorBody,
  SecurityRemediationFinding,
  SecurityRemediationFix,
  SecurityRemediationOrphanSbom,
  SecurityRemediationPackage,
  SecurityRemediationRisk,
  SecurityRemediationSourceStatus,
  SecurityRemediationSourceSummary,
  SecurityRemediationSeverity,
  SecurityRemediationSignals,
  SecurityRemediationSummary,
  PackageVerdict,
  SbomListItem,
  UploadSbomResponse,
} from './types';
