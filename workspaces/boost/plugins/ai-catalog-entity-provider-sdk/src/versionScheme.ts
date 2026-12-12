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

import { z } from 'zod';
import {
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  AI_ASSET_VERSION_SCHEME_ANNOTATION,
} from './annotations';

/**
 * Known classification of an AI asset source version token.
 *
 * - `semver` — valid SemVer 2.0.0, optionally with exactly one leading
 *   lowercase `v`.
 * - `semver-like` — dotted numeric tokens that are not full SemVer.
 * - `date` — a real calendar date in the explicitly declared
 *   {@link VersionSourceOptions.dateFormat}.
 * - `commit` — a full 40-character lowercase hexadecimal commit hash.
 * - `digest` — a supported algorithm-qualified digest, e.g. `sha256:<64 hex>`.
 * - `opaque` — any other meaningful token (mutable tags, short hex, bare
 *   digests, malformed dates or digests).
 * - `unknown` — absent, empty or whitespace-only input.
 *
 * Only `semver` and `date` values have a defined ordering (see
 * {@link compareVersions}). There is no cross-scheme ordering. This is a
 * closed union of the values this SDK produces; runtime readers can meet
 * unfamiliar external values and must warn rather than assume membership.
 * Expanding this union is assessed as a potential breaking change for
 * exhaustive consumers.
 *
 * @public
 */
export type AIAssetVersionScheme =
  | 'semver'
  | 'semver-like'
  | 'commit'
  | 'digest'
  | 'date'
  | 'opaque'
  | 'unknown';

/**
 * Supported declared date formats for source version tokens.
 * `YYYY-DD-MM` places the day before the month.
 *
 * @public
 */
export type AIAssetVersionDateFormat = 'YYYYMMDD' | 'YYYY-MM-DD' | 'YYYY-DD-MM';

/**
 * Supported digest algorithms for algorithm-qualified version tokens.
 *
 * @public
 */
export type AIAssetVersionDigestAlgorithm = 'sha256';

/**
 * Source context used to interpret a version token.
 *
 * Pass the same options to {@link buildVersionAnnotations} and
 * {@link validateAIAssetMetadata}. Date interpretation has no implicit
 * default: without `dateFormat`, date-shaped tokens are `opaque`.
 *
 * @public
 */
export interface VersionSourceOptions {
  /** Declared date format of the source. No format is guessed when omitted. */
  dateFormat?: AIAssetVersionDateFormat;
  /** Accepted digest algorithms. Defaults to `['sha256']`. */
  digestAlgorithms?: readonly AIAssetVersionDigestAlgorithm[];
}

/**
 * One operand of {@link compareVersions}. Each operand carries its own
 * declared scheme and source context; one operand never lends its context
 * to the other.
 *
 * @public
 */
export interface AIAssetVersionInput {
  /** The actual source token, or `undefined` when the source has none. */
  rawVersion: string | undefined;
  /** The declared scheme of the token. */
  scheme: AIAssetVersionScheme;
  /** The operand's own source context. */
  sourceOptions?: VersionSourceOptions;
}

/** Known schemes for validating metadata against this SDK's classification rules. @internal */
export const KNOWN_VERSION_SCHEMES: readonly AIAssetVersionScheme[] = [
  'semver',
  'semver-like',
  'commit',
  'digest',
  'date',
  'opaque',
  'unknown',
];

/** @internal */
export const UNKNOWN_NORMALIZED_VERSION = '0.0.0-unknown';

/** @internal */
const VersionSourceOptionsSchema = z
  .object({
    dateFormat: z.enum(['YYYYMMDD', 'YYYY-MM-DD', 'YYYY-DD-MM']).optional(),
    digestAlgorithms: z.array(z.enum(['sha256'])).optional(),
  })
  .strict();

/**
 * SemVer 2.0.0 grammar (semver.org recommended expression).
 *
 * @internal
 */
const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

/** @internal */
const SEMVER_LIKE_RE = /^\d+(?:\.\d+)+$/;

/** @internal */
const TWO_CANONICAL_SEGMENTS_RE = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;

