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

import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import {
  AI_ASSET_CATEGORIES,
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  AI_ASSET_VERSION_SCHEME_ANNOTATION,
  AIAssetCategorySchema,
} from './annotations';
import { describeEntity } from './describeEntity';
import { escapeDiagnosticValue } from './escapeDiagnosticValue';
import {
  classifyVersionToken,
  KNOWN_VERSION_SCHEMES,
  parseVersionSourceOptions,
  UNKNOWN_NORMALIZED_VERSION,
  type AIAssetVersionScheme,
  type VersionSourceOptions,
} from './versionScheme';

/**
 * Options for {@link validateAIAssetMetadata}.
 *
 * @public
 */
export interface AIAssetMetadataValidationOptions {
  /**
   * The same source context passed to {@link buildVersionAnnotations}.
   * Required for `date` scheme metadata.
   */
  sourceOptions?: VersionSourceOptions;
  /**
   * Receives recoverable warnings with entity context. Bind it to the
   * provider's Backstage logger, e.g. `msg => logger.warn(msg)`.
   */
  warn: (message: string) => void;
}

/** @internal */
const CANONICAL_LOCATION_REF_RE = /^location:([^:/]+)\/([^:/]+)$/;

/** @internal */
export function isCanonicalLocationRef(value: string): boolean {
  const match = CANONICAL_LOCATION_REF_RE.exec(value);
  if (!match) {
    return false;
  }
  return (
    stringifyEntityRef({
      kind: 'Location',
      namespace: match[1],
      name: match[2],
    }) === value
  );
}

/** @internal */
function formatDiagnosticValue(value: string | undefined): string {
  return value === undefined ? '(absent)' : `'${escapeDiagnosticValue(value)}'`;
}

/**
 * Validate the target AI asset metadata contract before a provider emits an
 * entity. This is an explicit opt-in for adopting providers; the legacy
 * {@link validateAIAssetEntity} and {@link AIAssetValidator} defaults are
 * unchanged.
 *
 * Checks, in order:
 *
 * - `options.warn` is a function and `options.sourceOptions` is valid.
 * - The required annotation trio: a supported category, a nonempty version and
 *   a source equal to a canonical full Location entity reference
 *   (`location:<namespace>/<name>`).
 * - `rhdh.io/ai-asset-version-scheme` is present (an original without a scheme
 *   is invalid) and any original is a nonempty cleaned token that differs from
 *   the version.
 * - For known schemes, the version, scheme and conditional original equal what
 *   {@link buildVersionAnnotations} produces from the original (or, when absent,
 *   the version) with the same source options. `date` requires
 *   `sourceOptions.dateFormat`; no format is guessed. Values are never repaired.
 * - An unfamiliar external scheme is preserved: `warn` is called and version
 *   formation is not recomputed.
 *
 * Kind-specific structural validation stays with the catalog's kind processors.
 * Diagnostics name the entity reference, kind and `spec.type` where available.
 * Version-formation errors and unfamiliar-scheme warnings can include escaped
 * version, original-version and scheme values. Source-reference values,
 * rejected category values and unrelated entity payloads are not included.
 *
 * @param entity - The AI asset entity to validate.
 * @param options - Source context and the required warning callback.
 * @throws Error if the options or the target metadata are invalid.
 * @public
 */
