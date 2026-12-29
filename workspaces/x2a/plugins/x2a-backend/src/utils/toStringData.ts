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

/**
 * Converts scalar configuration values to environment-variable strings.
 * Null and undefined values are omitted. Non-finite numbers and unsafe integers
 * are rejected before stringification can hide invalid or rounded values.
 */
export function toStringData(
  values: Record<string, unknown>,
  valueDescription = 'Secret value',
): Record<string, string> {
  const entries: [string, string][] = [];
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (typeof value === 'string') {
      entries.push([key, value]);
      continue;
    }
    if (typeof value === 'boolean') {
      entries.push([key, String(value)]);
      continue;
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        throw new Error(`${valueDescription} "${key}" must be a finite number`);
      }
      if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
        throw new Error(
          `${valueDescription} "${key}" is an integer outside the safe range. Quote it in app-config so the digits are preserved.`,
        );
      }
      entries.push([key, String(value)]);
      continue;
    }
    throw new Error(
      `${valueDescription} "${key}" must be a string, number, or boolean`,
    );
  }
  return Object.fromEntries(entries);
}
