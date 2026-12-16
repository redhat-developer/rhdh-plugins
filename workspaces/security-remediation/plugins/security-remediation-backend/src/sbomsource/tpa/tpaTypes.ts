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

/** Root component reported alongside an SBOM. */
export interface TpaSbomComponent {
  id?: string;
  name: string;
  purl?: string | null;
  group?: string | null;
  version?: string | null;
}

/** Subset of the TPA SBOM list item used by the plugin. */
export interface TpaSbom {
  id: string;
  document_id?: string;
  name?: string;
  ingested?: string;
  number_of_packages?: number;
  labels?: Record<string, string>;
  described_by?: TpaSbomComponent[];
  /** Severity counts, present when the list request asks for advisories. */
  advisories?: Record<string, number>;
}

/** Subset of the TPA SBOM package shape. */
export interface TpaPackage {
  /** SBOM node id; advisory statuses reference packages by this id. */
  id?: string;
  name: string;
  version?: string | null;
  group?: string | null;
  purl?: Array<{ purl: string }>;
  licenses?: Array<{ license_name: string }>;
}

/** A single status entry inside a TPA SBOM advisory. */
export interface TpaAdvisoryStatus {
  identifier: string;
  title?: string | null;
  status: string;
  scores?: Array<{ severity?: string | null; value?: number }>;
  fixed_versions?: string[];
  packages?: Array<{ id: string }>;
}

/** Subset of the TPA SBOM advisory shape. */
export interface TpaAdvisory {
  identifier: string;
  title?: string | null;
  published?: string | null;
  status: TpaAdvisoryStatus[];
}

/** Advisory list row used for the source summary. */
export interface TpaAdvisorySummary {
  uuid?: string;
  identifier: string;
  title?: string | null;
  ingested: string;
  published?: string | null;
}

/** A recommendation entry returned by `/api/v3/purl/recommend`. */
export interface TpaRecommendEntry {
  package: string;
  vulnerabilities: Array<{ id: string; status: string }>;
}

/** Recommendation response keyed by the requested purl. */
export interface TpaRecommendResponse {
  recommendations: Record<string, TpaRecommendEntry[]>;
}

/** Response from uploading an SBOM. */
export interface TpaSbomUploadResponse {
  id: string;
  document_id?: string;
}
