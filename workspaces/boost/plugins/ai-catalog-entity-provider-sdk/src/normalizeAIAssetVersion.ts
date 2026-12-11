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

import { escapeDiagnosticValue } from './escapeDiagnosticValue';
import {
  classifyVersionToken,
  parseVersionSourceOptions,
  UNKNOWN_NORMALIZED_VERSION,
  type ClassifiedVersion,
  type VersionSourceOptions,
} from './versionScheme';

/** @internal */
function describeFallback(
  sourceVersion: string | undefined,
  classified: ClassifiedVersion,
): string {
  if (classified.scheme === 'unknown') {
    return 'Missing or blank version';
  }
  const token = `'${escapeDiagnosticValue(String(sourceVersion))}'`;
  if (classified.scheme === 'semver-like') {
    return `Semver-like version ${token} has no SemVer conversion`;
  }
  return `Unrecognized version format ${token}`;
}

/**
 * Normalize an AI asset version token to its target semver-compatible
 * display value.
 *
 * Surrounding whitespace is trimmed, the token is classified as by
 * {@link classifyVersionScheme}, and the normalized value is the
 * `rhdh.io/ai-asset-version` value produced by
 * {@link buildVersionAnnotations} for the same input and source context:
 *
 * | Scheme | Normalized value |
 * | --- | --- |
 * | `semver` | Token unchanged, including prerelease/build metadata; one leading lowercase `v` removed. |
 * | `semver-like` | Two canonical numeric segments get `.0` appended (`2.1` → `2.1.0`); otherwise `0.0.0-unknown`. |
 * | `date` | `0.0.0-YYYYMMDD` of the date interpreted in the declared `dateFormat`. |
 * | `commit` | `0.0.0-<full 40-character hash>`. |
 * | `digest` | `0.0.0-digest.<first 12 lowercase hex>`. |
 * | `opaque` | `0.0.0-unknown`. |
 * | `unknown` (absent, empty, whitespace-only) | `0.0.0-unknown`. |
 *
 * Date-shaped tokens are interpreted only with an explicit
 * `sourceOptions.dateFormat`; without it, or for an invalid calendar date,
 * they are `opaque`. Short (7–12 character) hex and bare digests are
 * `opaque`; there is no short-hash rule.
 *
 * Whenever a token of scheme `semver-like`, `opaque` or `unknown` falls back
 * to `0.0.0-unknown`, a warning that includes `entityRef` (when given) is
 * passed to `warn`. A valid SemVer token such as `0.0.0-unknown` passes through
 * without a warning.
 *
 * The result is a lossy display value: it establishes no source identity,
 * revision uniqueness, integrity or equality, and must not replace provider
 * identity inputs or full artifact digests. Pass the actual source token or
 * `undefined` rather than a pre-filled fallback, and use
 * {@link buildVersionAnnotations} when the scheme and original must also be
 * published.
 *
 * SDK 3.0 replaced the v2 rules of this function with this target table; see
 * the package README migration guide for changed outputs.
 *
 * @param sourceVersion - The actual source version token, or `undefined`
 *   when the source has none.
 * @param options - Optional configuration: `entityRef` for warning context,
 *   `warn` callback (defaults to `console.warn`) and `sourceOptions`, the same
 *   {@link VersionSourceOptions} passed to {@link buildVersionAnnotations}.
 * @returns The target normalized version string.
 * @throws Error if `options.sourceOptions` is not a valid
 *   {@link VersionSourceOptions}.
 *
 * @public
 */
export function normalizeAIAssetVersion(
  sourceVersion: string | undefined,
  options?: {
    entityRef?: string;
    warn?: (message: string) => void;
    sourceOptions?: VersionSourceOptions;
  },
): string {
  const classified = classifyVersionToken(
    sourceVersion,
    parseVersionSourceOptions(options?.sourceOptions),
  );

  if (
    classified.normalized === UNKNOWN_NORMALIZED_VERSION &&
    classified.scheme !== 'semver'
  ) {
    const warn = options?.warn ?? console.warn;
    const entityCtx = options?.entityRef
      ? ` for entity ${options.entityRef}`
      : '';
    warn(
      `${describeFallback(sourceVersion, classified)}${entityCtx}. Normalized to ${UNKNOWN_NORMALIZED_VERSION}`,
    );
  }

  return classified.normalized;
}
