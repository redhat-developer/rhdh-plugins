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

/** Removes qualifiers, subpath and version from a purl. */
export function basePurl(purl: string): string {
  return purl.split('?')[0].split('#')[0].split('@')[0];
}

/** Extracts the version segment from a purl. */
export function versionFromPurl(purl: string): string | undefined {
  const withoutQualifiers = purl.split('?')[0].split('#')[0];
  const at = withoutQualifiers.lastIndexOf('@');
  if (at <= 0) {
    return undefined;
  }
  return decodeURIComponent(withoutQualifiers.slice(at + 1));
}

/** Extracts the package ecosystem (purl type) from a purl. */
export function ecosystemFromPurl(purl: string): string | undefined {
  const match = /^pkg:([^/]+)\//.exec(purl);
  return match?.[1];
}
