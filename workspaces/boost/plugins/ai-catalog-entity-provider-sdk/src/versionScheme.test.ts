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
  buildVersionAnnotations,
  classifyVersionScheme,
  compareVersions,
  type AIAssetVersionInput,
  type VersionSourceOptions,
} from './versionScheme';
import { normalizeAIAssetVersion } from './normalizeAIAssetVersion';

const FULL_COMMIT = 'a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2';
const DIGEST_HEX =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const DIGEST = `sha256:${DIGEST_HEX}`;

const VERSION = 'rhdh.io/ai-asset-version';
const SCHEME = 'rhdh.io/ai-asset-version-scheme';
const ORIGINAL = 'rhdh.io/ai-asset-version-original';

describe('classifyVersionScheme', () => {
  // Version example matrix (ai-catalog-version-semantics design), with the
  // stated YYYYMMDD / YYYY-MM-DD source formats for the date rows.
  it.each<
    [string, string | undefined, VersionSourceOptions | undefined, string]
  >([
    ['SemVer', '1.2.3', undefined, 'semver'],
    ['SemVer prerelease', '2.1.0-rc.1', undefined, 'semver'],
    ['SemVer build metadata', '1.2.3+build.1', undefined, 'semver'],
    ['SemVer hyphenated prerelease', '1.2.3-alpha-1', undefined, 'semver'],
    ['Decorated SemVer', 'v1.2.3', undefined, 'semver'],
    ['Two-part dotted', '2.1', undefined, 'semver-like'],
    ['Four-part dotted', '10.3.4.2', undefined, 'semver-like'],
    ['Full commit', FULL_COMMIT, undefined, 'commit'],
    ['OCI artifact digest', DIGEST, undefined, 'digest'],
    ['Compact date', '20260708', { dateFormat: 'YYYYMMDD' }, 'date'],
    ['Dashed date', '2026-07-08', { dateFormat: 'YYYY-MM-DD' }, 'date'],
    ['Opaque identifier', 'custom-v2', undefined, 'opaque'],
    ['Mutable tag latest', 'latest', undefined, 'opaque'],
    ['Mutable tag stable', 'stable', undefined, 'opaque'],
    ['Ambiguous short hex', 'deadbeef', undefined, 'opaque'],
    ['Empty supplied string', '', undefined, 'unknown'],
    ['Absent source value', undefined, undefined, 'unknown'],
  ])('version matrix: %s', (_label, raw, options, expected) => {
    expect(classifyVersionScheme(raw, options)).toBe(expected);
  });

  // Classification boundary examples.
  it.each<[string, VersionSourceOptions | undefined, string]>([
    [' v1.2.3 ', undefined, 'semver'],
    ['   ', undefined, 'unknown'],
    ['20260230', { dateFormat: 'YYYYMMDD' }, 'opaque'],
    ['2026-13-01', { dateFormat: 'YYYY-MM-DD' }, 'opaque'],
    ['2026-13-01', { dateFormat: 'YYYY-DD-MM' }, 'date'],
    ['01/02/2026', { dateFormat: 'YYYY-MM-DD' }, 'opaque'],
    ['01/02/2026', undefined, 'opaque'],
    ['sha256:a', undefined, 'opaque'],
    ['examplehash:abcd', undefined, 'opaque'],
  ])('boundary: %j with %j is %s', (raw, options, expected) => {
    expect(classifyVersionScheme(raw, options)).toBe(expected);
  });

  it('keeps repeated or uppercase leading v opaque', () => {
    expect(classifyVersionScheme('vv1.2.3')).toBe('opaque');
    expect(classifyVersionScheme('V1.2.3')).toBe('opaque');
    expect(classifyVersionScheme('v2.1')).toBe('opaque');
  });

  it('classifies 2.0.0-beta.1+build.2 as semver', () => {
    expect(classifyVersionScheme('2.0.0-beta.1+build.2')).toBe('semver');
  });

  it('distinguishes full commits from short and uppercase hex', () => {
    expect(
      classifyVersionScheme('a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2'),
    ).toBe('commit');
    expect(classifyVersionScheme('deadbeef')).toBe('opaque');
    expect(classifyVersionScheme('a1b2c3d')).toBe('opaque');
    expect(classifyVersionScheme(FULL_COMMIT.toUpperCase())).toBe('opaque');
  });

  it('distinguishes qualified digests from bare hex', () => {
    expect(classifyVersionScheme(DIGEST)).toBe('digest');
    expect(classifyVersionScheme(DIGEST_HEX)).toBe('opaque');
    expect(classifyVersionScheme(`sha256:${DIGEST_HEX}0`)).toBe('opaque');
  });

  it('honours an explicit empty digest algorithm list', () => {
    expect(classifyVersionScheme(DIGEST, { digestAlgorithms: [] })).toBe(
      'opaque',
    );
    expect(
      classifyVersionScheme(DIGEST, { digestAlgorithms: ['sha256'] }),
    ).toBe('digest');
  });

  it('requires explicit date context and never falls through to short hex', () => {
    expect(classifyVersionScheme('20261201')).toBe('opaque');
    expect(classifyVersionScheme('20261201', { dateFormat: 'YYYYMMDD' })).toBe(
      'date',
    );
    // Invalid calendar date that is also 8 hex-like digits stays opaque.
    expect(classifyVersionScheme('20260230', { dateFormat: 'YYYYMMDD' })).toBe(
      'opaque',
    );
  });

  it('validates leap years', () => {
    expect(classifyVersionScheme('20240229', { dateFormat: 'YYYYMMDD' })).toBe(
      'date',
    );
    expect(classifyVersionScheme('20250229', { dateFormat: 'YYYYMMDD' })).toBe(
      'opaque',
    );
    expect(classifyVersionScheme('19000229', { dateFormat: 'YYYYMMDD' })).toBe(
      'opaque',
    );
  });

  it('rejects invalid source options', () => {
    expect(() =>
      classifyVersionScheme('1.2.3', {
        dateFormat: 'DD/MM/YYYY',
      } as unknown as VersionSourceOptions),
    ).toThrow('Invalid VersionSourceOptions');
    expect(() =>
      classifyVersionScheme('1.2.3', {
        digestAlgorithms: ['md5'],
      } as unknown as VersionSourceOptions),
    ).toThrow('Invalid VersionSourceOptions');
  });
});

