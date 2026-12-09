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

import { normalizeAIAssetVersion } from './normalizeAIAssetVersion';
import {
  buildVersionAnnotations,
  classifyVersionScheme,
  compareVersions,
  type VersionSourceOptions,
} from './versionScheme';
import {
  DIGEST,
  DIGEST_HEX,
  FULL_COMMIT,
  NORMALIZER_MIGRATION_FIXTURES,
  legacyV2NormalizeAIAssetVersion,
} from './__testUtils__/normalizerMigrationFixtures';

const VERSION = 'rhdh.io/ai-asset-version';
const ORIGINAL = 'rhdh.io/ai-asset-version-original';

function normalize(
  input: string | undefined,
  sourceOptions?: VersionSourceOptions,
): string {
  return normalizeAIAssetVersion(input, { sourceOptions, warn: () => {} });
}

describe('normalizeAIAssetVersion', () => {
  describe('target normalization table', () => {
    it.each<
      [string, string | undefined, VersionSourceOptions | undefined, string]
    >([
      ['strict SemVer', '1.2.3', undefined, '1.2.3'],
      ['strict SemVer zero', '0.0.0', undefined, '0.0.0'],
      ['SemVer prerelease', '2.1.0-rc.1', undefined, '2.1.0-rc.1'],
      ['SemVer build metadata', '1.2.3+build.1', undefined, '1.2.3+build.1'],
      [
        'SemVer prerelease and build metadata',
        '2.0.0-beta.1+build.2',
        undefined,
        '2.0.0-beta.1+build.2',
      ],
      [
        'SemVer hyphenated prerelease',
        '1.2.3-alpha-1',
        undefined,
        '1.2.3-alpha-1',
      ],
      ['decorated SemVer', 'v1.2.3', undefined, '1.2.3'],
      [
        'decorated SemVer prerelease',
        'v2.0.0-rc.1+b5',
        undefined,
        '2.0.0-rc.1+b5',
      ],
      ['two canonical segments', '2.1', undefined, '2.1.0'],
      ['two zero segments', '0.0', undefined, '0.0.0'],
      ['two segments with leading zero', '02.1', undefined, '0.0.0-unknown'],
      ['four segments', '10.3.4.2', undefined, '0.0.0-unknown'],
      [
        'compact date',
        '20260708',
        { dateFormat: 'YYYYMMDD' },
        '0.0.0-20260708',
      ],
      [
        'dashed date',
        '2026-07-08',
        { dateFormat: 'YYYY-MM-DD' },
        '0.0.0-20260708',
      ],
      [
        'day-first date',
        '2026-13-01',
        { dateFormat: 'YYYY-DD-MM' },
        '0.0.0-20260113',
      ],
      ['leap day', '20240229', { dateFormat: 'YYYYMMDD' }, '0.0.0-20240229'],
      ['full commit', FULL_COMMIT, undefined, `0.0.0-${FULL_COMMIT}`],
      ['SHA-256 digest', DIGEST, undefined, '0.0.0-digest.0123456789ab'],
      [
        'uppercase SHA-256 digest hex',
        `sha256:${DIGEST_HEX.toUpperCase()}`,
        undefined,
        '0.0.0-digest.0123456789ab',
      ],
      [
        'explicitly accepted SHA-256',
        DIGEST,
        { digestAlgorithms: ['sha256'] },
        '0.0.0-digest.0123456789ab',
      ],
      ['opaque identifier', 'custom-v2', undefined, '0.0.0-unknown'],
      ['mutable tag', 'latest', undefined, '0.0.0-unknown'],
      ['absent', undefined, undefined, '0.0.0-unknown'],
      ['empty', '', undefined, '0.0.0-unknown'],
      ['whitespace-only', '  \t ', undefined, '0.0.0-unknown'],
    ])('%s: %j (%j) -> %s', (_label, input, sourceOptions, expected) => {
      expect(normalize(input, sourceOptions)).toBe(expected);
    });
  });

  describe('classification boundaries', () => {
    it('does not guess dates without declared context', () => {
      expect(normalize('20260708')).toBe('0.0.0-unknown');
      expect(normalize('2026-07-08')).toBe('0.0.0-unknown');
      expect(normalize('01/02/2026', { dateFormat: 'YYYY-MM-DD' })).toBe(
        '0.0.0-unknown',
      );
    });

    it('rejects invalid and ambiguous calendar dates', () => {
      expect(normalize('20260230', { dateFormat: 'YYYYMMDD' })).toBe(
        '0.0.0-unknown',
      );
      expect(normalize('20250229', { dateFormat: 'YYYYMMDD' })).toBe(
        '0.0.0-unknown',
      );
      expect(normalize('2026-13-01', { dateFormat: 'YYYY-MM-DD' })).toBe(
        '0.0.0-unknown',
      );
      expect(normalize('2026-07-08', { dateFormat: 'YYYYMMDD' })).toBe(
        '0.0.0-unknown',
      );
    });

    it('never falls through from a failed date to a short-hash rule', () => {
      expect(normalize('20260230', { dateFormat: 'YYYYMMDD' })).not.toBe(
        '0.0.0-20260230',
      );
    });

    it('treats short, bare and uppercase hex as opaque', () => {
      expect(normalize('a1b2c3d')).toBe('0.0.0-unknown');
      expect(normalize('a1b2c3d4e5f6')).toBe('0.0.0-unknown');
      expect(normalize('deadbeef')).toBe('0.0.0-unknown');
      expect(normalize(DIGEST_HEX)).toBe('0.0.0-unknown');
      expect(normalize(FULL_COMMIT.toUpperCase())).toBe('0.0.0-unknown');
      expect(normalize(`${FULL_COMMIT}a`)).toBe('0.0.0-unknown');
    });

    it('treats malformed, unsupported and unaccepted digests as opaque', () => {
      expect(normalize('sha256:a')).toBe('0.0.0-unknown');
      expect(normalize(`sha256:${DIGEST_HEX}0`)).toBe('0.0.0-unknown');
      expect(normalize(`SHA256:${DIGEST_HEX}`)).toBe('0.0.0-unknown');
      expect(normalize('examplehash:abcd')).toBe('0.0.0-unknown');
      expect(normalize(DIGEST, { digestAlgorithms: [] })).toBe('0.0.0-unknown');
    });

    it('keeps repeated, uppercase and partial decorated versions opaque', () => {
      expect(normalize('vv1.2.3')).toBe('0.0.0-unknown');
      expect(normalize('V1.2.3')).toBe('0.0.0-unknown');
      expect(normalize('v2.1')).toBe('0.0.0-unknown');
    });

    it('rejects tokens that are not valid SemVer 2.0.0', () => {
      expect(normalize('1.2.3-')).toBe('0.0.0-unknown');
      expect(normalize('1.0.0-rc.01')).toBe('0.0.0-unknown');
      expect(normalize('1.2.3-beta_1')).toBe('0.0.0-unknown');
      expect(normalize('01.2.3')).toBe('0.0.0-unknown');
    });

    it('cleans only surrounding whitespace', () => {
      expect(normalize('  1.2.3  ')).toBe('1.2.3');
      expect(normalize(' v1.2.3 ')).toBe('1.2.3');
      expect(normalize('\t2.1\n')).toBe('2.1.0');
      expect(normalize(` ${FULL_COMMIT} `)).toBe(`0.0.0-${FULL_COMMIT}`);
      expect(normalize(' 20260708 ', { dateFormat: 'YYYYMMDD' })).toBe(
        '0.0.0-20260708',
      );
      expect(normalize('1. 2.3')).toBe('0.0.0-unknown');
    });
  });

  describe('collisions are lossy display values', () => {
    it('collapses distinct opaque, semver-like and absent inputs', () => {
      const values = [
        'latest',
        'stable',
        'custom-v2',
        '10.3.4.2',
        '',
        undefined,
      ];
      expect(new Set(values.map(v => normalize(v)))).toEqual(
        new Set(['0.0.0-unknown']),
      );
    });

    it('collapses equal interpreted dates declared in different formats', () => {
      expect(
        new Set([
          normalize('20260708', { dateFormat: 'YYYYMMDD' }),
          normalize('2026-07-08', { dateFormat: 'YYYY-MM-DD' }),
          normalize('2026-08-07', { dateFormat: 'YYYY-DD-MM' }),
        ]),
      ).toEqual(new Set(['0.0.0-20260708']));
    });

    it('collapses decorated and undecorated SemVer', () => {
      expect(normalize('v1.2.3')).toBe(normalize('1.2.3'));
    });

    it('gives digests sharing a 12-hex prefix one display value but keeps full originals', () => {
      const other = `sha256:0123456789ab${'f'.repeat(52)}`;
      expect(normalize(DIGEST)).toBe(normalize(other));
      expect(buildVersionAnnotations(DIGEST)[ORIGINAL]).toBe(DIGEST);
      expect(buildVersionAnnotations(other)[ORIGINAL]).toBe(other);
      expect(
        compareVersions(
          { rawVersion: DIGEST, scheme: 'digest' },
          { rawVersion: other, scheme: 'digest' },
        ),
      ).toBeUndefined();
    });

    it('creates no ordering for convertible semver-like values', () => {
      expect(normalize('2.1')).toBe('2.1.0');
      expect(normalize('2.2')).toBe('2.2.0');
      expect(
        compareVersions(
          { rawVersion: '2.1', scheme: 'semver-like' },
          { rawVersion: '2.2', scheme: 'semver-like' },
        ),
      ).toBeUndefined();
    });
  });

  describe('consistency with the shared target rules', () => {
    const cases: Array<[string | undefined, VersionSourceOptions | undefined]> =
      [
        ...NORMALIZER_MIGRATION_FIXTURES.map(
          f =>
            [f.input, f.sourceOptions] as [
              string | undefined,
              VersionSourceOptions | undefined,
            ],
        ),
        ['2026-13-01', { dateFormat: 'YYYY-DD-MM' }],
        [DIGEST, { digestAlgorithms: [] }],
        ['\t2.1\n', undefined],
      ];

    it.each(cases)(
      'equals the buildVersionAnnotations version for %j (%j)',
      (input, sourceOptions) => {
        expect(normalize(input, sourceOptions)).toBe(
          buildVersionAnnotations(input, sourceOptions)[VERSION],
        );
      },
    );

    it('does not change the classified scheme of a token', () => {
      expect(classifyVersionScheme('2.1')).toBe('semver-like');
      expect(normalize('2.1')).toBe('2.1.0');
      expect(classifyVersionScheme('2.1')).toBe('semver-like');
    });
  });

  describe('source options', () => {
    it('rejects invalid source options without warning', () => {
      const warn = jest.fn();
      expect(() =>
        normalizeAIAssetVersion('1.2.3', {
          warn,
          sourceOptions: {
            dateFormat: 'DD/MM/YYYY',
          } as unknown as VersionSourceOptions,
        }),
      ).toThrow('Invalid VersionSourceOptions');
      expect(() =>
        normalizeAIAssetVersion('1.2.3', {
          warn,
          sourceOptions: {
            digestAlgorithms: ['md5'],
          } as unknown as VersionSourceOptions,
        }),
      ).toThrow('Invalid VersionSourceOptions');
      expect(() =>
        normalizeAIAssetVersion('1.2.3', {
          warn,
          sourceOptions: { locale: 'en-US' } as unknown as VersionSourceOptions,
        }),
      ).toThrow('Invalid VersionSourceOptions');
      expect(warn).not.toHaveBeenCalled();
    });

    it('does not mutate the supplied options', () => {
      const options = {
        entityRef: 'airesource:default/a',
        warn: () => {},
        sourceOptions: { dateFormat: 'YYYYMMDD' as const },
      };
      const snapshot = JSON.stringify(options);
      normalizeAIAssetVersion('20260708', options);
      expect(JSON.stringify(options)).toBe(snapshot);
    });
  });

  describe('warnings', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it.each<[string | undefined, VersionSourceOptions | undefined]>([
      ['1.2.3', undefined],
      ['v1.2.3', undefined],
      ['2.1', undefined],
      ['20260708', { dateFormat: 'YYYYMMDD' }],
      [FULL_COMMIT, undefined],
      [DIGEST, undefined],
      ['0.0.0-unknown', undefined],
    ])('does not warn for %j (%j)', (input, sourceOptions) => {
      const warn = jest.fn();
      normalizeAIAssetVersion(input, { warn, sourceOptions });
      expect(warn).not.toHaveBeenCalled();
    });

    it('keeps the existing message for opaque tokens', () => {
      const warn = jest.fn();
      normalizeAIAssetVersion('unknown-format-xyz', { warn });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        "Unrecognized version format 'unknown-format-xyz'. Normalized to 0.0.0-unknown",
      );
    });

    it('includes entityRef in the warning when provided', () => {
      const warn = jest.fn();
      normalizeAIAssetVersion('bad-version', {
        entityRef: 'airesource:default/my-agent',
        warn,
      });
      expect(warn).toHaveBeenCalledWith(
        "Unrecognized version format 'bad-version' for entity airesource:default/my-agent. Normalized to 0.0.0-unknown",
      );
    });

    it('warns for date-shaped tokens without a declared format', () => {
      const warn = jest.fn();
      normalizeAIAssetVersion('20260708', { warn });
      expect(warn).toHaveBeenCalledWith(
        "Unrecognized version format '20260708'. Normalized to 0.0.0-unknown",
      );
    });

    it('warns for semver-like tokens without a SemVer conversion', () => {
      const warn = jest.fn();
      normalizeAIAssetVersion('10.3.4.2', {
        entityRef: 'airesource:default/a',
        warn,
      });
      expect(warn).toHaveBeenCalledWith(
        "Semver-like version '10.3.4.2' has no SemVer conversion for entity airesource:default/a. Normalized to 0.0.0-unknown",
      );
    });

    it.each([undefined, '', '   '])(
      'warns for missing or blank input %j',
      input => {
        const warn = jest.fn();
        normalizeAIAssetVersion(input, {
          entityRef: 'aimodelserverapi:default/s',
          warn,
        });
        expect(warn).toHaveBeenCalledWith(
          'Missing or blank version for entity aimodelserverapi:default/s. Normalized to 0.0.0-unknown',
        );
      },
    );

    it('escapes control and line-separator characters in the token', () => {
      const warn = jest.fn();
      const lineSeparator = String.fromCharCode(0x2028);
      normalizeAIAssetVersion(`bad\nversion${lineSeparator}x`, { warn });
      expect(warn).toHaveBeenCalledWith(
        "Unrecognized version format 'bad\\u000aversion\\u2028x'. Normalized to 0.0.0-unknown",
      );
    });

    it('defaults to console.warn', () => {
      const consoleWarn = jest
        .spyOn(console, 'warn')
        .mockImplementation(() => {});
      expect(normalizeAIAssetVersion('latest')).toBe('0.0.0-unknown');
      expect(normalizeAIAssetVersion(undefined)).toBe('0.0.0-unknown');
      expect(normalizeAIAssetVersion('1.2.3')).toBe('1.2.3');
      expect(consoleWarn).toHaveBeenCalledTimes(2);
      expect(consoleWarn).toHaveBeenNthCalledWith(
        1,
        "Unrecognized version format 'latest'. Normalized to 0.0.0-unknown",
      );
    });

    it('uses console.warn when only entityRef is supplied', () => {
      const consoleWarn = jest
        .spyOn(console, 'warn')
        .mockImplementation(() => {});
      normalizeAIAssetVersion('latest', { entityRef: 'airesource:default/a' });
      expect(consoleWarn).toHaveBeenCalledWith(
        "Unrecognized version format 'latest' for entity airesource:default/a. Normalized to 0.0.0-unknown",
      );
    });
  });

  describe('SDK 2.x to 3.x migration fixtures', () => {
    it.each(NORMALIZER_MIGRATION_FIXTURES.map(f => [f.label, f] as const))(
      '%s: SDK 3.x output',
      (_label, fixture) => {
        expect(normalize(fixture.input, fixture.sourceOptions)).toBe(
          fixture.target,
        );
      },
    );

    it.each(
      NORMALIZER_MIGRATION_FIXTURES.filter(f => f.v2 !== null).map(
        f => [f.label, f] as const,
      ),
    )('%s: SDK 2.x output matches the frozen 2.x rules', (_label, fixture) => {
      expect(legacyV2NormalizeAIAssetVersion(fixture.input as string)).toBe(
        fixture.v2,
      );
    });

    it('records absent input as not callable in SDK 2.x', () => {
      expect(
        NORMALIZER_MIGRATION_FIXTURES.filter(f => f.v2 === null).map(
          f => f.input,
        ),
      ).toEqual([undefined]);
      expect(() =>
        legacyV2NormalizeAIAssetVersion(undefined as unknown as string),
      ).toThrow(TypeError);
    });

    it('identifies every changed 2.x output', () => {
      expect(
        NORMALIZER_MIGRATION_FIXTURES.filter(f => f.v2 !== f.target).map(
          f => f.label,
        ),
      ).toEqual([
        'SemVer build metadata',
        'SemVer prerelease and build metadata',
        'SemVer hyphenated prerelease',
        'Invalid SemVer: empty prerelease',
        'Invalid SemVer: leading-zero numeric prerelease',
        'Invalid SemVer: underscore prerelease',
        'Decorated SemVer',
        'Decorated SemVer with surrounding whitespace',
        'Two-part dotted',
        'Two-part dotted zeroes',
        'Full commit',
        'OCI artifact digest',
        'Compact date without context',
        'Dashed date without context',
        'Day-first dashed date with YYYY-DD-MM',
        'Invalid month with YYYY-MM-DD',
        'Invalid calendar date with YYYYMMDD',
        'Ambiguous short hex',
        'Seven-character hex',
        'Twelve-character hex',
        'Absent source value',
      ]);
    });
  });
});
