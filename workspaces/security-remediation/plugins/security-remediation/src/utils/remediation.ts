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

import type { SecurityRemediationPackage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/** The build shown first for one package. */
export function primaryRemediation(
  pkg: SecurityRemediationPackage,
): string | undefined {
  const builds = pkg.remediation?.builds ?? [];
  if (pkg.recommendedVersion && builds.includes(pkg.recommendedVersion)) {
    return pkg.recommendedVersion;
  }
  return builds[0] ?? pkg.recommendedVersion;
}

/** A copyable Maven dependency block for the primary remediated build. */
export function mavenDependencySnippet(
  pkg: SecurityRemediationPackage,
): string | undefined {
  const match = /^pkg:maven\/([^/]+)\/([^@?]+)/.exec(pkg.purl);
  if (!match) {
    return undefined;
  }

  const version = primaryRemediation(pkg);
  if (!version) {
    return undefined;
  }

  return [
    '<dependency>',
    `  <groupId>${decodeURIComponent(match[1])}</groupId>`,
    `  <artifactId>${decodeURIComponent(match[2])}</artifactId>`,
    `  <version>${version}</version>`,
    '</dependency>',
  ].join('\n');
}