describe('buildVersionAnnotations (target normalization table)', () => {
  it.each<
    [
      string | undefined,
      VersionSourceOptions | undefined,
      string,
      string,
      string | undefined,
    ]
  >([
    ['1.2.3', undefined, '1.2.3', 'semver', undefined],
    ['2.1.0-rc.1', undefined, '2.1.0-rc.1', 'semver', undefined],
    ['1.2.3+build.1', undefined, '1.2.3+build.1', 'semver', undefined],
    ['1.2.3-alpha-1', undefined, '1.2.3-alpha-1', 'semver', undefined],
    ['v1.2.3', undefined, '1.2.3', 'semver', 'v1.2.3'],
    [' v1.2.3 ', undefined, '1.2.3', 'semver', 'v1.2.3'],
    ['2.1', undefined, '2.1.0', 'semver-like', '2.1'],
    ['0.0', undefined, '0.0.0', 'semver-like', '0.0'],
    ['02.1', undefined, '0.0.0-unknown', 'semver-like', '02.1'],
    ['10.3.4.2', undefined, '0.0.0-unknown', 'semver-like', '10.3.4.2'],
    [
      '20260708',
      { dateFormat: 'YYYYMMDD' },
      '0.0.0-20260708',
      'date',
      '20260708',
    ],
    [
      '2026-07-08',
      { dateFormat: 'YYYY-MM-DD' },
      '0.0.0-20260708',
      'date',
      '2026-07-08',
    ],
    [
      '2026-13-01',
      { dateFormat: 'YYYY-DD-MM' },
      '0.0.0-20260113',
      'date',
      '2026-13-01',
    ],
    [
      '20260230',
      { dateFormat: 'YYYYMMDD' },
      '0.0.0-unknown',
      'opaque',
      '20260230',
    ],
    [FULL_COMMIT, undefined, `0.0.0-${FULL_COMMIT}`, 'commit', FULL_COMMIT],
    [DIGEST, undefined, '0.0.0-digest.0123456789ab', 'digest', DIGEST],
    [
      `sha256:${DIGEST_HEX.toUpperCase()}`,
      undefined,
      '0.0.0-digest.0123456789ab',
      'digest',
      `sha256:${DIGEST_HEX.toUpperCase()}`,
    ],
    ['latest', undefined, '0.0.0-unknown', 'opaque', 'latest'],
    ['custom-v2', undefined, '0.0.0-unknown', 'opaque', 'custom-v2'],
    ['deadbeef', undefined, '0.0.0-unknown', 'opaque', 'deadbeef'],
    [undefined, undefined, '0.0.0-unknown', 'unknown', undefined],
    ['', undefined, '0.0.0-unknown', 'unknown', undefined],
    ['   ', undefined, '0.0.0-unknown', 'unknown', undefined],
  ])(
    '%j (%j) -> %s / %s / original %s',
    (raw, options, version, scheme, original) => {
      const annotations = buildVersionAnnotations(raw, options);
      expect(annotations[VERSION]).toBe(version);
      expect(annotations[SCHEME]).toBe(scheme);
      expect(annotations[ORIGINAL]).toBe(original);
      expect(Object.keys(annotations).sort()).toEqual(
        [VERSION, SCHEME, ...(original === undefined ? [] : [ORIGINAL])].sort(),
      );
    },
  );

  it('omits an original equal to the normalized value', () => {
    expect(buildVersionAnnotations('0.0.0-unknown')).toEqual({
      [VERSION]: '0.0.0-unknown',
      [SCHEME]: 'semver',
    });
  });

  it('keeps opaque and unknown distinguishable despite a shared fallback', () => {
    const opaque = buildVersionAnnotations('latest');
    const unknown = buildVersionAnnotations(undefined);
    expect(opaque[VERSION]).toBe(unknown[VERSION]);
    expect(opaque[SCHEME]).toBe('opaque');
    expect(unknown[SCHEME]).toBe('unknown');
    expect(opaque[ORIGINAL]).toBe('latest');
    expect(unknown[ORIGINAL]).toBeUndefined();
  });

  it('preserves distinct originals that normalize to one value', () => {
    // Normalization collision cases: distinct source tokens share a
    // normalized value but keep their originals.
    const collisions = ['latest', 'stable', 'nightly', '10.3.4.2'].map(raw =>
      buildVersionAnnotations(raw),
    );
    expect(new Set(collisions.map(a => a[VERSION]))).toEqual(
      new Set(['0.0.0-unknown']),
    );
    expect(collisions.map(a => a[ORIGINAL])).toEqual([
      'latest',
      'stable',
      'nightly',
      '10.3.4.2',
    ]);

    const dates = [
      buildVersionAnnotations('20260708', { dateFormat: 'YYYYMMDD' }),
      buildVersionAnnotations('2026-07-08', { dateFormat: 'YYYY-MM-DD' }),
      buildVersionAnnotations('2026-08-07', { dateFormat: 'YYYY-DD-MM' }),
    ];
    expect(new Set(dates.map(a => a[VERSION]))).toEqual(
      new Set(['0.0.0-20260708']),
    );
    expect(dates.map(a => a[ORIGINAL])).toEqual([
      '20260708',
      '2026-07-08',
      '2026-08-07',
    ]);
  });

  it('produces no identity or fingerprint and no equality from digest prefixes', () => {
    const otherDigest = `sha256:0123456789ab${'f'.repeat(52)}`;
    const a = buildVersionAnnotations(DIGEST);
    const b = buildVersionAnnotations(otherDigest);
    // Same display prefix, distinct full originals.
    expect(a[VERSION]).toBe(b[VERSION]);
    expect(a[ORIGINAL]).not.toBe(b[ORIGINAL]);
    expect(
      compareVersions(
        { rawVersion: DIGEST, scheme: 'digest' },
        { rawVersion: otherDigest, scheme: 'digest' },
      ),
    ).toBeUndefined();
    // Only the three version annotations are produced.
    for (const annotations of [a, b, buildVersionAnnotations(undefined)]) {
      expect(
        Object.keys(annotations).every(key =>
          [VERSION, SCHEME, ORIGINAL].includes(key),
        ),
      ).toBe(true);
    }
  });

  it('leaves the legacy normalizer behavior unchanged', () => {
    const warn = jest.fn();
    // Legacy-versus-target differences documented in the README.
    expect(normalizeAIAssetVersion('v1.2.3', { warn })).toBe('0.0.0-unknown');
    expect(buildVersionAnnotations('v1.2.3')[VERSION]).toBe('1.2.3');
    expect(normalizeAIAssetVersion('2.1', { warn })).toBe('0.0.0-unknown');
    expect(buildVersionAnnotations('2.1')[VERSION]).toBe('2.1.0');
    expect(normalizeAIAssetVersion('deadbeef', { warn })).toBe(
      '0.0.0-deadbeef',
    );
    expect(buildVersionAnnotations('deadbeef')[VERSION]).toBe('0.0.0-unknown');
    expect(normalizeAIAssetVersion('20260708', { warn })).toBe(
      '0.0.0-20260708',
    );
    expect(buildVersionAnnotations('20260708')[VERSION]).toBe('0.0.0-unknown');
    expect(normalizeAIAssetVersion(FULL_COMMIT, { warn })).toBe(
      '0.0.0-unknown',
    );
    expect(buildVersionAnnotations(FULL_COMMIT)[VERSION]).toBe(
      `0.0.0-${FULL_COMMIT}`,
    );
  });
});

