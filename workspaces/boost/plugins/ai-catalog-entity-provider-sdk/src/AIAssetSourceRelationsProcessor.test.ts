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
import { AIAssetSourceRelationsProcessor } from './AIAssetSourceRelationsProcessor';

const asset: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'AiResource',
  metadata: {
    name: 'agent',
    annotations: {
      'rhdh.io/ai-asset-category': 'agent',
      'rhdh.io/ai-asset-source': 'location:sources/registry',
    },
  },
  spec: { type: 'agent' },
};
const location = { type: 'test', target: 'fixture' };
describe('AIAssetSourceRelationsProcessor', () => {
  const processor = new AIAssetSourceRelationsProcessor();
  it('emits both provenance directions from the asset without changing it', async () => {
    const emit = jest.fn();
    expect(await processor.postProcessEntity(asset, location, emit)).toBe(
      asset,
    );
    expect(emit.mock.calls.map(([result]) => result)).toEqual([
      {
        type: 'relation',
        relation: {
          source: { kind: 'AiResource', namespace: 'default', name: 'agent' },
          type: 'sourcedFrom',
          target: { kind: 'location', namespace: 'sources', name: 'registry' },
        },
      },
      {
        type: 'relation',
        relation: {
          source: { kind: 'location', namespace: 'sources', name: 'registry' },
          type: 'sourceOf',
          target: { kind: 'AiResource', namespace: 'default', name: 'agent' },
        },
      },
    ]);
  });
  it.each([
    undefined,
    'ogx',
    'oci/quay-prod',
    'location:registry',
    'Location:sources/registry',
    'group:sources/registry',
    'location:sources/REGISTRY',
    'location:sources/registry:invalid',
  ])('leaves absent, legacy or malformed source %s alone', async source => {
    const entity = {
      ...asset,
      metadata: {
        ...asset.metadata,
        annotations: {
          'rhdh.io/ai-asset-category': 'agent',
          ...(source && { 'rhdh.io/ai-asset-source': source }),
        },
      },
    };
    const emit = jest.fn();
    expect(await processor.postProcessEntity(entity, location, emit)).toBe(
      entity,
    );
    expect(emit).not.toHaveBeenCalled();
  });
  it.each(['Location', 'location'])(
    'never creates self-relations from a %s',
    async kind => {
      const emit = jest.fn();
      await processor.postProcessEntity({ ...asset, kind }, location, emit);
      expect(emit).not.toHaveBeenCalled();
    },
  );
  it('ignores an ordinary entity without an AI category', async () => {
    const emit = jest.fn();
    await processor.postProcessEntity(
      {
        ...asset,
        metadata: {
          name: 'ordinary',
          annotations: {
            'rhdh.io/ai-asset-source': 'location:sources/registry',
          },
        },
      },
      location,
      emit,
    );
    expect(emit).not.toHaveBeenCalled();
  });
});
