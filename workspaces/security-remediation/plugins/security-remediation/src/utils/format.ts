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

/** Formats an ISO timestamp for display, falling back to an em dash. */
export function formatTimestamp(value?: string): string {
  if (!value) {
    return '—';
  }
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    return value;
  }
  return new Date(parsed).toLocaleString();
}

/** Formats the SBOM age signal. */
export function formatAge(ageHours: number | null): string {
  if (ageHours === null) {
    return 'unknown';
  }
  if (ageHours < 1) {
    return '< 1 h';
  }
  if (ageHours < 48) {
    return `${ageHours} h`;
  }
  return `${Math.round(ageHours / 24)} d`;
}
