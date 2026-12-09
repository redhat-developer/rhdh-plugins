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
  validateAIAssetMetadata,
  type AIAssetMetadataValidationOptions,
} from './validateAIAssetMetadata';
import {
  buildVersionAnnotations,
  type VersionSourceOptions,
} from './versionScheme';
import { validateAIAssetEntity } from './validateAIAssetEntity';
import { AIAssetValidator } from './AIAssetValidator';

const SOURCE_REF = 'location:default/ai-source-oci-quay-prod';

function asset(
  versionAnnotations: Record<string, string>,
  overrides: Record<string, string | undefined> = {},
): Entity {
  const annotations: Record<string, string> = {
    'rhdh.io/ai-asset-category': 'skill',
    'rhdh.io/ai-asset-source': SOURCE_REF,
    ...versionAnnotations,
  };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete annotations[key];
    } else {
      annotations[key] = value;
    }
  }
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'AiResource',
    metadata: { name: 'my-skill', namespace: 'team-a', annotations },
    spec: { type: 'skill' },
  };
}

function options(
  sourceOptions?: VersionSourceOptions,
): AIAssetMetadataValidationOptions & { warn: jest.Mock } {
  return { sourceOptions, warn: jest.fn() };
}

describe('validateAIAssetMetadata', () => {
  it.each<[string | undefined, VersionSourceOptions | undefined]>([
    ['1.2.3', undefined],
    ['v1.2.3', undefined],
    ['2.1', undefined],
    ['10.3.4.2', undefined],
    ['20260708', { dateFormat: 'YYYYMMDD' }],
    ['2026-13-01', { dateFormat: 'YYYY-DD-MM' }],
    ['a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2', undefined],
    [`sha256:${'0123456789abcdef'.repeat(4)}`, undefined],
    ['latest', undefined],
    [undefined, undefined],
  ])('accepts builder output for %j', (raw, sourceOptions) => {
    const opts = options(sourceOptions);
    expect(() =>
      validateAIAssetMetadata(
        asset(buildVersionAnnotations(raw, sourceOptions)),
        opts,
      ),
    ).not.toThrow();
    expect(opts.warn).not.toHaveBeenCalled();
  });

  it('shares the declared date context with the builder', () => {
    const sourceOptions: VersionSourceOptions = { dateFormat: 'YYYY-DD-MM' };
    const annotations = buildVersionAnnotations('2026-01-02', sourceOptions);
    expect(annotations['rhdh.io/ai-asset-version']).toBe('0.0.0-20260201');
    expect(() =>
      validateAIAssetMetadata(asset(annotations), options(sourceOptions)),
    ).not.toThrow();
  });

  it('rejects a different date interpretation', () => {
    const annotations = buildVersionAnnotations('2026-01-02', {
      dateFormat: 'YYYY-DD-MM',
    });
    expect(() =>
      validateAIAssetMetadata(
        asset(annotations),
        options({ dateFormat: 'YYYY-MM-DD' }),
      ),
    ).toThrow(/inconsistent version formation/);
  });

  it('requires date context for date metadata', () => {
    const annotations = buildVersionAnnotations('2026-01-02', {
      dateFormat: 'YYYY-DD-MM',
    });
    expect(() =>
      validateAIAssetMetadata(asset(annotations), options()),
    ).toThrow(/missing date context/);
  });

  it('requires a warn callback', () => {
    const entity = asset(buildVersionAnnotations('1.2.3'));
    expect(() =>
      validateAIAssetMetadata(
        entity,
        {} as unknown as AIAssetMetadataValidationOptions,
      ),
    ).toThrow(/Invalid AIAssetMetadataValidationOptions/);
    expect(() =>
      validateAIAssetMetadata(
        entity,
        undefined as unknown as AIAssetMetadataValidationOptions,
      ),
    ).toThrow(/Invalid AIAssetMetadataValidationOptions/);
    expect(() =>
      validateAIAssetMetadata(entity, {
        warn: 'nope',
      } as unknown as AIAssetMetadataValidationOptions),
    ).toThrow(/Invalid AIAssetMetadataValidationOptions/);
  });

  it('rejects invalid source options', () => {
    expect(() =>
      validateAIAssetMetadata(asset(buildVersionAnnotations('1.2.3')), {
        warn: jest.fn(),
        sourceOptions: {
          dateFormat: 'MM/DD',
        } as unknown as VersionSourceOptions,
      }),
    ).toThrow(/Invalid VersionSourceOptions/);
  });

  it.each([
    ['oci/quay-prod'],
    ['ogx'],
    ['location:ai-source-oci-quay-prod'],
    ['component:default/ai-source'],
    ['Location:default/ai-source'],
    ['location:default/AI-Source'],
    ['https://user:secret@registry.example.com/v2'],
  ])('rejects non-canonical source %s without echoing it', source => {
    let message = '';
    try {
      validateAIAssetMetadata(
        asset(buildVersionAnnotations('1.2.3'), {
          'rhdh.io/ai-asset-source': source,
        }),
        options(),
      );
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(
      /invalid rhdh\.io\/ai-asset-source source reference/,
    );
    expect(message).not.toContain(source);
    expect(message).not.toContain('secret');
  });

  it('accepts a source Location in another namespace', () => {
    expect(() =>
      validateAIAssetMetadata(
        asset(buildVersionAnnotations('1.2.3'), {
          'rhdh.io/ai-asset-source': 'location:sources/ai-source-quay',
        }),
        options(),
      ),
    ).not.toThrow();
  });

  it('requires the scheme annotation', () => {
    expect(() =>
      validateAIAssetMetadata(
        asset(buildVersionAnnotations('1.2.3'), {
          'rhdh.io/ai-asset-version-scheme': undefined,
        }),
        options(),
      ),
    ).toThrow(/missing rhdh\.io\/ai-asset-version-scheme/);
  });

  it('reports an original without a scheme', () => {
    expect(() =>
      validateAIAssetMetadata(
        asset(buildVersionAnnotations('v1.2.3'), {
          'rhdh.io/ai-asset-version-scheme': undefined,
        }),
        options(),
      ),
    ).toThrow(/ai-asset-version-original requires a scheme/);
  });

  it.each([
    [
      'missing category',
      { 'rhdh.io/ai-asset-category': undefined },
      /missing rhdh\.io\/ai-asset-category/,
    ],
    [
      'invalid category',
      { 'rhdh.io/ai-asset-category': 'skill-bundle' },
      /invalid rhdh\.io\/ai-asset-category value 'skill-bundle'/,
    ],
    [
      'missing version',
      { 'rhdh.io/ai-asset-version': undefined },
      /missing rhdh\.io\/ai-asset-version annotation/,
    ],
    [
      'blank version',
      { 'rhdh.io/ai-asset-version': '  ' },
      /missing rhdh\.io\/ai-asset-version annotation/,
    ],
    [
      'missing source',
      { 'rhdh.io/ai-asset-source': undefined },
      /missing rhdh\.io\/ai-asset-source/,
    ],
  ])('rejects %s', (_label, overrides, pattern) => {
    expect(() =>
      validateAIAssetMetadata(
        asset(buildVersionAnnotations('1.2.3'), overrides),
        options(),
      ),
    ).toThrow(pattern);
  });

  it.each([
    [
      'opaque without original',
      {
        'rhdh.io/ai-asset-version': '0.0.0-unknown',
        'rhdh.io/ai-asset-version-scheme': 'opaque',
      },
    ],
    [
      'scheme mismatch',
      {
        'rhdh.io/ai-asset-version': '1.2.3',
        'rhdh.io/ai-asset-version-scheme': 'date',
      },
    ],
    [
      'unrepaired version',
      {
        'rhdh.io/ai-asset-version': '1.2',
        'rhdh.io/ai-asset-version-scheme': 'semver-like',
        'rhdh.io/ai-asset-version-original': '1.2.0',
      },
    ],
    [
      'redundant original',
      {
        'rhdh.io/ai-asset-version': '1.2.3',
        'rhdh.io/ai-asset-version-scheme': 'semver',
        'rhdh.io/ai-asset-version-original': '1.2.3',
      },
    ],
    [
      'untrimmed original',
      {
        'rhdh.io/ai-asset-version': '1.2.3',
        'rhdh.io/ai-asset-version-scheme': 'semver',
        'rhdh.io/ai-asset-version-original': ' v1.2.3',
      },
    ],
    [
      'unknown with original',
      {
        'rhdh.io/ai-asset-version': '0.0.0-unknown',
        'rhdh.io/ai-asset-version-scheme': 'unknown',
        'rhdh.io/ai-asset-version-original': 'latest',
      },
    ],
    [
      'unknown with declared version',
      {
        'rhdh.io/ai-asset-version': '1.2.3',
        'rhdh.io/ai-asset-version-scheme': 'unknown',
      },
    ],
    [
      'truncated digest original',
      {
        'rhdh.io/ai-asset-version': '0.0.0-digest.0123456789ab',
        'rhdh.io/ai-asset-version-scheme': 'digest',
        'rhdh.io/ai-asset-version-original': 'sha256:0123456789ab',
      },
    ],
  ])(
    'rejects inconsistent version metadata: %s',
    (_label, versionAnnotations) => {
      expect(() =>
        validateAIAssetMetadata(asset(versionAnnotations), options()),
      ).toThrow(/Invalid AI asset metadata/);
    },
  );

  it('preserves an unfamiliar external scheme with a warning', () => {
    const versionAnnotations = {
      'rhdh.io/ai-asset-version': '0.0.0-unknown',
      'rhdh.io/ai-asset-version-scheme': 'custom-v1',
      'rhdh.io/ai-asset-version-original': 'release-42',
    };
    const entity = asset(versionAnnotations);
    const before = JSON.stringify(entity);
    const opts = options();
    expect(() => validateAIAssetMetadata(entity, opts)).not.toThrow();
    expect(opts.warn).toHaveBeenCalledTimes(1);
    expect(opts.warn.mock.calls[0][0]).toContain(
      "entityRef 'airesource:team-a/my-skill'",
    );
    expect(opts.warn.mock.calls[0][0]).toContain(
      "unfamiliar rhdh.io/ai-asset-version-scheme 'custom-v1'",
    );
    expect(JSON.stringify(entity)).toBe(before);
  });

  it('does not let a warning bypass required annotations', () => {
    const opts = options();
    expect(() =>
      validateAIAssetMetadata(
        asset(
          {
            'rhdh.io/ai-asset-version': '0.0.0-unknown',
            'rhdh.io/ai-asset-version-scheme': 'custom-v1',
          },
          { 'rhdh.io/ai-asset-category': undefined },
        ),
        opts,
      ),
    ).toThrow(/missing rhdh\.io\/ai-asset-category/);
    expect(opts.warn).not.toHaveBeenCalled();
  });

  it('includes entity identity in diagnostics without other entity content', () => {
    const entity = asset(buildVersionAnnotations('1.2.3'), {
      'rhdh.io/ai-asset-category': undefined,
    });
    entity.metadata.description = 'token=abc123';
    let message = '';
    try {
      validateAIAssetMetadata(entity, options());
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("entityRef 'airesource:team-a/my-skill'");
    expect(message).toContain("kind 'AiResource'");
    expect(message).toContain("spec.type 'skill'");
    expect(message).not.toContain('abc123');
  });

  it('does not fabricate an entity reference when identity is missing', () => {
    const entity = asset(buildVersionAnnotations('1.2.3'), {
      'rhdh.io/ai-asset-category': undefined,
    });
    delete (entity.metadata as { name?: string }).name;
    expect(() => validateAIAssetMetadata(entity, options())).toThrow(
      /^Invalid AI asset metadata \(kind 'AiResource', spec\.type 'skill'\): missing/,
    );
  });

  it('keeps processor and provider-loop validation entity-scoped', async () => {
    const entities = Array.from({ length: 10 }, (_, i) => {
      const e = asset(buildVersionAnnotations(`1.0.${i}`));
      e.metadata.name = `skill-${i}`;
      return e;
    });
    delete entities[3].metadata.annotations!['rhdh.io/ai-asset-version-scheme'];

    // Processor: one call per entity; only the invalid call rejects.
    const processor = new AIAssetValidator();
    const processorResults = await Promise.allSettled(
      entities.map(e => processor.validateEntityKind(e)),
    );
    expect(processorResults.every(r => r.status === 'fulfilled')).toBe(true);

    // Provider loop: target validation omits only the invalid record.
    const opts = options();
    const emitted: string[] = [];
    const rejected: string[] = [];
    for (const e of entities) {
      try {
        validateAIAssetMetadata(e, opts);
        emitted.push(e.metadata.name);
      } catch (error) {
        rejected.push((error as Error).message);
      }
    }
    expect(emitted).toHaveLength(9);
    expect(emitted).not.toContain('skill-3');
    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toContain("entityRef 'airesource:team-a/skill-3'");
    expect(rejected[0]).toContain('missing rhdh.io/ai-asset-version-scheme');

    // Legacy processor rejects only its own invalid entity.
    delete entities[5].metadata.annotations!['rhdh.io/ai-asset-category'];
    const legacyResults = await Promise.allSettled(
      entities.map(e => processor.validateEntityKind(e)),
    );
    expect(legacyResults.filter(r => r.status === 'rejected')).toHaveLength(1);
    expect(legacyResults[5].status).toBe('rejected');
  });

  it('leaves legacy validation defaults unchanged in a mixed catalog', async () => {
    // Legacy entity: legacy source label and no scheme annotation.
    const legacy = asset(
      { 'rhdh.io/ai-asset-version': '1.0.0' },
      { 'rhdh.io/ai-asset-source': 'oci/quay-prod' },
    );
    expect(() => validateAIAssetEntity(legacy)).not.toThrow();
    await expect(
      new AIAssetValidator().validateEntityKind(legacy),
    ).resolves.toBe(false);
    expect(() => validateAIAssetMetadata(legacy, options())).toThrow(
      /source reference/,
    );

    // Target entity passes both paths.
    const target = asset(buildVersionAnnotations('v2.0.0'));
    expect(() => validateAIAssetEntity(target)).not.toThrow();
    await expect(
      new AIAssetValidator().validateEntityKind(target),
    ).resolves.toBe(false);
    expect(() => validateAIAssetMetadata(target, options())).not.toThrow();
  });
});
