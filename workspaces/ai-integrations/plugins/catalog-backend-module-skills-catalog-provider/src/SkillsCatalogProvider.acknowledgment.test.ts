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

import {
  validNpxRecordFull,
  validOciRecordFull,
  ociSource,
} from '@red-hat-developer-hub/backstage-plugin-ai-skills-common';
import { createNativeFixture, snapshot, npx, oci } from './testUtils';

describe('OCI release compatibility within shared native Skills ingestion', () => {
  let f: Awaited<ReturnType<typeof createNativeFixture>>;
  beforeEach(async () => {
    f = await createNativeFixture();
    f.observations.set(
      oci.sourceId,
      snapshot(1, { source: ociSource, skills: [validOciRecordFull] }),
    );
    f.setRevision('revision-1');
  });
  afterEach(async () => {
    await f.close();
  });

  it('does not accept a truncated visibility response as proof of removal', async () => {
    const instance = f.provider(f.viewStore, [oci]);
    await f.burst(instance);
    await f.viewStore.clearPendingAcknowledgment('oci', oci.sourceId);
    f.setRevision('revision-empty');
    f.observations.set(
      oci.sourceId,
      snapshot(0, {
        source: ociSource,
        observedAt: '2026-12-11T11:00:00Z',
      }),
    );
    await f.burst(instance);
    const pending = await f.viewStore.getPendingAcknowledgment(
      'oci',
      oci.sourceId,
    );
    expect(pending?.expectedRemovals).toHaveLength(1);
    f.setRevision(undefined);
    f.catalogApi.getEntitiesByRefs.mockResolvedValue({ items: [] });
    f.requests.mockClear();

    await f.burst(instance);

    expect(f.catalogApi.getEntitiesByRefs).toHaveBeenCalledWith(
      { entityRefs: pending!.expectedRemovals },
      expect.any(Object),
    );
    expect(
      f.requests.mock.calls.some(([, init]) => init?.method === 'POST'),
    ).toBe(false);
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toEqual(pending);
  });

  it('does not acknowledge a stale ready observation', async () => {
    const instance = f.provider(f.viewStore, [oci]);
    await f.burst(instance);
    await f.viewStore.clearPendingAcknowledgment('oci', oci.sourceId);
    f.setRevision('stale-revision');
    f.observations.set(
      oci.sourceId,
      snapshot(1, {
        source: ociSource,
        observedAt: '2026-12-11T09:00:00Z',
        skills: [validOciRecordFull],
      }),
    );
    f.requests.mockClear();

    await expect(f.burst(instance)).rejects.toThrow(/incomplete/i);

    expect(
      (await f.viewStore.getCommittedState('oci', oci.sourceId)).observedAt,
    ).toBe('2026-12-11T10:00:00Z');
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeUndefined();
    expect(
      f.requests.mock.calls.some(([, init]) => init?.method === 'POST'),
    ).toBe(false);
  });

  it('repairs a missing TechDocs annotation with unchanged digest and observation', async () => {
    const instance = f.provider(f.viewStore, [oci]);
    await f.burst(instance);
    const state = await f.viewStore.getCommittedState('oci', oci.sourceId);
    const expectedUrl =
      state.entities[0].entity.metadata.annotations![
        'backstage.io/techdocs-ref'
      ];
    const originalDigest = state.entities[0].digest;
    delete state.entities[0].entity.metadata.annotations![
      'backstage.io/techdocs-ref'
    ];
    await f.viewStore.commitStateAndClearPending('oci', oci.sourceId, state);
    for (const entity of f.entities.values()) {
      if (entity.kind === 'AiResource')
        delete entity.metadata.annotations!['backstage.io/techdocs-ref'];
    }

    await f.burst(instance);

    const repaired = await f.viewStore.getCommittedState('oci', oci.sourceId);
    expect(repaired.observedAt).toBe(state.observedAt);
    expect(repaired.entities[0].digest).toBe(originalDigest);
    expect(
      repaired.entities[0].entity.metadata.annotations![
        'backstage.io/techdocs-ref'
      ],
    ).toBe(expectedUrl);
    expect(
      [...f.entities.values()].find(entity => entity.kind === 'AiResource')
        ?.metadata.annotations?.['backstage.io/techdocs-ref'],
    ).toBe(expectedUrl);
  });

  it('preserves a discovered connector base path in snapshots and TechDocs references', async () => {
    f.discovery.getBaseUrl.mockResolvedValue(
      'http://localhost/prefix/api/skill-image-connector',
    );
    await f.burst(f.provider(f.viewStore, [oci]));
    expect(f.requests).toHaveBeenCalledWith(
      `http://localhost/prefix/api/skill-image-connector/skills/${encodeURIComponent(
        oci.sourceId,
      )}`,
      expect.any(Object),
    );
    const entity = [...f.entities.values()].find(
      value => value.kind === 'AiResource',
    );
    expect(entity?.metadata.annotations?.['backstage.io/techdocs-ref']).toBe(
      `url:http://localhost/prefix/api/skill-image-connector/skilldocs/${encodeURIComponent(
        oci.sourceId,
      )}/${encodeURIComponent(validOciRecordFull.digest)}`,
    );
  });

  it('keeps failed catalog visibility checks pending without blocking imports or logging the payload', async () => {
    const instance = f.provider(f.viewStore, [npx, oci]);
    await f.burst(instance);
    f.setRevision(undefined);
    f.catalogApi.getEntitiesByRefs.mockRejectedValue(
      new Error('TOP_SECRET_CATALOG_PAYLOAD'),
    );
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        observedAt: '2026-12-11T11:00:00Z',
        skills: [
          {
            ...validNpxRecordFull,
            name: 'NPX advances despite catalog outage',
          },
        ],
      }),
    );
    f.requests.mockClear();
    f.logger.warn.mockClear();

    expect((await f.burst(instance)).done).toBe(true);

    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeDefined();
    expect(
      [...f.entities.values()].some(
        entity =>
          entity.metadata.title === 'NPX advances despite catalog outage',
      ),
    ).toBe(true);
    expect(
      f.requests.mock.calls.some(([, init]) => init?.method === 'POST'),
    ).toBe(false);
    expect(JSON.stringify(f.logger.warn.mock.calls)).not.toContain(
      'TOP_SECRET_CATALOG_PAYLOAD',
    );
  });

  it('records release context only after the complete OCI source page was applied', async () => {
    const instance = f.provider(f.viewStore, [oci]);
    await expect(f.burst(instance, undefined, Infinity, 1)).rejects.toThrow(
      'injected delivery failure',
    );
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeUndefined();
    await f.burst(instance);
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toMatchObject({
      revision: 'revision-1',
      retainedDigests: [validOciRecordFull.digest],
      connectorPluginId: 'skill-image-connector',
    });
  });

  it('does not release incomplete or partial observations', async () => {
    f.observations.set(
      oci.sourceId,
      snapshot(1, {
        source: ociSource,
        status: 'partial',
        failedSkillKeys: ['failed'],
        skills: [validOciRecordFull],
      }),
    );
    await expect(f.burst(f.provider(f.viewStore, [oci]))).rejects.toThrow(
      /incomplete/i,
    );
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeUndefined();
  });

  it('does not make NPX delivery depend on the optional OCI acknowledgment table', async () => {
    jest
      .spyOn(f.viewStore, 'getPendingAcknowledgment')
      .mockRejectedValue(new Error('OCI ack table unavailable'));
    expect((await f.burst(f.provider())).done).toBe(true);
    expect(
      (await f.viewStore.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(1);
  });

  it('keeps imported state when optional OCI ACK persistence fails', async () => {
    const { client, store } = await f.database.open();
    await client.raw(
      `CREATE TRIGGER fail_native_ack BEFORE INSERT ON skills_provider_pending_ack BEGIN SELECT RAISE(ABORT, 'injected ACK table write failure'); END`,
    );
    expect((await f.burst(f.provider(store, [npx, oci]))).done).toBe(true);
    expect(
      (await store.getCommittedState('oci', oci.sourceId)).entities,
    ).toHaveLength(1);
    expect(
      (await store.getCommittedState('npx', npx.sourceId)).entities,
    ).toHaveLength(1);
    expect(
      await store.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeUndefined();
  });

  it('keeps healthy NPX updates and OCI imports progressing when the ACK returns 503', async () => {
    const instance = f.provider(f.viewStore, [npx, oci]);
    await f.burst(instance);
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        observedAt: '2026-12-11T11:00:00Z',
        skills: [{ ...validNpxRecordFull, name: 'new NPX title' }],
      }),
    );
    expect((await f.burst(instance)).done).toBe(true);
    expect(
      [...f.entities.values()].some(
        entity => entity.metadata.title === 'new NPX title',
      ),
    ).toBe(true);
    expect(
      [...f.entities.values()].some(
        entity =>
          entity.metadata.annotations?.['rhdh.io/oci-skill-ref'] ===
          validOciRecordFull.sourceUri,
      ),
    ).toBe(true);
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeDefined();
    expect(
      f.requests.mock.calls.some(([, init]) => init?.method === 'POST'),
    ).toBe(true);
  });

  it('waits for processed documentation URLs before releasing but does not block source reads', async () => {
    const instance = f.provider(f.viewStore, [oci]);
    await f.burst(instance);
    for (const entity of f.entities.values())
      if (entity.kind === 'AiResource')
        entity.metadata.annotations!['backstage.io/techdocs-ref'] =
          'url:http://old-docs';
    const previousRequests = f.requests.mock.calls.length;
    await f.burst(instance);
    expect(
      f.requests.mock.calls
        .slice(previousRequests)
        .some(([, init]) => init?.method === 'POST'),
    ).toBe(false);
    expect(f.requests.mock.calls.length).toBeGreaterThan(previousRequests);
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeDefined();
  });

  it.each([204, 409])(
    'clears delivered or superseded ACK %s without a provider retry loop',
    async status => {
      const instance = f.provider(f.viewStore, [oci]);
      await f.burst(instance);
      f.setRevision(undefined);
      f.setAckStatus(status);
      await f.burst(instance);
      expect(
        await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
      ).toBeUndefined();
      expect(
        f.requests.mock.calls.filter(([, init]) => init?.method === 'POST'),
      ).toHaveLength(1);
    },
  );

  it('does not infer a release obligation from legacy revision-only pending work', async () => {
    await f.burst(f.provider(f.viewStore, [oci]));
    const state = await f.viewStore.getCommittedState('oci', oci.sourceId);
    await f.viewStore.clearPendingAcknowledgment('oci', oci.sourceId);
    await f.viewStore.savePendingDelta({
      sourceType: 'oci',
      sourceId: oci.sourceId,
      upserts: state.entities,
      removals: [],
      nextState: state,
      revision: 'unqualified-old-revision',
    });
    await expect(f.burst(f.provider(f.viewStore, [oci]))).rejects.toThrow(
      /incomplete/i,
    );
    expect(
      await f.viewStore.getPendingAcknowledgment('oci', oci.sourceId),
    ).toBeUndefined();
    expect(
      f.requests.mock.calls.some(([, init]) => init?.method === 'POST'),
    ).toBe(false);
  });
});
