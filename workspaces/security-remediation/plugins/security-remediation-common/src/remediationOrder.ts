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

/** Splits a vendor build suffix such as `.rhlw-00001` from its upstream version. */
const VENDOR_SUFFIX = /^(.*?)[.+-]rhlw[-.](\d+)$/i;

/**
 * Upstream version of a remediated build, e.g. `1.2.11` for `1.2.11.rhlw-00001`.
 *
 * @public
 */
export function remediationUpstream(version: string): string {
  return VENDOR_SUFFIX.exec(version)?.[1] ?? version;
}

/**
 * Vendor release number of a remediated build; `-1` when there is none.
 *
 * @public
 */
export function remediationRelease(version: string): number {
  const match = VENDOR_SUFFIX.exec(version);
  return match ? Number(match[2]) : -1;
}

function parts(version: string): number[] | undefined {
  const upstream = remediationUpstream(version);
  const segments = upstream.split(/[.+-]/);
  if (segments.length === 0) {
    return undefined;
  }
  return segments.map(segment => {
    const parsed = Number(segment);
    return Number.isFinite(parsed) ? parsed : 0;
  });
}

/**
 * Compares two upstream versions by their numeric segments.
 *
 * @public
 */
export function compareUpstreamVersions(a: string, b: string): number {
  const left = parts(a) ?? [];
  const right = parts(b) ?? [];
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

/**
 * How far a build is from the installed version. Lower means a smaller change.
 *
 * 1 — same upstream version, an in-place swap
 * 2 — same major.minor, a patch move on the same line
 * 3 — same major, the nearest line that has a fix
 * 4 — a newer major
 * 5 — older than the installed version; only used when nothing newer exists
 *
 * @public
 */
function distanceRank(
  current: number[] | undefined,
  candidate: number[] | undefined,
): number {
  if (!current || !candidate) {
    return 4;
  }
  const [curMajor, curMinor, curPatch = 0] = current;
  const [major, minor, patch = 0] = candidate;

  if (compareSegments(current, candidate) > 0) {
    return 5;
  }
  if (curMajor === major && curMinor === minor && curPatch === patch) {
    return 1;
  }
  if (curMajor === major && curMinor === minor) {
    return 2;
  }
  if (curMajor === major) {
    return 3;
  }
  return 4;
}

function compareSegments(left: number[], right: number[]): number {
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

/**
 * Orders remediated builds from the least disruptive to the most.
 *
 * The installed version is the anchor: an in-place vendor build wins over a
 * patch move on the same line, which wins over a newer line. Within the same
 * upstream version the newest vendor release comes first.
 *
 * @public
 */
export function rankRemediationBuilds(
  currentVersion: string | undefined,
  builds: readonly string[],
): string[] {
  const current = currentVersion ? parts(currentVersion) : undefined;
  return [...new Set(builds)]
    .map(build => ({
      build,
      rank: distanceRank(current, parts(build)),
      upstream: parts(build) ?? [],
      release: remediationRelease(build),
    }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        compareSegments(a.upstream, b.upstream) ||
        b.release - a.release ||
        a.build.localeCompare(b.build),
    )
    .map(entry => entry.build);
}

/**
 * The remediated build to recommend for an installed version.
 *
 * @public
 */
export function selectRemediationBuild(
  currentVersion: string | undefined,
  builds: readonly string[],
): string | undefined {
  return rankRemediationBuilds(currentVersion, builds)[0];
}
