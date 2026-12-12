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

import { stringifyEntityRef } from '@backstage/catalog-model';
import {
  validNpxRecordFull,
  validOciRecordFull,
  ociSource,
} from '@red-hat-developer-hub/backstage-plugin-ai-skills-common';
import type { SkillsNativeCursor } from './SkillsCatalogProvider';
import { createNativeFixture, snapshot, npx, oci } from './testUtils';

describe('SkillsCatalogProvider native pages and durable source state', () => {
  let fixture: Awaited<ReturnType<typeof createNativeFixture>>;
  beforeEach(async () => {
    fixture = await createNativeFixture();
  });
  afterEach(async () => {
    await fixture.close();
  });
  it('emits NPX metadata and its passive source without changing artifact identity', async () => {
    const { burst, provider, entities } = fixture;
    const result = await burst(provider());
    expect(result.done).toBe(true);
    const skill = [...entities.values()].find(
      entity => entity.kind === 'AiResource',
    )!;
    const location = [...entities.values()].find(
      entity => entity.kind === 'Location',
    )!;
    expect(location.spec).toEqual({});
    expect(location.metadata.annotations?.['rhdh.io/ai-source-ref']).toBe(
      stringifyEntityRef(location),
    );
    expect(skill.metadata.annotations).toMatchObject({
      'rhdh.io/ai-asset-category': 'skill',
      'rhdh.io/ai-asset-source': stringifyEntityRef(location),
      'rhdh.io/npx-skill-ref': `${validNpxRecordFull.sourceUri}#${validNpxRecordFull.digest}`,
    });
    expect(
      skill.metadata.annotations?.['rhdh.io/ai-asset-version-scheme'],
    ).toBeDefined();
  });
  it('continues the same durable view after a database reopen instead of changing an in-flight offset', async () => {
    const { observations, entities, burst, provider, database, requests } =
      fixture;
    observations.set(npx.sourceId, snapshot(205));
    const first = await burst(provider(), undefined, 1);
    expect(first.done).toBe(false);
    expect(first.pages[0].length).toBeLessThan(206);
    observations.set(
      npx.sourceId,
      snapshot(1, { observedAt: '2026-12-11T11:00:00Z' }),
    );
    const reopened = await database.open();
    const resumed = await burst(provider(reopened.store), first.cursor);
    expect(resumed.done).toBe(true);
    expect(
      [...entities.values()].filter(entity => entity.kind === 'AiResource'),
    ).toHaveLength(205);
    expect(requests).toHaveBeenCalledTimes(1);
  });
  it('does not commit or skip a checkpointed page whose delivery failed', async () => {
    const { entities, burst, provider, database, viewStore } = fixture;
    let checkpoint: SkillsNativeCursor | undefined;
    await expect(
      provider().around(async context => {
        const page = await provider().next(context);
        checkpoint = page.cursor;
        throw new Error('injected delivery failure');
      }),
    ).rejects.toThrow('injected delivery failure');
    expect(
      (await viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toEqual([]);
    const reopened = await database.open();
    await burst(provider(reopened.store), checkpoint);
    expect(
      [...entities.values()].filter(entity => entity.kind === 'AiResource'),
    ).toHaveLength(1);
    expect(
      (await reopened.store.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(1);
  });
  it('allows healthy NPX updates while a peer stays unavailable and never finishes the scope', async () => {
    const { observations, entities, burst, provider, viewStore } = fixture;
    const peer = { ...npx, sourceId: 'unavailable' };
    const instance = provider(viewStore, [npx, peer]);
    for (const [hour, title] of [
      ['10', 'first'],
      ['11', 'second'],
      ['12', 'third'],
    ]) {
      observations.set(
        npx.sourceId,
        snapshot(1, {
          observedAt: `2026-12-11T${hour}:00:00Z`,
          skills: [{ ...validNpxRecordFull, key: 'stable', name: title }],
        }),
      );
      await expect(burst(instance, fixture.cursor)).rejects.toThrow(
        /incomplete/i,
      );
      expect(
        [...entities.values()].find(entity => entity.kind === 'AiResource')
          ?.metadata.title,
      ).toBe(title);
    }
  });
  it('retains absence from partial observations and re-emits unchanged ready entities for marking', async () => {
    const { observations, burst, provider, viewStore } = fixture;
    await burst(provider());
    const committed = await viewStore.getCommittedState('npx', npx.sourceId);
    const ready = await burst(provider());
    expect(
      ready.pages.flat().filter(entity => entity.kind === 'AiResource'),
    ).toHaveLength(1);
    observations.set(
      npx.sourceId,
      snapshot(0, {
        status: 'partial',
        observedAt: '2026-12-11T11:00:00Z',
        failedSkillKeys: ['skill-0'],
      }),
    );
    await expect(burst(provider())).rejects.toThrow(/incomplete/i);
    expect(
      (await viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toEqual(committed.entities);
  });
  it('keeps an authoritatively empty source Location and distinguishes collection failure', async () => {
    const { observations, burst, provider } = fixture;
    observations.set(npx.sourceId, snapshot(0));
    const empty = await burst(provider());
    expect(empty.done).toBe(true);
    expect(empty.pages.flat().map(entity => entity.kind)).toEqual(['Location']);
    observations.set(npx.sourceId, 429);
    await expect(burst(provider())).rejects.toThrow(/incomplete/i);
  });
  it('imports OCI demo skills through the same native lifecycle', async () => {
    const { observations, entities, burst, provider, viewStore } = fixture;
    observations.set(
      oci.sourceId,
      snapshot(1, { source: ociSource, skills: [validOciRecordFull] }),
    );
    expect((await burst(provider(viewStore, [oci]))).done).toBe(true);
    expect(
      [...entities.values()].find(entity => entity.kind === 'AiResource')
        ?.metadata.annotations?.['rhdh.io/oci-skill-ref'],
    ).toBe(validOciRecordFull.sourceUri);
  });
});
