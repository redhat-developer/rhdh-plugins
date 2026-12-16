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
import { TpaClient } from './TpaClient';
import type { TpaSbom } from './tpaTypes';

describe('TpaClient SBOM inventory', () => {
  it('distinguishes an inventory at the limit from one beyond it', async () => {
    let sboms: TpaSbom[] = [{ id: 'one' }, { id: 'two' }];
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async url => {
        const params = new URL(String(url)).searchParams;
        const offset = Number(params.get('offset'));
        const limit = Number(params.get('limit'));
        return {
          ok: true,
          json: async () => ({ items: sboms.slice(offset, offset + limit) }),
        } as Response;
      });

    try {
      const client = new TpaClient({ baseUrl: 'https://tpa.example' });

      expect(
        await client.listSbomInventory({ pageSize: 2, maxItems: 2 }),
      ).toEqual({ items: sboms, truncated: false });

      sboms = [...sboms, { id: 'three' }];
      expect(
        await client.listSbomInventory({ pageSize: 2, maxItems: 2 }),
      ).toEqual({ items: sboms.slice(0, 2), truncated: true });
      expect(fetchMock).toHaveBeenCalledTimes(4);
    } finally {
      fetchMock.mockRestore();
    }
  });
});

describe('TpaClient error messages', () => {
  it('describes connection failures without leaking the raw fetch error', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockRejectedValue(
      Object.assign(new Error('fetch failed'), {
        cause: { code: 'ECONNREFUSED' },
      }),
    );

    try {
      const client = new TpaClient({ baseUrl: 'https://tpa.example' });
      await expect(
        client.listSbomInventory({ pageSize: 1, maxItems: 1 }),
      ).rejects.toThrow(
        'The connection was refused. Check that the service is running and reachable from the backend.',
      );
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('follows package pages instead of stopping at the first 500', async () => {
    const total = 501;
    const all = Array.from({ length: total }, (_, index) => ({
      id: `node-${index}`,
      name: `pkg-${index}`,
      purl: [{ purl: `pkg:npm/pkg-${index}@1.0.${index}` }],
    }));
    const offsets: number[] = [];
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async url => {
        const params = new URL(String(url)).searchParams;
        const offset = Number(params.get('offset'));
        const limit = Number(params.get('limit'));
        offsets.push(offset);
        return {
          ok: true,
          json: async () => ({ items: all.slice(offset, offset + limit) }),
        } as Response;
      });

    try {
      const client = new TpaClient({ baseUrl: 'https://tpa.example' });
      const packages = await client.getPackages('urn:uuid:big');

      expect(packages).toHaveLength(total);
      expect(packages[total - 1].purl?.[0]?.purl).toBe(
        `pkg:npm/pkg-${total - 1}@1.0.${total - 1}`,
      );
      expect(offsets).toEqual([0, 500]);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('describes HTTP failures actionably', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 401 } as Response);

    try {
      const client = new TpaClient({ baseUrl: 'https://tpa.example' });
      await expect(
        client.listSbomInventory({ pageSize: 1, maxItems: 1 }),
      ).rejects.toThrow('The configured credentials were rejected (401).');
    } finally {
      fetchMock.mockRestore();
    }
  });
});
