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

import { TestDatabases } from '@backstage/backend-test-utils';
import { stringifyEntityRef } from '@backstage/catalog-model';
import {
  ConformanceProvider,
  createConformanceHost,
  passiveLocation,
  targetAsset,
} from './__testUtils__/nativeConformanceFixtures';

describe('SDK validation in a catalog host', () => {
  const databases = TestDatabases.create({ ids: ['SQLITE_3'] });

  it('accepts a passive Location and preserves upstream kind processing', async () => {
    const source = passiveLocation('registry');
    const host = await createConformanceHost(
      databases,
      new ConformanceProvider([{ done: true, entities: [] }]),
    );
    try {
      await host.publish([source, targetAsset('skill', source)]);
      const entities = await host.waitForEntities(
        current => current.length === 2,
      );
      expect(entities.map(stringifyEntityRef).sort()).toEqual([
        'airesource:default/skill',
        'location:sources/registry',
      ]);
      expect(
        entities.find(entity => entity.kind === 'AiResource')?.metadata
          .annotations?.['rhdh.io/ai-asset-source'],
      ).toBe('location:sources/registry');
      expect(
        entities.find(entity => entity.kind === 'Location')?.metadata
          .annotations?.['rhdh.io/ai-source-ref'],
      ).toBe('location:sources/registry');
    } finally {
      await host.stop();
    }
  });

  it('maintains both source relation directions across source changes and asset deletion', async () => {
    const first = passiveLocation('first');
    const second = passiveLocation('second');
    const asset = targetAsset('moving-skill', first);
    const host = await createConformanceHost(
      databases,
      new ConformanceProvider([{ done: true, entities: [] }]),
    );
    const pointsTo = (
      entities: Awaited<ReturnType<typeof host.entities>>,
      name: string,
      type: string,
      ref: string,
    ) =>
      entities
        .find(e => e.metadata.name === name)
        ?.relations?.some(r => r.type === type && r.targetRef === ref) ?? false;
    try {
      await host.publish([first, second, asset]);
      await host.waitForEntities(
        current =>
          pointsTo(
            current,
            'moving-skill',
            'sourcedFrom',
            'location:sources/first',
          ) &&
          pointsTo(
            current,
            'first',
            'sourceOf',
            'airesource:default/moving-skill',
          ),
      );
      await host.publish([first, second, targetAsset('moving-skill', second)]);
      const moved = await host.waitForEntities(
        current =>
          pointsTo(
            current,
            'moving-skill',
            'sourcedFrom',
            'location:sources/second',
          ) &&
          pointsTo(
            current,
            'second',
            'sourceOf',
            'airesource:default/moving-skill',
          ) &&
          !pointsTo(
            current,
            'first',
            'sourceOf',
            'airesource:default/moving-skill',
          ),
      );
      expect(
        pointsTo(
          moved,
          'moving-skill',
          'sourcedFrom',
          'location:sources/first',
        ),
      ).toBe(false);
      await host.publish([first, second]);
      await host.waitForEntities(
        current =>
          current.length === 2 &&
          !pointsTo(
            current,
            'second',
            'sourceOf',
            'airesource:default/moving-skill',
          ),
      );
    } finally {
      await host.stop();
    }
  });

  it('keeps legacy and target assets alongside ordinary Locations and upstream schema checks', async () => {
    const source = passiveLocation('mixed');
    const legacy = targetAsset('legacy', source);
    legacy.metadata.annotations!['rhdh.io/ai-asset-source'] = 'ogx/default';
    delete legacy.metadata.annotations!['rhdh.io/ai-asset-version-scheme'];
    const target = targetAsset('target', source, '2026-13-01', {
      dateFormat: 'YYYY-DD-MM',
    });
    const ordinary = {
      ...passiveLocation('ordinary'),
      metadata: {
        name: 'ordinary',
        annotations: {
          'backstage.io/managed-by-location':
            'url:https://registry.example.test',
          'backstage.io/managed-by-origin-location':
            'url:https://registry.example.test',
        },
      },
      spec: { type: 'url' },
    };
    const host = await createConformanceHost(
      databases,
      new ConformanceProvider([{ done: true, entities: [] }]),
    );
    try {
      await host.publish([source, legacy, target, ordinary]);
      const entities = await host.waitForEntities(
        current => current.length === 4,
      );
      expect(
        entities.find(entity => entity.metadata.name === 'legacy')?.metadata
          .annotations,
      ).not.toHaveProperty('rhdh.io/ai-asset-version-scheme');
      expect(
        entities.find(entity => entity.metadata.name === 'ordinary')?.spec,
      ).toEqual({ type: 'url' });

      const badOrdinary = { ...ordinary, spec: { type: 123 } };
      const invalidLocation = await host.validate(badOrdinary).expect(400);
      expect(JSON.stringify(invalidLocation.body)).toContain('type');

      const badSchema = targetAsset('bad-schema', source);
      delete badSchema.spec!.owner;
      const invalidKind = await host.validate(badSchema).expect(400);
      expect(JSON.stringify(invalidKind.body)).toContain('owner');

      const mismatched = passiveLocation('mismatched');
      mismatched.metadata.annotations!['rhdh.io/ai-source-ref'] =
        'location:sources/other';
      const invalidSource = await host.validate(mismatched).expect(400);
      expect(JSON.stringify(invalidSource.body)).toContain('ai-source-ref');
    } finally {
      await host.stop();
    }
  });

  it('retains normal catalog last-good output after an admitted entity fails processing', async () => {
    const source = passiveLocation('last-good');
    const asset = targetAsset('processed', source, '1.0.0');
    const host = await createConformanceHost(
      databases,
      new ConformanceProvider([{ done: true, entities: [] }]),
    );
    try {
      await host.publish([source, asset]);
      await host.waitForEntities(current => current.length === 2);
      const rejected = targetAsset('processed', source, '2.0.0');
      rejected.metadata.annotations!['rhdh.io/ai-asset-category'] = 'invalid';
      await host.publish([source, rejected]);
      const current = await host.waitForEntities(entities =>
        entities.some(
          entity =>
            entity.metadata.name === 'processed' &&
            entity.status?.items?.some(item => item.level === 'error'),
        ),
      );
      const retained = current.find(
        entity => entity.metadata.name === 'processed',
      );
      expect(retained?.metadata.annotations?.['rhdh.io/ai-asset-version']).toBe(
        '1.0.0',
      );
      expect(retained?.status?.items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            message: expect.stringContaining('AIAssetValidator'),
          }),
        ]),
      );
    } finally {
      await host.stop();
    }
  });

  it('processes nine valid peers independently of an invalid entity', async () => {
    const source = passiveLocation('isolated');
    const valid = Array.from({ length: 9 }, (_, index) =>
      targetAsset(`peer-${index}`, source),
    );
    const invalid = targetAsset('invalid-peer', source);
    delete invalid.metadata.annotations!['rhdh.io/ai-asset-category'];
    const host = await createConformanceHost(
      databases,
      new ConformanceProvider([{ done: true, entities: [] }]),
    );
    try {
      await host.publish([invalid, source, ...valid]);
      const entities = await host.waitForEntities(
        current => current.length === 10,
      );
      expect(entities.map(entity => entity.metadata.name).sort()).toEqual(
        ['isolated', ...valid.map(entity => entity.metadata.name)].sort(),
      );
      const validation = await host.validate(invalid).expect(400);
      expect(JSON.stringify(validation.body)).toContain('ai-asset-category');
    } finally {
      await host.stop();
    }
  });
});