describe('compareVersions', () => {
  const semver = (rawVersion: string | undefined): AIAssetVersionInput => ({
    rawVersion,
    scheme: 'semver',
  });

  it('orders SemVer by precedence', () => {
    expect(compareVersions(semver('1.2.3'), semver('1.3.0'))).toBe(-1);
    expect(compareVersions(semver('2.0.0'), semver('1.99.99'))).toBe(1);
    expect(compareVersions(semver('1.2.3'), semver('1.2.3'))).toBe(0);
    expect(compareVersions(semver('1.0.0-alpha'), semver('1.0.0'))).toBe(-1);
    expect(
      compareVersions(semver('1.0.0-alpha.1'), semver('1.0.0-alpha')),
    ).toBe(1);
    expect(
      compareVersions(semver('1.0.0-alpha.2'), semver('1.0.0-alpha.10')),
    ).toBe(-1);
    expect(compareVersions(semver('1.0.0-1'), semver('1.0.0-alpha'))).toBe(-1);
    expect(compareVersions(semver('1.0.0-beta'), semver('1.0.0-alpha'))).toBe(
      1,
    );
    expect(compareVersions(semver('1.2.3+a'), semver('1.2.3+b'))).toBe(0);
    expect(compareVersions(semver('10.0.0'), semver('9.0.0'))).toBe(1);
  });

  it('applies whitespace and single leading v cleanup', () => {
    expect(compareVersions(semver(' v1.2.3 '), semver('1.3.0'))).toBe(-1);
    expect(compareVersions(semver('vv1.2.3'), semver('1.3.0'))).toBeUndefined();
  });

  it('compares dates with the declared format', () => {
    const date = (rawVersion: string): AIAssetVersionInput => ({
      rawVersion,
      scheme: 'date',
      sourceOptions: { dateFormat: 'YYYY-DD-MM' },
    });
    expect(compareVersions(date('2026-13-01'), date('2026-12-01'))).toBe(1);
  });

  it('uses each operand’s own date format', () => {
    expect(
      compareVersions(
        {
          rawVersion: '2026-13-01',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYY-DD-MM' },
        },
        {
          rawVersion: '2026-02-01',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYY-MM-DD' },
        },
      ),
    ).toBe(-1);
    expect(
      compareVersions(
        {
          rawVersion: '20260708',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYYMMDD' },
        },
        {
          rawVersion: '2026-07-08',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYY-MM-DD' },
        },
      ),
    ).toBe(0);
  });

  it('does not lend one operand’s date format to the other', () => {
    expect(
      compareVersions(
        {
          rawVersion: '2026-13-01',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYY-DD-MM' },
        },
        { rawVersion: '2026-02-01', scheme: 'date' },
      ),
    ).toBeUndefined();
  });

  it('returns undefined across schemes', () => {
    expect(
      compareVersions(semver('1.2.3'), {
        rawVersion: '2026-02-01',
        scheme: 'date',
        sourceOptions: { dateFormat: 'YYYY-MM-DD' },
      }),
    ).toBeUndefined();
  });

  it('returns undefined for absent, invalid or inconsistent operands', () => {
    expect(compareVersions(semver(undefined), semver('1.0.0'))).toBeUndefined();
    expect(
      compareVersions(
        {
          rawVersion: '2026-02-30',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYY-MM-DD' },
        },
        {
          rawVersion: '2026-02-01',
          scheme: 'date',
          sourceOptions: { dateFormat: 'YYYY-MM-DD' },
        },
      ),
    ).toBeUndefined();
    // Declared scheme inconsistent with the token.
    expect(compareVersions(semver('2.1'), semver('2.2.0'))).toBeUndefined();
    // Invalid options do not throw.
    expect(
      compareVersions(
        {
          rawVersion: '1.0.0',
          scheme: 'semver',
          sourceOptions: {
            dateFormat: 'nope',
          } as unknown as VersionSourceOptions,
        },
        semver('1.0.0'),
      ),
    ).toBeUndefined();
    expect(
      compareVersions(
        { rawVersion: '', scheme: 'unknown' },
        { rawVersion: undefined, scheme: 'unknown' },
      ),
    ).toBeUndefined();
  });

  it('never reports unordered schemes as equal', () => {
    expect(
      compareVersions(
        { rawVersion: 'nightly-1', scheme: 'opaque' },
        { rawVersion: 'nightly-2', scheme: 'opaque' },
      ),
    ).toBeUndefined();
    expect(
      compareVersions(
        { rawVersion: 'latest', scheme: 'opaque' },
        { rawVersion: 'latest', scheme: 'opaque' },
      ),
    ).toBeUndefined();
    expect(
      compareVersions(
        { rawVersion: FULL_COMMIT, scheme: 'commit' },
        { rawVersion: FULL_COMMIT, scheme: 'commit' },
      ),
    ).toBeUndefined();
    expect(
      compareVersions(
        { rawVersion: DIGEST, scheme: 'digest' },
        { rawVersion: DIGEST, scheme: 'digest' },
      ),
    ).toBeUndefined();
  });

  it('keeps convertible semver-like values unordered', () => {
    expect(
      compareVersions(
        { rawVersion: '2.1', scheme: 'semver-like' },
        { rawVersion: '2.2', scheme: 'semver-like' },
      ),
    ).toBeUndefined();
    expect(buildVersionAnnotations('2.1')[VERSION]).toBe('2.1.0');
    expect(buildVersionAnnotations('2.2')[VERSION]).toBe('2.2.0');
  });
});