/** @internal */
const FULL_COMMIT_RE = /^[0-9a-f]{40}$/;

/** Algorithm-qualified patterns that capture the complete artifact digest. @internal */
const DIGEST_RES: Record<AIAssetVersionDigestAlgorithm, RegExp> = {
  sha256: /^sha256:([0-9a-fA-F]{64})$/,
};

/** Fixed-width date captures and their explicitly declared calendar-field order. @internal */
const DATE_RES: Record<
  AIAssetVersionDateFormat,
  { re: RegExp; order: ['y', 'm', 'd'] | ['y', 'd', 'm'] }
> = {
  YYYYMMDD: { re: /^(\d{4})(\d{2})(\d{2})$/, order: ['y', 'm', 'd'] },
  'YYYY-MM-DD': { re: /^(\d{4})-(\d{2})-(\d{2})$/, order: ['y', 'm', 'd'] },
  'YYYY-DD-MM': { re: /^(\d{4})-(\d{2})-(\d{2})$/, order: ['y', 'd', 'm'] },
};

/** @internal */
type ParsedSemver = {
  major: bigint;
  minor: bigint;
  patch: bigint;
  prerelease: string[];
};

/**
 * Internal classification result shared by the builder, normalizer,
 * validator and comparator.
 *
 * @internal
 */
export type ClassifiedVersion = {
  scheme: AIAssetVersionScheme;
  /** Cleaned token; empty string for `unknown`. */
  cleaned: string;
  /** Selected target normalized representation. */
  normalized: string;
  semver?: ParsedSemver;
  /** `YYYYMMDD` of the interpreted calendar date. */
  dateKey?: string;
};

/**
 * Validate runtime source options. Throws `Error` for invalid options.
 *
 * @internal
 */
export function parseVersionSourceOptions(
  options: unknown,
): VersionSourceOptions {
  if (options === undefined) {
    return {};
  }
  const parsed = VersionSourceOptionsSchema.safeParse(options);
  if (!parsed.success) {
    throw new Error(
      'Invalid VersionSourceOptions: dateFormat must be one of YYYYMMDD, ' +
        'YYYY-MM-DD, YYYY-DD-MM and digestAlgorithms may only contain sha256',
    );
  }
  return parsed.data;
}

