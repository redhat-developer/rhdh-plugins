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
import { createNativeFixture, snapshot, npx } from './testUtils';
import { validNpxRecordFull } from '@red-hat-developer-hub/backstage-plugin-ai-skills-common';

describe('Skills provider native ownership and metadata', () => {
  let f: Awaited<ReturnType<typeof createNativeFixture>>;
  beforeEach(async () => {
    f = await createNativeFixture();
  });
  afterEach(async () => {
    await f.close();
  });

  it('targets authentication to the receiving connector and preserves the source conflict key', async () => {
    const provider = f.provider();
    await provider.around(async context => {
      const page = await provider.next(context);
      expect(
        page.entities?.every(
          entry =>
            entry.locationKey ===
            `skills-catalog-provider:test:npx:${npx.sourceId}`,
        ),
      ).toBe(true);
      expect(page.done).toBe(true);
    });
    expect(f.auth.getPluginRequestToken).toHaveBeenCalledWith(
      expect.objectContaining({ targetPluginId: 'npx-skill-connector' }),
    );
    expect(f.requests).toHaveBeenCalledWith(
      `http://localhost/api/npx-skill-connector/skills/${encodeURIComponent(
        npx.sourceId,
      )}`,
      expect.objectContaining({
        headers: {
          Authorization: 'Bearer test-token',
          Accept: 'application/json',
        },
      }),
    );
  });

  it('keeps declared versions, full artifact digests and catalog identity separate', async () => {
    f.observations.set(
      npx.sourceId,
      snapshot(1, { skills: [{ ...validNpxRecordFull, version: undefined }] }),
    );
    await f.burst(f.provider());
    const before = [...f.entities.values()].find(
      entity => entity.kind === 'AiResource',
    )!;
    expect(before.metadata.annotations).toMatchObject({
      'rhdh.io/ai-asset-version': '0.0.0-unknown',
      'rhdh.io/ai-asset-version-scheme': 'unknown',
    });
    expect(
      before.metadata.annotations?.['rhdh.io/ai-asset-version-original'],
    ).toBeUndefined();
    const identity = stringifyEntityRef(before);
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        observedAt: '2026-12-11T11:00:00Z',
        skills: [{ ...validNpxRecordFull, version: 'v1.2.3' }],
      }),
    );
    await f.burst(f.provider());
    const after = [...f.entities.values()].find(
      entity => entity.kind === 'AiResource',
    )!;
    expect(stringifyEntityRef(after)).toBe(identity);
    expect(after.metadata.annotations).toMatchObject({
      'rhdh.io/ai-asset-version': '1.2.3',
      'rhdh.io/ai-asset-version-scheme': 'semver',
      'rhdh.io/ai-asset-version-original': 'v1.2.3',
      'rhdh.io/npx-skill-ref': `${validNpxRecordFull.sourceUri}#${validNpxRecordFull.digest}`,
    });
  });

  it('does not replace newer committed source data with a stale ready observation', async () => {
    f.observations.set(
      npx.sourceId,
      snapshot(1, {
        observedAt: '2026-12-11T11:00:00Z',
        skills: [{ ...validNpxRecordFull, name: 'newer' }],
      }),
    );
    await f.burst(f.provider());
    f.observations.set(npx.sourceId, snapshot(0));
    await expect(f.burst(f.provider())).rejects.toThrow(/incomplete/i);
    expect(
      [...f.entities.values()].find(entity => entity.kind === 'AiResource')
        ?.metadata.title,
    ).toBe('newer');
  });

  it('derives distinct valid passive sources from complete config/type/source tuples', async () => {
    await f.burst(f.provider(f.viewStore, [npx], { id: 'a' }));
    const a = [...f.entities.values()].find(
      entity => entity.kind === 'Location',
    )!;
    const another = await f.database.open('b');
    await f.burst(f.provider(another.store, [npx], { id: 'b' }));
    const b = [...f.entities.values()].find(
      entity => entity.kind === 'Location',
    )!;
    expect(a.metadata.name).toMatch(/^ai-source-[a-f0-9]{40}$/);
    expect(b.metadata.name).not.toBe(a.metadata.name);
  });
});
