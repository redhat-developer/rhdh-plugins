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

import type { SecurityRemediationSourceStatus } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/** Display name for a configured SBOM source. */
export function sourceLabel(source: SecurityRemediationSourceStatus): string {
  if (source.type === 'tpa' || source.id === 'tpa') {
    return 'Trustify/TPA';
  }
  return source.id;
}

/**
 * Converts raw source errors, including legacy backend messages, into a
 * subjectless sentence that reads well after the source label.
 */
export function humanizeSourceError(message?: string): string {
  if (!message) {
    return 'The source could not be queried.';
  }
  const text = message.trim();
  const lower = text.toLowerCase();

  if (lower.includes('econnrefused')) {
    return 'The connection was refused. Check that the service is running and reachable from the backend.';
  }
  if (lower.includes('enotfound') || lower.includes('eai_again')) {
    return 'The host could not be resolved. Check the configured base URL and DNS.';
  }
  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('aborterror')
  ) {
    return 'The request timed out. Check connectivity from the backend.';
  }
  if (
    lower.includes('certificate') ||
    lower.includes('self-signed') ||
    lower.includes('tls')
  ) {
    return 'The TLS certificate could not be verified.';
  }
  if (lower.includes('fetch failed')) {
    return 'The connection could not be established. Check the base URL and that the service is running.';
  }
  if (/\b401\b/.test(lower) || lower.includes('unauthorized')) {
    return 'The configured credentials were rejected (401).';
  }
  if (/\b403\b/.test(lower) || lower.includes('forbidden')) {
    return 'Access to the SBOM inventory was denied (403).';
  }
  if (/\b404\b/.test(lower)) {
    return 'The SBOM API was not found (404). Check that the base URL does not include /api/v3.';
  }
  if (/\b5\d\d\b/.test(lower)) {
    return 'The source returned a server error. Check the source logs.';
  }
  return text.replace(/^TPA request failed:\s*/i, '');
}