/** @internal */
function parseSemver(token: string): ParsedSemver | undefined {
  const match = SEMVER_RE.exec(token);
  if (!match) {
    return undefined;
  }
  return {
    major: BigInt(match[1]),
    minor: BigInt(match[2]),
    patch: BigInt(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
  };
}

/** @internal */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** @internal */
function parseDate(
  token: string,
  format: AIAssetVersionDateFormat,
): string | undefined {
  const { re, order } = DATE_RES[format];
  const match = re.exec(token);
  if (!match) {
    return undefined;
  }
  const year = match[1];
  const month = order[1] === 'm' ? match[2] : match[3];
  const day = order[1] === 'm' ? match[3] : match[2];
  const m = Number(month);
  const d = Number(day);
  const daysInMonth = [
    31,
    isLeapYear(Number(year)) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth[m - 1]) {
    return undefined;
  }
  return `${year}${month}${day}`;
}

/**
 * Classify a token and compute its selected target normalized value.
 * `options` must already be validated.
 *
 * @internal
 */
export function classifyVersionToken(
  rawVersion: string | undefined,
  options: VersionSourceOptions,
): ClassifiedVersion {
  const cleaned = typeof rawVersion === 'string' ? rawVersion.trim() : '';
  if (cleaned === '') {
    return {
      scheme: 'unknown',
      cleaned: '',
      normalized: UNKNOWN_NORMALIZED_VERSION,
    };
  }

  const strict = parseSemver(cleaned);
  if (strict) {
    return { scheme: 'semver', cleaned, normalized: cleaned, semver: strict };
  }
  if (cleaned.startsWith('v')) {
    const decorated = parseSemver(cleaned.slice(1));
    if (decorated) {
      return {
        scheme: 'semver',
        cleaned,
        normalized: cleaned.slice(1),
        semver: decorated,
      };
    }
  }

  if (SEMVER_LIKE_RE.test(cleaned)) {
    return {
      scheme: 'semver-like',
      cleaned,
      normalized: TWO_CANONICAL_SEGMENTS_RE.test(cleaned)
        ? `${cleaned}.0`
        : UNKNOWN_NORMALIZED_VERSION,
    };
  }

  if (options.dateFormat) {
    const dateKey = parseDate(cleaned, options.dateFormat);
    if (dateKey) {
      return {
        scheme: 'date',
        cleaned,
        normalized: `0.0.0-${dateKey}`,
        dateKey,
      };
    }
  }

  if (FULL_COMMIT_RE.test(cleaned)) {
    return { scheme: 'commit', cleaned, normalized: `0.0.0-${cleaned}` };
  }

  for (const algorithm of options.digestAlgorithms ?? ['sha256']) {
    const match = DIGEST_RES[algorithm].exec(cleaned);
    if (match) {
      return {
        scheme: 'digest',
        cleaned,
        normalized: `0.0.0-digest.${match[1].slice(0, 12).toLowerCase()}`,
      };
    }
  }

  return { scheme: 'opaque', cleaned, normalized: UNKNOWN_NORMALIZED_VERSION };
}

/**
 * Classify a source version token into an {@link AIAssetVersionScheme}.
 *
 * Surrounding whitespace is trimmed first. Rules, in order: missing, empty or
 * whitespace-only input is `unknown`; valid SemVer (optionally with exactly
 * one leading lowercase `v`) is `semver`; other dotted numeric tokens are
 * `semver-like`; a real calendar date in the declared `dateFormat` is `date`;
 * a full 40-character lowercase hex hash is `commit`; a supported
 * algorithm-qualified digest is `digest`; anything else is `opaque`.
 * Date-shaped tokens that fail the declared format, short hex and bare
 * digests are `opaque` — there is no short-hash fallback.
 *
 * @param rawVersion - The actual source token, or `undefined`.
 * @param options - Source context. Date interpretation requires `dateFormat`.
 * @throws Error if `options` is not a valid {@link VersionSourceOptions}.
 * @public
 */
export function classifyVersionScheme(
  rawVersion: string | undefined,
  options?: VersionSourceOptions,
): AIAssetVersionScheme {
  return classifyVersionToken(rawVersion, parseVersionSourceOptions(options))
    .scheme;
}

/**
 * Build the AI asset version annotations for a source version token using the
 * target normalization rules.
 *
 * Returns `rhdh.io/ai-asset-version` (normalized value) and
 * `rhdh.io/ai-asset-version-scheme`. `rhdh.io/ai-asset-version-original` is
 * included exactly when the cleaned token is meaningful and differs from the
 * normalized value.
 *
 * | Scheme | Normalized value |
 * | --- | --- |
 * | `semver` | Token unchanged; one leading `v` removed. |
 * | `semver-like` | Two canonical numeric segments get `.0` appended; otherwise `0.0.0-unknown`. |
 * | `date` | `0.0.0-YYYYMMDD` of the interpreted date. |
 * | `commit` | `0.0.0-<full hash>`. |
 * | `digest` | `0.0.0-digest.<first 12 lowercase hex>`; the full digest stays in the original. |
 * | `opaque` | `0.0.0-unknown`; the token is kept as the original. |
 * | `unknown` | `0.0.0-unknown`; no original. |
 *
 * Normalized values are lossy display values: they establish no source
 * identity, revision uniqueness or equality. Pass the real source token or
 * `undefined` — never a pre-filled fallback. {@link normalizeAIAssetVersion}
 * returns the same normalized value for the same input and options.
 * Use it for AI assets only, never for passive source Locations.
 *
 * @param rawVersion - The actual source token, or `undefined`.
 * @param options - Source context; pass the same options to
 *   {@link validateAIAssetMetadata}.
 * @throws Error if `options` is not a valid {@link VersionSourceOptions}.
 * @public
 */
export function buildVersionAnnotations(
  rawVersion: string | undefined,
  options?: VersionSourceOptions,
): Record<string, string> {
  const classified = classifyVersionToken(
    rawVersion,
    parseVersionSourceOptions(options),
  );
  const annotations: Record<string, string> = {
    [AI_ASSET_VERSION_ANNOTATION]: classified.normalized,
    [AI_ASSET_VERSION_SCHEME_ANNOTATION]: classified.scheme,
  };
  if (
    classified.cleaned !== '' &&
    classified.cleaned !== classified.normalized
  ) {
    annotations[AI_ASSET_VERSION_ORIGINAL_ANNOTATION] = classified.cleaned;
  }
  return annotations;
}

/** @internal */
function compareBigInt(a: bigint, b: bigint): -1 | 0 | 1 {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** @internal */
function comparePrereleaseIdentifier(a: string, b: string): -1 | 0 | 1 {
  const aNumeric = /^\d+$/.test(a);
  const bNumeric = /^\d+$/.test(b);
  if (aNumeric && bNumeric) {
    return compareBigInt(BigInt(a), BigInt(b));
  }
  if (aNumeric !== bNumeric) {
    return aNumeric ? -1 : 1;
  }
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** @internal */
function compareSemver(a: ParsedSemver, b: ParsedSemver): -1 | 0 | 1 {
  const core =
    compareBigInt(a.major, b.major) ||
    compareBigInt(a.minor, b.minor) ||
    compareBigInt(a.patch, b.patch);
  if (core !== 0) {
    return core;
  }
  if (a.prerelease.length === 0 || b.prerelease.length === 0) {
    if (a.prerelease.length === b.prerelease.length) return 0;
    return a.prerelease.length === 0 ? 1 : -1;
  }
  const length = Math.min(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < length; i++) {
    const result = comparePrereleaseIdentifier(
      a.prerelease[i],
      b.prerelease[i],
    );
    if (result !== 0) {
      return result;
    }
  }
  return compareBigInt(
    BigInt(a.prerelease.length),
    BigInt(b.prerelease.length),
  );
}

/** @internal */
function classifyOperand(
  input: AIAssetVersionInput,
): ClassifiedVersion | undefined {
  if (!input || typeof input.rawVersion !== 'string') {
    return undefined;
  }
  let options: VersionSourceOptions;
  try {
    options = parseVersionSourceOptions(input.sourceOptions);
  } catch {
    return undefined;
  }
  const classified = classifyVersionToken(input.rawVersion, options);
  return classified.scheme === input.scheme ? classified : undefined;
}

/**
 * Compare two version operands within one scheme.
 *
 * Each operand is cleaned (surrounding whitespace, exactly one leading
 * lowercase `v` for SemVer) and validated against its own declared scheme and
 * source options. Valid `semver` operands compare by SemVer precedence (build
 * metadata ignored); valid `date` operands compare their interpreted calendar
 * dates, even when declared in different formats.
 *
 * Returns `undefined` — never `0` — when no ordering exists: absent or invalid
 * tokens, a declared scheme inconsistent with the token, a missing date
 * format, different schemes, or the unordered schemes `semver-like`,
 * `commit`, `digest`, `opaque` and `unknown`. There is no cross-scheme or
 * fallback-string ordering; compare source tokens, not normalized values.
 *
 * @param a - First operand with its own scheme and source context.
 * @param b - Second operand with its own scheme and source context.
 * @returns `-1`, `0` or `1` when `a` precedes, equals or follows `b`;
 *   otherwise `undefined`.
 * @public
 */
export function compareVersions(
  a: AIAssetVersionInput,
  b: AIAssetVersionInput,
): -1 | 0 | 1 | undefined {
  const left = classifyOperand(a);
  const right = classifyOperand(b);
  if (!left || !right || left.scheme !== right.scheme) {
    return undefined;
  }
  if (left.scheme === 'semver' && left.semver && right.semver) {
    return compareSemver(left.semver, right.semver);
  }
  if (left.scheme === 'date' && left.dateKey && right.dateKey) {
    if (left.dateKey < right.dateKey) return -1;
    return left.dateKey > right.dateKey ? 1 : 0;
  }
  return undefined;
}
