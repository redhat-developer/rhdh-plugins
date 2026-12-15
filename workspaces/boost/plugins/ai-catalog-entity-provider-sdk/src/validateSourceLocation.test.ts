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
import { validateSourceLocation } from './validateSourceLocation';
import { AIAssetValidator } from './AIAssetValidator';

function sourceLocation(
  overrides: {
    sourceRef?: string | null;
    namespace?: string;
    spec?: unknown;
    extraAnnotations?: Record<string, string>;
  } = {},
): Entity {
  const namespace = overrides.namespace ?? 'sources';
  const annotations: Record<string, string> = {
    'backstage.io/managed-by-location': 'url:https://registry.example.com',
    'backstage.io/managed-by-origin-location':
      'url:https://registry.example.com',
    ...overrides.extraAnnotations,
  };
  if (overrides.sourceRef !== null) {
    annotations['rhdh.io/ai-source-ref'] =
      overrides.sourceRef ?? `location:${namespace}/ai-source-oci-quay-prod`;
  }
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Location',
    metadata: { name: 'ai-source-oci-quay-prod', namespace, annotations },
    spec: ('spec' in overrides ? overrides.spec : {}) as Entity['spec'],
  };
}

describe('validateSourceLocation', () => {
  it('has a void/throw public signature', () => {
    const result: void = validateSourceLocation(sourceLocation());
    expect(result).toBeUndefined();
  });

  it('accepts a passive Location with its canonical self reference', () => {
    expect(() => validateSourceLocation(sourceLocation())).not.toThrow();
  });

  it('uses the default namespace when none is set', () => {
    const entity = sourceLocation({
      sourceRef: 'location:default/ai-source-oci-quay-prod',
    });
    delete entity.metadata.namespace;
    expect(() => validateSourceLocation(entity)).not.toThrow();
  });

  it('does not require AI asset annotations', () => {
    const entity = sourceLocation();
    expect(
      Object.keys(entity.metadata.annotations ?? {}).some(key =>
        key.startsWith('rhdh.io/ai-asset-'),
      ),
    ).toBe(false);
    expect(() => validateSourceLocation(entity)).not.toThrow();
  });

  it.each([
    ['another Location', 'location:sources/other-source'],
    ['another namespace', 'location:default/ai-source-oci-quay-prod'],
    ['a non-canonical form', 'Location:sources/ai-source-oci-quay-prod'],
    ['a missing namespace', 'location:ai-source-oci-quay-prod'],
    ['surrounding whitespace', ' location:sources/ai-source-oci-quay-prod '],
  ])('rejects a source ref for %s', (_label, sourceRef) => {
    expect(() => validateSourceLocation(sourceLocation({ sourceRef }))).toThrow(
      /mismatched rhdh\.io\/ai-source-ref annotation.*location:sources\/ai-source-oci-quay-prod/,
    );
  });

  it('rejects a missing or blank source ref', () => {
    expect(() =>
      validateSourceLocation(sourceLocation({ sourceRef: null })),
    ).toThrow(/invalid or missing rhdh\.io\/ai-source-ref/);
    expect(() =>
      validateSourceLocation(sourceLocation({ sourceRef: '  ' })),
    ).toThrow(/invalid or missing rhdh\.io\/ai-source-ref/);
  });

  it.each([null, '', ' ', 'location:sources/another-source'])(
    'uses the passive source diagnostic prefix for invalid source ref %s',
    sourceRef => {
      expect(() =>
        validateSourceLocation(sourceLocation({ sourceRef })),
      ).toThrow(/^Invalid passive source Location .*rhdh\.io\/ai-source-ref/);
    },
  );

  it.each(['name\nforged\u001b[31m', 'name\r\u0085\u2028\u2029'])(
    'escapes identity control characters throughout mismatch diagnostics',
    name => {
      const entity = sourceLocation({ sourceRef: 'location:sources/other' });
      entity.metadata.name = name;
      expect(() => validateSourceLocation(entity)).toThrow(
        expect.objectContaining({
          message: expect.not.stringMatching(
            // eslint-disable-next-line no-control-regex -- Assert that raw controls cannot reach operator logs.
            /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/,
          ),
        }),
      );
    },
  );

  it.each(['target', 'targets', 'type'])(
    'rejects the active reader field spec.%s',
    field => {
      expect(() =>
        validateSourceLocation(
          sourceLocation({ spec: { [field]: field === 'targets' ? [] : 'x' } }),
        ),
      ).toThrow(new RegExp(`spec\\.${field} is an active reader field`));
    },
  );

  it.each([
    ['missing', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'url'],
  ])('rejects a spec that is %s', (_label, spec) => {
    expect(() => validateSourceLocation(sourceLocation({ spec }))).toThrow(
      /spec must be an object/,
    );
  });

  it('rejects non-Location entities', () => {
    const entity = { ...sourceLocation(), kind: 'Component' };
    expect(() => validateSourceLocation(entity)).toThrow(
      /kind must be Location/,
    );
  });
});

describe('AIAssetValidator passive source Location routing', () => {
  const validator = new AIAssetValidator();

  it('routes a passive source Location to dedicated validation', async () => {
    await expect(validator.validateEntityKind(sourceLocation())).resolves.toBe(
      false,
    );
  });

  it('rejects invalid passive source Locations through the processor', async () => {
    await expect(
      validator.validateEntityKind(
        sourceLocation({ sourceRef: 'location:sources/other' }),
      ),
    ).rejects.toThrow(/mismatched rhdh\.io\/ai-source-ref/);
    await expect(
      validator.validateEntityKind(
        sourceLocation({
          spec: { target: 'https://example.com/catalog.yaml' },
        }),
      ),
    ).rejects.toThrow(/spec\.target is an active reader field/);
  });

  it('does not apply AI asset validation to a source Location', async () => {
    // A stray asset annotation does not switch the Location to asset rules.
    await expect(
      validator.validateEntityKind(
        sourceLocation({
          extraAnnotations: { 'rhdh.io/ai-asset-category': 'skill' },
        }),
      ),
    ).resolves.toBe(false);
  });

  it('leaves ordinary Locations to standard processing', async () => {
    const ordinary: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Location',
      metadata: { name: 'ordinary' },
      spec: { type: 'url', target: 'https://example.com/catalog-info.yaml' },
    };
    await expect(validator.validateEntityKind(ordinary)).resolves.toBe(false);
  });

  it('keeps the source marker on non-Location kinds out of source validation', async () => {
    const component: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'c',
        annotations: { 'rhdh.io/ai-source-ref': 'location:default/x' },
      },
      spec: { type: 'service' },
    };
    await expect(validator.validateEntityKind(component)).resolves.toBe(false);
  });
});
