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
import { AIAssetValidator } from './AIAssetValidator';
import { validateAIAssetEntity } from './validateAIAssetEntity';
import {
  validateAIAssetMetadata,
  type AIAssetMetadataValidationOptions,
} from './validateAIAssetMetadata';

function asset(): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'AiResource',
    metadata: {
      name: 'test-asset',
      namespace: 'team-a',
      annotations: {
        'rhdh.io/ai-asset-category': 'agent',
        'rhdh.io/ai-asset-version': '1.2.3',
        'rhdh.io/ai-asset-version-scheme': 'semver',
        'rhdh.io/ai-asset-source': 'location:sources/agent-registry',
      },
    },
    spec: { type: 'agent' },
  };
}

const validators = [
  {
    name: 'legacy helper',
    validate: async (entity: Entity) => validateAIAssetEntity(entity),
  },
  {
    name: 'legacy processor',
    validate: async (entity: Entity) =>
      new AIAssetValidator().validateEntityKind(entity),
  },
  {
    name: 'target metadata helper',
    validate: async (entity: Entity) =>
      validateAIAssetMetadata(entity, { warn: () => {} }),
  },
];

describe.each(validators)('$name diagnostic context', ({ validate }) => {
  it.each([
    ['category', 'rhdh.io/ai-asset-category'],
    ['version', 'rhdh.io/ai-asset-version'],
    ['source', 'rhdh.io/ai-asset-source'],
  ])('identifies the entity when %s is missing', async (_label, annotation) => {
    const entity = asset();
    delete entity.metadata.annotations![annotation];

    await expect(validate(entity)).rejects.toThrow(
      "entityRef 'airesource:team-a/test-asset', kind 'AiResource', spec.type 'agent'",
    );
    await expect(validate(entity)).rejects.toThrow(annotation);
  });

  it('does not reflect rejected category tokens or unrelated source payloads', async () => {
    const entity = asset();
    entity.metadata.annotations!['rhdh.io/ai-asset-category'] =
      'SENSITIVE_CATEGORY_TOKEN';
    entity.metadata.annotations!['rhdh.io/ai-asset-source'] =
      'https://user:SENSITIVE_SOURCE_PASSWORD@registry.example.com';
    entity.metadata.annotations!['example.com/authorization'] =
      'SENSITIVE_AUTH_HEADER';
    entity.spec!.rawPayload = { credentials: 'SENSITIVE_RAW_PAYLOAD' };

    await expect(validate(entity)).rejects.toThrow('rhdh.io/ai-asset-category');
    await expect(validate(entity)).rejects.toThrow('agent, skill, rule');
    await expect(validate(entity)).rejects.toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('SENSITIVE_'),
      }),
    );
  });

  it('omits unknown entity references while keeping available kind and type', async () => {
    const entity = asset();
    entity.metadata.name = '';
    delete entity.metadata.annotations!['rhdh.io/ai-asset-version'];

    await expect(validate(entity)).rejects.toThrow(
      "kind 'AiResource', spec.type 'agent'",
    );
    await expect(validate(entity)).rejects.toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('entityRef'),
      }),
    );
  });

  it('does not fabricate a reference when kind and type are unavailable', async () => {
    const entity = asset();
    entity.kind = '';
    delete entity.spec;
    delete entity.metadata.annotations!['rhdh.io/ai-asset-version'];

    await expect(validate(entity)).rejects.toThrow(
      expect.objectContaining({
        message: expect.not.stringMatching(/entityRef|kind '|spec\.type/),
      }),
    );
  });

  it.each(['', 42, null])(
    'does not replace invalid supplied namespace %p with an invented reference',
    async namespace => {
      const entity = asset();
      Object.assign(entity.metadata, { namespace });
      delete entity.metadata.annotations!['rhdh.io/ai-asset-version'];

      await expect(validate(entity)).rejects.toThrow(
        expect.objectContaining({
          message: expect.not.stringContaining('entityRef'),
        }),
      );
      await expect(validate(entity)).rejects.toThrow("kind 'AiResource'");
    },
  );

  it('escapes bidirectional formatting characters in identity context', async () => {
    const characters = '\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069';
    const entity = asset();
    entity.metadata.name = `test-${characters}`;
    entity.spec!.type = `agent-${characters}`;
    delete entity.metadata.annotations!['rhdh.io/ai-asset-version'];

    for (const character of characters) {
      await expect(validate(entity)).rejects.toThrow(
        `\\u${character.charCodeAt(0).toString(16)}`,
      );
    }
    await expect(validate(entity)).rejects.toThrow(
      expect.objectContaining({
        message: expect.not.stringMatching(/[\u202a-\u202e\u2066-\u2069]/u),
      }),
    );
  });

  it('escapes control characters in the available identity fields', async () => {
    const entity = asset();
    entity.kind = 'AiResource\nFORGED';
    entity.metadata.name = 'test\u001b[31m';
    entity.metadata.namespace = 'team\t';
    entity.spec!.type = 'agent\u2028FORGED';
    delete entity.metadata.annotations!['rhdh.io/ai-asset-version'];

    await expect(validate(entity)).rejects.toThrow('\\u000a');
    await expect(validate(entity)).rejects.toThrow('\\u001b');
    await expect(validate(entity)).rejects.toThrow('\\u0009');
    await expect(validate(entity)).rejects.toThrow('\\u2028');
    await expect(validate(entity)).rejects.toThrow(
      expect.objectContaining({
        message: expect.not.stringMatching(
          // eslint-disable-next-line no-control-regex -- Raw controls must not enter validation diagnostics.
          /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/,
        ),
      }),
    );
  });
});

describe('target metadata options diagnostics', () => {
  it.each([
    {
      name: 'omitted options',
      options: undefined,
      failure: 'Invalid AIAssetMetadataValidationOptions',
    },
    {
      name: 'missing warning callback',
      options: { sourceOptions: { dateFormat: 'SENSITIVE_DATE_TOKEN' } },
      failure: 'Invalid AIAssetMetadataValidationOptions',
    },
    {
      name: 'non-function warning callback',
      options: { warn: 'SENSITIVE_WARN_TOKEN' },
      failure: 'Invalid AIAssetMetadataValidationOptions',
    },
    {
      name: 'unsupported date format',
      options: {
        warn: () => {},
        sourceOptions: { dateFormat: 'SENSITIVE_DATE_TOKEN' },
      },
      failure: 'Invalid VersionSourceOptions',
    },
    {
      name: 'unsupported digest algorithm',
      options: {
        warn: () => {},
        sourceOptions: { digestAlgorithms: ['SENSITIVE_DIGEST_TOKEN'] },
      },
      failure: 'Invalid VersionSourceOptions',
    },
  ])(
    'identifies the entity without reflecting $name',
    ({ options, failure }) => {
      const validate = () =>
        validateAIAssetMetadata(
          asset(),
          options as unknown as AIAssetMetadataValidationOptions,
        );

      expect(validate).toThrow(Error);
      expect(validate).toThrow(failure);
      expect(validate).toThrow(
        "entityRef 'airesource:team-a/test-asset', kind 'AiResource', spec.type 'agent'",
      );
      expect(validate).toThrow(
        expect.objectContaining({
          message: expect.not.stringContaining('SENSITIVE_'),
        }),
      );
    },
  );
});
