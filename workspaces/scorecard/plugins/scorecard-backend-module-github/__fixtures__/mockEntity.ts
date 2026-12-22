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

import type { Entity } from '@backstage/catalog-model';
import { GITHUB_PROJECT_ANNOTATION } from '../src/github/constants';

export type MockEntityOptions = {
  name?: string;
  /**
   * Defaults to `github.com/project-slug: org/orgRepo`.
   * Pass `null` to omit annotations entirely.
   */
  annotations?: Record<string, string> | null;
};

export function mockEntity(options: MockEntityOptions = {}): Entity {
  const name = options.name ?? 'test-component';
  const annotations =
    options.annotations === null
      ? undefined
      : options.annotations ?? {
          [GITHUB_PROJECT_ANNOTATION]: 'org/orgRepo',
        };

  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name,
      ...(annotations !== undefined ? { annotations } : {}),
    },
  };
}
