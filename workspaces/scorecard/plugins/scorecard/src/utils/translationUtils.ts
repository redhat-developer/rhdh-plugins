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

import { TranslationFunction } from '@backstage/core-plugin-api/alpha';
import { scorecardTranslationRef } from '../translations';

type ScorecardTranslationFunction = TranslationFunction<
  typeof scorecardTranslationRef.T
>;

type UntypedTranslation = (
  key: string,
  options?: Record<string, string>,
) => string;

/**
 * Looks up a message by a runtime key. Unknown keys come back unchanged,
 * which is how missing translations are detected.
 */
export function translateDynamic(
  t: ScorecardTranslationFunction,
  key: string,
  options?: Record<string, string>,
): string {
  return (t as unknown as UntypedTranslation)(key, options);
}

/**
 * Resolves a metric's translated title or description using a cascading lookup:
 *
 * 1. Exact key: metric.<metricId>.<field> (e.g. metric.github.openPRs.title)
 * 2. Template key: metric.<provider>.<field> with name = <rest of metricId>
 *    The first dot-separated segment is always the provider/namespace.
 *    E.g. filecheck.codeowners -> metric.filecheck.title with name = codeowners
 * 3. Falls back to `fallback` when provided, otherwise returns the raw
 *    translation key.
 */
export function resolveMetricTranslation(
  t: ScorecardTranslationFunction,
  metricId: string,
  field: 'title' | 'description',
  fallback?: string,
): string {
  const key = `metric.${metricId}.${field}`;
  const translated = translateDynamic(t, key);
  if (translated !== key) return translated;

  const dotIndex = metricId.indexOf('.');
  if (dotIndex !== -1) {
    const base = metricId.slice(0, dotIndex);
    const name = metricId.slice(dotIndex + 1);
    const templateKey = `metric.${base}.${field}`;
    const templateTranslated = translateDynamic(t, templateKey, { name });
    if (templateTranslated !== templateKey) return templateTranslated;
  }

  return fallback ?? translated;
}

/**
 * Gets a translated text with a fallback.
 * @param t - The translation function.
 * @param translationKey - The translation key.
 * @param fallbackText - The fallback text.
 * @returns The translated text.
 */
export function getTranslatedTextWithFallback(
  t: ScorecardTranslationFunction,
  translationKey: string | undefined,
  fallbackText: string | undefined,
): string | undefined {
  if (!translationKey) return fallbackText;

  const translated = translateDynamic(t, translationKey);
  return translated !== translationKey ? translated : fallbackText;
}

/**
 * Extracts the plugin name from a metric ID.
 * The plugin name is the first segment of the metric ID.
 * E.g. filecheck.codeowners -> Filecheck
 *      github.openPrs -> Github
 *      gitlab.openIssues -> Gitlab
 *      sonarqube.codeSmells -> Sonarqube
 *      etc.
 * @param metricId - The metric ID.
 * @param fallback - The fallback value if the metric ID is undefined.
 * @returns The plugin name.
 */
export function extractPluginName(
  metricId: string | undefined,
  fallback: string,
): string {
  if (!metricId) return fallback;
  const prefix = metricId.split(/[.:]/)[0] ?? metricId;
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}
