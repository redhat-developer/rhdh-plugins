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

import type { TranslationFunction } from '@backstage/core-plugin-api/alpha';

import { adoptionInsightsTranslationRef } from '../translations';

type AdoptionInsightsTranslator = TranslationFunction<
  typeof adoptionInsightsTranslationRef.T
>;

type UntypedTranslation = (
  key: string,
  options?: Record<string, string>,
) => string;

/**
 * Looks up a message whose key or interpolation values are only known at
 * runtime. Preformatted counts stay strings; plural `count` on `t()` is a number.
 */
export function translateDynamic(
  t: AdoptionInsightsTranslator,
  key: string,
  options?: Record<string, string>,
): string {
  return (t as unknown as UntypedTranslation)(key, options);
}
