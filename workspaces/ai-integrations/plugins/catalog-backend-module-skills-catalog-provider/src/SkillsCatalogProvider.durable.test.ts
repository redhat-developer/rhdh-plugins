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
  npxSource,
} from '@red-hat-developer-hub/backstage-plugin-ai-skills-common';
import { createNativeFixture, snapshot, npx } from './testUtils';

describe('Skills native source-view recovery with file-backed SQLite', () => {
  let f: Awaited<ReturnType<typeof createNativeFixture>>;
  beforeEach(async () => {
    f = await createNativeFixture();
  });
  afterEach(async () => {
    await f.close();
  });

  it.each(['loading', 'failed', 429, 503] as const)(
    'preserves owned entities after a database reopen and %s observation',
    async status => {
      await f.burst(f.provider());
      const old = await f.viewStore.getCommittedState('npx', npx.sourceId);
      const reopened = await f.database.open();
      f.observations.set(
        npx.sourceId,
        typeof status === 'number'
          ? status
          : snapshot(0, {
              status,
              observedAt: status === 'loading' ? null : '2026-12-11T11:00:00Z',
            }),
      );
      await expect(f.burst(f.provider(reopened.store))).rejects.toThrow(
        /incomplete/i,
      );
      expect(
        (await reopened.store.getCommittedState('npx', npx.sourceId)).entities,
      ).toEqual(old.entities);
      expect(
        [...f.entities.values()].filter(entity => entity.kind === 'AiResource'),
      ).toHaveLength(1);
    },
  );

  it('replays an applied page after an ownership commit failure before consuming a newer empty observation', async () => {
    const instance = f.provider();
    jest
      .spyOn(f.viewStore, 'commitStateAndClearPending')
      .mockRejectedValueOnce(new Error('injected commit failure'));
    await expect(f.burst(instance)).rejects.toThrow('injected commit failure');
    expect(
      (await f.viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toEqual([]);
    f.observations.set(
      npx.sourceId,
      snapshot(0, { observedAt: '2026-12-11T11:00:00Z' }),
    );
    const reopened = await f.database.open();
    const repaired = await f.burst(f.provider(reopened.store));
    expect(
      repaired.pages.flat().filter(entity => entity.kind === 'AiResource'),
    ).toHaveLength(1);
    expect(f.requests).toHaveBeenCalledTimes(1);
    expect(
      (await reopened.store.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(1);
    await f.burst(f.provider(reopened.store));
    expect([...f.entities.values()].map(entity => entity.kind)).toEqual([
      'Location',
    ]);
  });

  it('repairs a failed middle page even when the native checkpoint already names its end', async () => {
    f.observations.set(npx.sourceId, snapshot(250));
    const first = await f.burst(f.provider(), undefined, 1);
    let saved = first.cursor;
    const interrupted = f.provider();
    await expect(
      interrupted.around(async context => {
        const page = await interrupted.next(context, saved);
        saved = page.cursor;
        throw new Error('delivery lost after mark');
      }),
    ).rejects.toThrow('delivery lost after mark');
    const reopened = await f.database.open();
    const result = await f.burst(f.provider(reopened.store), saved);
    expect(result.done).toBe(true);
    expect(
      [...f.entities.values()].filter(entity => entity.kind === 'AiResource'),
    ).toHaveLength(250);
    expect(
      (await reopened.store.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(250);
  });

  it('fails incomplete for missing durable state or incompatible source configuration', async () => {
    f.observations.set(npx.sourceId, snapshot(150));
    const first = await f.burst(f.provider(), undefined, 1);
    await expect(
      f.burst(
        f.provider(f.viewStore, [npx], { namespace: 'other' }),
        first.cursor,
      ),
    ).rejects.toThrow(/missing or incompatible/i);
    await expect(
      f.burst(f.provider(), { viewId: 'missing', offset: 100 }),
    ).rejects.toThrow(/missing or incompatible/i);
  });

  it('accepts native pacing changes without replacing the active source observation', async () => {
    f.observations.set(npx.sourceId, snapshot(150));
    const first = await f.burst(f.provider(), undefined, 1);
    const reopened = await f.database.open();
    expect(
      (
        await f.burst(
          f.provider(reopened.store, [npx], {
            ingestion: { restLength: { minutes: 20 } },
          }),
          first.cursor,
        )
      ).done,
    ).toBe(true);
    expect(f.requests).toHaveBeenCalledTimes(1);
  });

  it('preserves an unresolved legacy removal and blocks only that source while healthy NPX advances', async () => {
    const broken = { ...npx, sourceId: 'legacy-unknown-removal' };
    const pending = {
      sourceType: 'npx' as const,
      sourceId: broken.sourceId,
      upserts: [],
      removals: [
        {
          tuple: { type: 'npx' as const, id: broken.sourceId, key: 'gone' },
          catalogName: 'skill-unrecoverable',
        },
      ],
      nextState: {
        sourceType: 'npx' as const,
        sourceId: broken.sourceId,
        observedAt: '2026-12-11T10:00:00Z',
        entities: [],
      },
    };
    await f.viewStore.savePendingDelta(pending);
    const instance = f.provider(f.viewStore, [broken, npx]);
    for (const [hour, title] of [
      ['11', 'healthy-v2'],
      ['12', 'healthy-v3'],
    ]) {
      f.observations.set(
        npx.sourceId,
        snapshot(1, {
          observedAt: `2026-12-11T${hour}:00:00Z`,
          skills: [{ ...validNpxRecordFull, name: title }],
        }),
      );
      await expect(f.burst(instance, f.cursor)).rejects.toThrow(/incomplete/i);
      expect(await f.viewStore.getPendingDelta('npx', broken.sourceId)).toEqual(
        pending,
      );
      expect(
        [...f.entities.values()].some(
          entity => entity.metadata.title === title,
        ),
      ).toBe(true);
    }
    expect(
      f.requests.mock.calls.some(([url]) =>
        url.endsWith('/skills/legacy-unknown-removal'),
      ),
    ).toBe(false);
    const reopened = await f.database.open();
    expect(
      await reopened.store.getPendingDelta('npx', broken.sourceId),
    ).toEqual(pending);
  });

  it('recovers a compatible bare legacy removal into native marking before a qualified later sweep', async () => {
    await f.burst(f.provider());
    const previous = await f.viewStore.getCommittedState('npx', npx.sourceId);
    const owned = previous.entities[0];
    await f.viewStore.savePendingDelta({
      sourceType: 'npx',
      sourceId: npx.sourceId,
      upserts: [],
      removals: [{ tuple: owned.tuple, catalogName: owned.catalogName }],
      nextState: {
        ...previous,
        entities: [],
        observedAt: '2026-12-11T11:00:00Z',
      },
    });
    f.observations.set(
      npx.sourceId,
      snapshot(0, { observedAt: '2026-12-11T12:00:00Z' }),
    );
    const oldRequests = f.requests.mock.calls.length;
    await expect(f.burst(f.provider())).rejects.toThrow(/incomplete/i);
    expect(f.requests).toHaveBeenCalledTimes(oldRequests);
    expect(
      (await f.viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(1);
    expect(
      await f.viewStore.getPendingDelta('npx', npx.sourceId),
    ).toBeUndefined();
    await f.burst(f.provider(), f.cursor);
    // Marks from the recovery view can conservatively retain the old root;
    // the following complete native scan removes it without direct mutations.
    await f.burst(f.provider());
    expect(
      [...f.entities.values()].filter(entity => entity.kind === 'AiResource'),
    ).toEqual([]);
  });

  it('recovers legacy pending upserts before a newer observation using native pages', async () => {
    await f.burst(f.provider());
    const old = await f.viewStore.getCommittedState('npx', npx.sourceId);
    const next = {
      ...old,
      observedAt: '2026-12-11T11:00:00Z',
      entities: old.entities.map(owned => ({
        ...owned,
        entity: {
          ...owned.entity,
          metadata: { ...owned.entity.metadata, title: 'recovered pending' },
        },
      })),
    };
    await f.viewStore.savePendingDelta({
      sourceType: 'npx',
      sourceId: npx.sourceId,
      upserts: next.entities,
      removals: [],
      nextState: next,
    });
    f.observations.set(
      npx.sourceId,
      snapshot(0, { observedAt: '2026-12-11T12:00:00Z' }),
    );
    const before = f.requests.mock.calls.length;
    await expect(f.burst(f.provider())).rejects.toThrow(/incomplete/i);
    expect(f.requests).toHaveBeenCalledTimes(before);
    expect(
      [...f.entities.values()].find(entity => entity.kind === 'AiResource')
        ?.metadata.title,
    ).toBe('recovered pending');
    expect(
      await f.viewStore.getPendingDelta('npx', npx.sourceId),
    ).toBeUndefined();
    await f.burst(f.provider());
    expect([...f.entities.values()].map(entity => entity.kind)).toEqual([
      'Location',
    ]);
  });

  it('retains removals and ownership while any peer remains incomplete', async () => {
    const peer = { ...npx, sourceId: 'peer' };
    f.observations.set(
      'peer',
      snapshot(0, { source: { ...npxSource, id: 'peer' } }),
    );
    await f.burst(f.provider(f.viewStore, [npx, peer]));
    f.observations.set(
      npx.sourceId,
      snapshot(0, { observedAt: '2026-12-11T11:00:00Z' }),
    );
    f.observations.set('peer', 503);
    await expect(f.burst(f.provider(f.viewStore, [npx, peer]))).rejects.toThrow(
      /incomplete/i,
    );
    expect(
      (await f.viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(1);
    f.observations.set(
      'peer',
      snapshot(0, {
        source: { ...npxSource, id: 'peer' },
        observedAt: '2026-12-11T11:00:00Z',
      }),
    );
    await f.burst(f.provider(f.viewStore, [npx, peer]));
    expect(
      (await f.viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toEqual([]);
    expect(
      [...f.entities.values()].filter(entity => entity.kind === 'AiResource'),
    ).toHaveLength(0);
  });

  it('migrates namespace/defaults from repeated source content and retains both identities while partial', async () => {
    await f.burst(f.provider());
    const before = [...f.entities.values()].find(
      entity => entity.kind === 'AiResource',
    )!;
    const changed = f.provider(f.viewStore, [npx], {
      namespace: 'new-space',
      defaultOwner: 'new-team',
    });
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        status: 'partial',
        skills: [{ ...validNpxRecordFull, key: 'skill-0', owner: undefined }],
        failedSkillKeys: ['other'],
      }),
    );
    await expect(f.burst(changed)).rejects.toThrow(/incomplete/i);
    const partial = await f.viewStore.getCommittedState('npx', npx.sourceId);
    expect(
      partial.entities.map(owned => stringifyEntityRef(owned.entity)),
    ).toContain(stringifyEntityRef(before));
    expect(
      partial.entities.some(
        owned => owned.entity.metadata.namespace === 'new-space',
      ),
    ).toBe(true);
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        observedAt: '2026-12-11T11:00:00Z',
        skills: [{ ...validNpxRecordFull, key: 'skill-0', owner: undefined }],
      }),
    );
    await f.burst(changed);
    expect(
      [...f.entities.values()]
        .filter(entity => entity.kind === 'AiResource')
        .map(entity => entity.metadata.namespace),
    ).toEqual(['new-space']);
  });

  it('rejects an invalid source URI without replacing the last trusted source state', async () => {
    await f.burst(f.provider());
    const old = await f.viewStore.getCommittedState('npx', npx.sourceId);
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        observedAt: '2026-12-11T11:00:00Z',
        skills: [{ ...validNpxRecordFull, sourceUri: 'invalid' }],
      }),
    );
    await expect(f.burst(f.provider())).rejects.toThrow(/incomplete/i);
    expect(
      (await f.viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toEqual(old.entities);
  });

  it('removes a deconfigured source Location when the remaining provider scope completes', async () => {
    const peer = { ...npx, sourceId: 'peer' };
    f.observations.set(
      'peer',
      snapshot(0, { source: { ...npxSource, id: 'peer' } }),
    );
    await f.burst(f.provider(f.viewStore, [npx, peer]));
    expect(
      [...f.entities.values()].filter(entity => entity.kind === 'Location'),
    ).toHaveLength(2);
    await f.burst(f.provider());
    expect(
      [...f.entities.values()].filter(entity => entity.kind === 'Location'),
    ).toHaveLength(1);
  });
});
