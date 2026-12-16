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

import {
  rankRemediationBuilds,
  selectRemediationBuild,
  type SecurityRemediationPackage,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/** The build shown first for one package. */
export function primaryRemediation(
  pkg: SecurityRemediationPackage,
): string | undefined {
  const builds = pkg.remediation?.builds ?? [];
  if (pkg.recommendedVersion && builds.includes(pkg.recommendedVersion)) {
    return pkg.recommendedVersion;
  }
  // Rank here as well, so a payload that lists the newest build first still
  // recommends the in-place swap.
  return selectRemediationBuild(pkg.version, builds) ?? pkg.recommendedVersion;
}

/**
 * Every version a user can move to, primary first.
 *
 * Only confirmed remediated builds are offered. Advisory fixed versions are
 * excluded so the fix action never recommends an unverified artifact.
 */
export function fixTargets(pkg: SecurityRemediationPackage): string[] {
  const builds = pkg.remediation?.builds ?? [];
  if (builds.length > 0) {
    const ranked = rankRemediationBuilds(pkg.version, builds);
    const primary = primaryRemediation(pkg);
    if (!primary || ranked.includes(primary)) {
      return ranked;
    }
    return [primary, ...ranked];
  }

  if (pkg.verdict === 'remediated-available' && pkg.recommendedVersion) {
    return [pkg.recommendedVersion];
  }
  return [];
}
