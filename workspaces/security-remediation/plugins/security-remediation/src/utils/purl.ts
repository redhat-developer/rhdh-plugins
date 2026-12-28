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

/** Extracts the display name from a purl, for example `logback-classic`. */
export function packageNameFromPurl(purl: string): string | undefined {
  const match = /^pkg:([^/]+)\/(.+)$/.exec(purl);
  if (!match) {
    return undefined;
  }

  const [, ecosystem, rest] = match;
  const segments = rest
    .split('@')[0]
    .split('?')[0]
    .split('#')[0]
    .split('/')
    .filter(Boolean);
  if (segments.length === 0) {
    return undefined;
  }

  const raw =
    ecosystem === 'maven' ? segments[segments.length - 1] : segments.join('/');

  try {
    return raw
      .split('/')
      .map(segment => decodeURIComponent(segment))
      .join('/');
  } catch {
    return raw;
  }
}

/** Lists the distinct package names referenced by a set of purls. */
export function affectedPackageNames(purls: readonly string[]): string {
  const names = purls
    .map(packageNameFromPurl)
    .filter((name): name is string => Boolean(name));
  return [...new Set(names)].join(', ');
}
