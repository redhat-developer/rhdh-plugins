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

import {
  resolveEntityFieldPath,
  tokenizeFieldPath,
} from './resolveEntityFieldPath';

describe('resolveEntityFieldPath', () => {
  const entity = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'svc',
      description: 'A service',
      annotations: {
        'example.com/security-tier': 'high',
        simple: 'yes',
      },
      tags: ['a', 'b'],
    },
    spec: {
      type: 'service',
    },
  } as Entity;

  it('tokenizes dotted and bracket paths', () => {
    expect(
      tokenizeFieldPath("metadata.annotations['example.com/security-tier']"),
    ).toEqual(['metadata', 'annotations', 'example.com/security-tier']);
    expect(tokenizeFieldPath('metadata.annotations.simple')).toEqual([
      'metadata',
      'annotations',
      'simple',
    ]);
  });

  it('resolves nested fields and annotations', () => {
    expect(resolveEntityFieldPath(entity, 'metadata.description')).toBe(
      'A service',
    );
    expect(resolveEntityFieldPath(entity, 'spec.type')).toBe('service');
    expect(
      resolveEntityFieldPath(
        entity,
        "metadata.annotations['example.com/security-tier']",
      ),
    ).toBe('high');
    expect(resolveEntityFieldPath(entity, 'metadata.annotations.simple')).toBe(
      'yes',
    );
  });

  it('joins arrays and returns undefined for missing paths', () => {
    expect(resolveEntityFieldPath(entity, 'metadata.tags')).toBe('a, b');
    expect(resolveEntityFieldPath(entity, 'metadata.annotations.missing')).toBe(
      undefined,
    );
  });
});
