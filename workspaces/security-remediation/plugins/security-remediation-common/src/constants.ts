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
 * Plugin id shared by the frontend and backend halves.
 * @public
 */
export const SECURITY_REMEDIATION_PLUGIN_ID = 'security-remediation';

/**
 * Catalog annotation holding the stable TPA document id for a component.
 * @public
 */
export const SECURITY_REMEDIATION_SBOM_DOCUMENT_ID_ANNOTATION =
  'security-remediation.io/sbom-document-id';

/**
 * Catalog annotation declaring the component's package ecosystem.
 * @public
 */
export const SECURITY_REMEDIATION_ECOSYSTEM_ANNOTATION =
  'security-remediation.io/ecosystem';

/**
 * Catalog annotation holding the component's own package purl.
 * @public
 */
export const SECURITY_REMEDIATION_COMPONENT_PURL_ANNOTATION =
  'security-remediation.io/component-purl';

/**
 * Local storage key prefix used when the SBOM is picked in the UI.
 * @public
 */
export const SECURITY_REMEDIATION_SBOM_STORAGE_PREFIX =
  'security-remediation.sbom.';

/**
 * Renovate preset that reads `pom.xml`, resolves versions from the Lightwell
 * Maven registry and only proposes builds carrying the `.rhlw-NNNNN` suffix.
 * @public
 */
export const DEFAULT_RENOVATE_PRESET =
  'github>lightwell-experience/renovate-config:java-manager#1.0.0';

/**
 * Public Lightwell Maven registry holding remediated builds.
 * @public
 */
export const DEFAULT_RENOVATE_REGISTRY_URL =
  'https://packages.redhat.com/lightwell/java/remediated';
