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

export type BuilderErrorOption = { id: string; label: string };

/** Synthetic id prefix for a custom (non-HTTP) error name option. */
const CUSTOM_ERROR_PREFIX = 'custom:';

export const customErrorOptionId = (name: string): string =>
  `${CUSTOM_ERROR_PREFIX}${name}`;

export const isCustomErrorOption = (key: string): boolean =>
  key.startsWith(CUSTOM_ERROR_PREFIX);

export const customErrorNameFromOption = (key: string): string =>
  key.slice(CUSTOM_ERROR_PREFIX.length);

/**
 * Append a custom error name as its own option. The HTTP options (including
 * `Any error (.*)`) stay untouched, so both remain selectable.
 */
export const withCustomErrorOption = (
  options: BuilderErrorOption[],
  name: string | undefined,
): BuilderErrorOption[] =>
  name ? [...options, { id: customErrorOptionId(name), label: name }] : options;

/** Selected option for a row: a custom name wins over the HTTP code. */
export const selectedErrorOptionId = (
  errorType: string,
  name: string | undefined,
): string => (name ? customErrorOptionId(name) : errorType);