export function validateAIAssetMetadata(
  entity: Entity,
  options: AIAssetMetadataValidationOptions,
): void {
  const context = describeEntity(entity);
  if (
    typeof options !== 'object' ||
    options === null ||
    typeof options.warn !== 'function'
  ) {
    throw new Error(
      `Invalid AIAssetMetadataValidationOptions: a warn callback is required${context}`,
    );
  }
  let sourceOptions: VersionSourceOptions;
  try {
    sourceOptions = parseVersionSourceOptions(options.sourceOptions);
  } catch {
    throw new Error(
      `Invalid VersionSourceOptions${context}: dateFormat and ` +
        'digestAlgorithms must use supported values',
    );
  }
  const fail: (message: string) => never = message => {
    throw new Error(`Invalid AI asset metadata${context}: ${message}`);
  };

  const annotations = entity?.metadata?.annotations ?? {};

  const category = annotations[AI_ASSET_CATEGORY_ANNOTATION];
  if (!category) {
    fail(
      `missing ${AI_ASSET_CATEGORY_ANNOTATION} annotation. ` +
        `Allowed values: ${AI_ASSET_CATEGORIES.join(', ')}`,
    );
  }
  if (!AIAssetCategorySchema.safeParse(category).success) {
    fail(
      `invalid ${AI_ASSET_CATEGORY_ANNOTATION} value. ` +
        `Allowed: ${AI_ASSET_CATEGORIES.join(', ')}`,
    );
  }

  const version = annotations[AI_ASSET_VERSION_ANNOTATION];
  if (!version || version.trim() === '') {
    fail(`missing ${AI_ASSET_VERSION_ANNOTATION} annotation`);
  }

  const source = annotations[AI_ASSET_SOURCE_ANNOTATION];
  if (!source) {
    fail(`missing ${AI_ASSET_SOURCE_ANNOTATION} annotation`);
  }
  if (!isCanonicalLocationRef(source)) {
    fail(
      `invalid ${AI_ASSET_SOURCE_ANNOTATION} source reference: it must be ` +
        'the canonical full Location entity reference location:<namespace>/<name>',
    );
  }

  const scheme = annotations[AI_ASSET_VERSION_SCHEME_ANNOTATION];
  const original = annotations[AI_ASSET_VERSION_ORIGINAL_ANNOTATION];
  if (!scheme) {
    fail(
      original === undefined
        ? `missing ${AI_ASSET_VERSION_SCHEME_ANNOTATION} annotation`
        : `missing ${AI_ASSET_VERSION_SCHEME_ANNOTATION} annotation; ` +
            `${AI_ASSET_VERSION_ORIGINAL_ANNOTATION} requires a scheme`,
    );
  }
  if (
    original !== undefined &&
    (original === '' || original.trim() !== original || original === version)
  ) {
    fail(
      `invalid ${AI_ASSET_VERSION_ORIGINAL_ANNOTATION} ${formatDiagnosticValue(original)}: ` +
        'it must be a nonempty cleaned token that differs from the version',
    );
  }

  if (!KNOWN_VERSION_SCHEMES.includes(scheme as AIAssetVersionScheme)) {
    options.warn(
      `AI asset metadata${context} uses unfamiliar ` +
        `${AI_ASSET_VERSION_SCHEME_ANNOTATION} ${formatDiagnosticValue(scheme)}; ` +
        'it is preserved without version-formation checks',
    );
    return;
  }

  if (scheme === 'unknown') {
    if (version !== UNKNOWN_NORMALIZED_VERSION || original !== undefined) {
      fail(
        `inconsistent version formation: scheme 'unknown' requires version ` +
          `'${UNKNOWN_NORMALIZED_VERSION}' and no original`,
      );
    }
    return;
  }

  if (scheme === 'date' && !sourceOptions.dateFormat) {
    fail(
      "missing date context: scheme 'date' requires sourceOptions.dateFormat",
    );
  }

  const expected = classifyVersionToken(original ?? version, sourceOptions);
  const expectedOriginal =
    expected.cleaned !== expected.normalized ? expected.cleaned : undefined;
  if (
    expected.scheme !== scheme ||
    expected.normalized !== version ||
    expectedOriginal !== original
  ) {
    fail(
      `inconsistent version formation: expected version ` +
        `${formatDiagnosticValue(expected.normalized)}, scheme ${formatDiagnosticValue(expected.scheme)} and ` +
        `original ${formatDiagnosticValue(expectedOriginal)} but found version ${formatDiagnosticValue(version)}, ` +
        `scheme ${formatDiagnosticValue(scheme)} and original ${formatDiagnosticValue(original)}`,
    );
  }
}
