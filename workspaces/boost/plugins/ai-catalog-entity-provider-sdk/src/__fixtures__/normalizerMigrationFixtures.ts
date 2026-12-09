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

import type { VersionSourceOptions } from '../versionScheme';

/**
 * Frozen reference copy of the SDK 2.x `normalizeAIAssetVersion` output rules
 * (without its warning side effect). Test-only: it proves the "before" column
 * of the migration fixtures and is never used by SDK runtime code.
 */
export function legacyV2NormalizeAIAssetVersion(sourceVersion: string): string {
  const version = sourceVersion.trim();
  if (
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([\w][\w.]*)?)?$/.test(
      version,
    )
  ) {
    return version;
  }
  if (/^\d{8}$/.test(version)) {
    return `0.0.0-${version}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(version)) {
    return `0.0.0-${version.replace(/-/g, '')}`;
  }
  if (/^[0-9a-f]{7,12}$/.test(version)) {
    return `0.0.0-${version}`;
  }
  return '0.0.0-unknown';
}

export const FULL_COMMIT = 'a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2';
export const DIGEST_HEX =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
export const DIGEST = `sha256:${DIGEST_HEX}`;

/** One v2-versus-target normalizer migration fixture. */
export type NormalizerMigrationFixture = {
  label: string;
  /** Actual source token; `undefined` when the source has none. */
  input: string | undefined;
  /** Source context passed to the SDK 3.x normalizer only. */
  sourceOptions?: VersionSourceOptions;
  /** SDK 2.x output, or `null` when 2.x could not be called (string required). */
  v2: string | null;
  /** SDK 3.x (target table) output. */
  target: string;
};

/**
 * Before/after fixtures for the SDK 3.0 normalizer migration. They cover the
 * version example matrix, the classification boundary examples and further
 * SemVer-grammar cases where the 2.x regex differed from SemVer 2.0.0. The
 * 2.x normalizer accepted no source context, so its column is the output for
 * the token alone.
 */
export const NORMALIZER_MIGRATION_FIXTURES: readonly NormalizerMigrationFixture[] =
  [
    { label: 'SemVer', input: '1.2.3', v2: '1.2.3', target: '1.2.3' },
    {
      label: 'SemVer prerelease',
      input: '2.1.0-rc.1',
      v2: '2.1.0-rc.1',
      target: '2.1.0-rc.1',
    },
    {
      label: 'SemVer build metadata',
      input: '1.2.3+build.1',
      v2: '0.0.0-unknown',
      target: '1.2.3+build.1',
    },
    {
      label: 'SemVer prerelease and build metadata',
      input: '2.0.0-beta.1+build.2',
      v2: '0.0.0-unknown',
      target: '2.0.0-beta.1+build.2',
    },
    {
      label: 'SemVer hyphenated prerelease',
      input: '1.2.3-alpha-1',
      v2: '0.0.0-unknown',
      target: '1.2.3-alpha-1',
    },
    {
      label: 'Invalid SemVer: empty prerelease',
      input: '1.2.3-',
      v2: '1.2.3-',
      target: '0.0.0-unknown',
    },
    {
      label: 'Invalid SemVer: leading-zero numeric prerelease',
      input: '1.0.0-rc.01',
      v2: '1.0.0-rc.01',
      target: '0.0.0-unknown',
    },
    {
      label: 'Invalid SemVer: underscore prerelease',
      input: '1.2.3-beta_1',
      v2: '1.2.3-beta_1',
      target: '0.0.0-unknown',
    },
    {
      label: 'Decorated SemVer',
      input: 'v1.2.3',
      v2: '0.0.0-unknown',
      target: '1.2.3',
    },
    {
      label: 'Decorated SemVer with surrounding whitespace',
      input: ' v1.2.3 ',
      v2: '0.0.0-unknown',
      target: '1.2.3',
    },
    {
      label: 'Repeated leading v',
      input: 'vv1.2.3',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Two-part dotted',
      input: '2.1',
      v2: '0.0.0-unknown',
      target: '2.1.0',
    },
    {
      label: 'Two-part dotted zeroes',
      input: '0.0',
      v2: '0.0.0-unknown',
      target: '0.0.0',
    },
    {
      label: 'Two-part dotted with leading zero',
      input: '02.1',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Four-part dotted',
      input: '10.3.4.2',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Full commit',
      input: FULL_COMMIT,
      v2: '0.0.0-unknown',
      target: `0.0.0-${FULL_COMMIT}`,
    },
    {
      label: 'OCI artifact digest',
      input: DIGEST,
      v2: '0.0.0-unknown',
      target: '0.0.0-digest.0123456789ab',
    },
    {
      label: 'Malformed SHA-256 digest',
      input: 'sha256:a',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Unsupported digest algorithm',
      input: 'examplehash:abcd',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Compact date without context',
      input: '20260708',
      v2: '0.0.0-20260708',
      target: '0.0.0-unknown',
    },
    {
      label: 'Compact date with YYYYMMDD',
      input: '20260708',
      sourceOptions: { dateFormat: 'YYYYMMDD' },
      v2: '0.0.0-20260708',
      target: '0.0.0-20260708',
    },
    {
      label: 'Dashed date without context',
      input: '2026-07-08',
      v2: '0.0.0-20260708',
      target: '0.0.0-unknown',
    },
    {
      label: 'Dashed date with YYYY-MM-DD',
      input: '2026-07-08',
      sourceOptions: { dateFormat: 'YYYY-MM-DD' },
      v2: '0.0.0-20260708',
      target: '0.0.0-20260708',
    },
    {
      label: 'Day-first dashed date with YYYY-DD-MM',
      input: '2026-13-01',
      sourceOptions: { dateFormat: 'YYYY-DD-MM' },
      v2: '0.0.0-20261301',
      target: '0.0.0-20260113',
    },
    {
      label: 'Invalid month with YYYY-MM-DD',
      input: '2026-13-01',
      sourceOptions: { dateFormat: 'YYYY-MM-DD' },
      v2: '0.0.0-20261301',
      target: '0.0.0-unknown',
    },
    {
      label: 'Invalid calendar date with YYYYMMDD',
      input: '20260230',
      sourceOptions: { dateFormat: 'YYYYMMDD' },
      v2: '0.0.0-20260230',
      target: '0.0.0-unknown',
    },
    {
      label: 'Unsupported day/month ordering',
      input: '01/02/2026',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Opaque identifier',
      input: 'custom-v2',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Mutable tag latest',
      input: 'latest',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Mutable tag stable',
      input: 'stable',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Ambiguous short hex',
      input: 'deadbeef',
      v2: '0.0.0-deadbeef',
      target: '0.0.0-unknown',
    },
    {
      label: 'Seven-character hex',
      input: 'a1b2c3d',
      v2: '0.0.0-a1b2c3d',
      target: '0.0.0-unknown',
    },
    {
      label: 'Twelve-character hex',
      input: 'a1b2c3d4e5f6',
      v2: '0.0.0-a1b2c3d4e5f6',
      target: '0.0.0-unknown',
    },
    {
      label: 'Caller-supplied unknown sentinel',
      input: '0.0.0-unknown',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Empty supplied string',
      input: '',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Whitespace-only string',
      input: '   ',
      v2: '0.0.0-unknown',
      target: '0.0.0-unknown',
    },
    {
      label: 'Absent source value',
      input: undefined,
      v2: null,
      target: '0.0.0-unknown',
    },
  ];
