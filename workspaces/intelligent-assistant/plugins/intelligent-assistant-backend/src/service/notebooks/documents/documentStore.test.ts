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

import { ConflictError } from '@backstage/errors';

import { DocumentStore } from './documentStore';
import { createMockDocumentDb } from './testUtils';

const SESSION = 'vs-session-1';
const USER = 'user:default/guest';

function params(overrides: Record<string, any> = {}) {
  return {
    session_id: SESSION,
    user_id: USER,
    title: 'Test Doc',
    file_name: 'test-doc.pdf',
    file_type: 'pdf',
    file: Buffer.from('raw-bytes'),
    ...overrides,
  };
}

describe('DocumentStore', () => {
  let store: DocumentStore;
  let db: ReturnType<typeof createMockDocumentDb>;

  beforeEach(() => {
    db = createMockDocumentDb();
    store = new DocumentStore(db.db);
  });

  describe('insert', () => {
    it('persists a row in the uploading state with a generated id', async () => {
      const row = await store.insert(params());

      expect(row.id).toBeDefined();
      expect(row.status).toBe('uploading');
      expect(row.error).toBeNull();
      expect(db.rows).toHaveLength(1);
      expect(db.rows[0]).toMatchObject({
        session_id: SESSION,
        user_id: USER,
        title: 'Test Doc',
        file_type: 'pdf',
        file: Buffer.from('raw-bytes'),
      });
    });

    it('rejects a duplicate (session_id, title) with ConflictError', async () => {
      await store.insert(params());
      await expect(store.insert(params())).rejects.toThrow(ConflictError);
      expect(db.rows).toHaveLength(1);
    });

    it('allows the same title in a different session', async () => {
      await store.insert(params());
      await expect(
        store.insert(params({ session_id: 'vs-session-2' })),
      ).resolves.toBeDefined();
      expect(db.rows).toHaveLength(2);
    });
  });

  describe('insertLegacy', () => {
    it('creates a completed row without raw bytes', async () => {
      const created = await store.insertLegacy({
        session_id: SESSION,
        user_id: USER,
        title: 'Legacy Doc',
        file_type: 'text',
        created_at: '2026-01-01T00:00:00.000Z',
      });

      expect(created).toBe(true);
      expect(db.rows).toHaveLength(1);
      expect(db.rows[0]).toMatchObject({
        session_id: SESSION,
        user_id: USER,
        title: 'Legacy Doc',
        file_type: 'text',
        status: 'completed',
        error: null,
        file_name: null,
        file: null,
        attempt: 1,
        created_at: '2026-01-01T00:00:00.000Z',
      });
    });

    it('returns false when a row for the title already exists', async () => {
      await store.insert(params());
      const created = await store.insertLegacy({
        session_id: SESSION,
        user_id: USER,
        title: 'Test Doc',
        file_type: 'text',
      });

      expect(created).toBe(false);
      expect(db.rows).toHaveLength(1);
      // The existing row was not overwritten
      expect(db.rows[0].file).toEqual(Buffer.from('raw-bytes'));
    });
  });

  describe('insertOrReplace', () => {
    it('inserts when no row with the title exists', async () => {
      const row = await store.insertOrReplace(params());

      expect(db.rows).toHaveLength(1);
      expect(row.status).toBe('uploading');
    });

    it('replaces content of an existing row, preserving id and created_at', async () => {
      const original = await store.insert(params());

      const replaced = await store.insertOrReplace(
        params({ file: Buffer.from('new-bytes'), file_type: 'md' }),
      );

      expect(db.rows).toHaveLength(1);
      expect(replaced.id).toBe(original.id);
      expect(replaced.created_at).toBe(original.created_at);
      expect(replaced.file).toEqual(Buffer.from('new-bytes'));
      expect(replaced.file_type).toBe('md');
      expect(replaced.status).toBe('uploading');
      expect(replaced.error).toBeNull();
    });

    it('resets a failed row back to uploading', async () => {
      const original = await store.insert(params());
      await store.updateStatus(original.id, 'failed', 'boom');

      const replaced = await store.insertOrReplace(params());

      expect(replaced.status).toBe('uploading');
      expect(replaced.error).toBeNull();
    });

    it('bumps the attempt so a stale pipeline cannot overwrite the row', async () => {
      const original = await store.insert(params());
      expect(original.attempt).toBe(1);

      const replaced = await store.insertOrReplace(
        params({ file: Buffer.from('new-bytes') }),
      );

      expect(replaced.attempt).toBe(2);
      expect(db.rows[0].attempt).toBe(2);
    });
  });

  describe('findBySessionAndTitle', () => {
    it('finds an existing row including its blob', async () => {
      await store.insert(params());

      const row = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(row).toBeDefined();
      expect(row!.file).toEqual(Buffer.from('raw-bytes'));
    });

    it('returns undefined for a missing document', async () => {
      expect(
        await store.findBySessionAndTitle(SESSION, 'Nope'),
      ).toBeUndefined();
    });
  });

  describe('listBySession', () => {
    it('lists rows oldest-first and excludes the blob', async () => {
      await store.insert(params({ title: 'Second', file_name: 'b.pdf' }));
      await store.insert(params({ title: 'First', file_name: 'a.pdf' }));
      // Backdate the second insert so ordering is observable
      db.rows[1].created_at = '2026-01-01T00:00:00.000Z';
      db.rows[0].created_at = '2026-01-02T00:00:00.000Z';

      const listed = await store.listBySession(SESSION);

      expect(listed.map(r => r.title)).toEqual(['First', 'Second']);
      expect(listed.every(r => !('file' in r) || r.file === undefined)).toBe(
        true,
      );
    });

    it('returns only the requested session rows', async () => {
      await store.insert(params());
      await store.insert(params({ session_id: 'vs-session-2' }));

      const listed = await store.listBySession(SESSION);
      expect(listed).toHaveLength(1);
      expect(listed[0].session_id).toBe(SESSION);
    });
  });

  describe('updateStatus', () => {
    it('persists status and error detail', async () => {
      const row = await store.insert(params());

      await store.updateStatus(row.id, 'failed', 'conversion failed');

      const updated = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(updated!.status).toBe('failed');
      expect(updated!.error).toBe('conversion failed');
    });

    it('clears the error on a non-failed transition', async () => {
      const row = await store.insert(params());
      await store.updateStatus(row.id, 'failed', 'boom');

      await store.updateStatus(row.id, 'processing');

      const updated = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(updated!.status).toBe('processing');
      expect(updated!.error).toBeNull();
    });
  });

  describe('guarded writes', () => {
    it('updateStatus applies while the row is on the expected attempt', async () => {
      const row = await store.insert(params());

      await expect(
        store.updateStatus(row.id, 'processing', null, row.attempt),
      ).resolves.toBe(true);
      expect(db.rows[0].status).toBe('processing');
    });

    it('updateStatus is a no-op for a stale attempt', async () => {
      const row = await store.insert(params());
      const replaced = await store.insertOrReplace(params());

      await expect(
        store.updateStatus(row.id, 'processing', null, row.attempt),
      ).resolves.toBe(false);

      const updated = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(updated!.status).toBe('uploading'); // replace state untouched
      expect(updated!.attempt).toBe(replaced.attempt);
    });

    it('complete marks the row completed and clears the blob in one write', async () => {
      const row = await store.insert(params());
      await store.updateStatus(row.id, 'processing');

      await expect(store.complete(row.id, row.attempt)).resolves.toBe(true);

      const updated = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(updated!.status).toBe('completed');
      expect(updated!.error).toBeNull();
      expect(updated!.file).toBeNull();
    });

    it('complete is a no-op for a stale attempt', async () => {
      const row = await store.insert(params());
      await store.insertOrReplace(params()); // bumps the attempt

      await expect(store.complete(row.id, row.attempt)).resolves.toBe(false);

      const updated = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(updated!.status).toBe('uploading');
      expect(updated!.file).toEqual(Buffer.from('raw-bytes'));
    });

    it('startRetry claims a failed row and bumps its attempt', async () => {
      const row = await store.insert(params());
      await store.updateStatus(row.id, 'failed', 'boom');

      const retryRow = await store.startRetry(row.id, row.attempt);

      expect(retryRow).toMatchObject({
        id: row.id,
        status: 'uploading',
        error: null,
        attempt: row.attempt + 1,
      });
    });

    it('startRetry loses the race when the attempt already moved', async () => {
      const row = await store.insert(params());
      await store.updateStatus(row.id, 'failed', 'boom');
      // A concurrent retry/re-upload already moved the row to a new attempt
      await store.insertOrReplace(params());

      await expect(
        store.startRetry(row.id, row.attempt),
      ).resolves.toBeUndefined();

      const updated = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(updated!.attempt).toBe(2); // not bumped to 3
    });
  });

  describe('rename', () => {
    it('updates the title', async () => {
      await store.insert(params());

      await store.rename(SESSION, 'Test Doc', 'Renamed Doc');

      expect(
        await store.findBySessionAndTitle(SESSION, 'Test Doc'),
      ).toBeUndefined();
      const renamed = await store.findBySessionAndTitle(SESSION, 'Renamed Doc');
      expect(renamed).toBeDefined();
    });

    it('throws ConflictError when the new title is taken', async () => {
      await store.insert(params());
      await store.insert(params({ title: 'Other Doc', file_name: 'o.pdf' }));

      await expect(
        store.rename(SESSION, 'Test Doc', 'Other Doc'),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('delete', () => {
    it('removes the row and returns the count', async () => {
      await store.insert(params());

      await expect(store.delete(SESSION, 'Test Doc')).resolves.toBe(1);
      expect(db.rows).toHaveLength(0);
    });

    it('returns 0 for a missing document', async () => {
      await expect(store.delete(SESSION, 'Nope')).resolves.toBe(0);
    });
  });

  describe('deleteBySession', () => {
    it('removes every row of the session only', async () => {
      await store.insert(params());
      await store.insert(params({ title: 'Doc B', file_name: 'b.pdf' }));
      await store.insert(params({ session_id: 'vs-session-2' }));

      await expect(store.deleteBySession(SESSION)).resolves.toBe(2);
      expect(db.rows).toHaveLength(1);
      expect(db.rows[0].session_id).toBe('vs-session-2');
    });
  });

  describe('markStaleProcessingFailed', () => {
    it('marks uploading and processing rows failed, leaving terminal rows alone', async () => {
      const uploading = await store.insert(params());
      const processing = await store.insert(
        params({ title: 'Doc B', file_name: 'b.pdf' }),
      );
      const completed = await store.insert(
        params({ title: 'Doc C', file_name: 'c.pdf' }),
      );
      await store.updateStatus(processing.id, 'processing');
      await store.updateStatus(completed.id, 'completed');

      const count = await store.markStaleProcessingFailed();

      expect(count).toBe(2);
      expect(
        await store.findBySessionAndTitle(SESSION, 'Test Doc'),
      ).toMatchObject({ status: 'failed', id: uploading.id });
      expect(await store.findBySessionAndTitle(SESSION, 'Doc B')).toMatchObject(
        {
          status: 'failed',
        },
      );
      expect(await store.findBySessionAndTitle(SESSION, 'Doc C')).toMatchObject(
        {
          status: 'completed',
        },
      );
    });

    it('uses the provided message', async () => {
      await store.insert(params());
      await store.markStaleProcessingFailed('custom message');

      const row = await store.findBySessionAndTitle(SESSION, 'Test Doc');
      expect(row!.error).toBe('custom message');
    });

    it('skips recently-touched rows when a staleness cutoff is given', async () => {
      const fresh = await store.insert(params());
      const stale = await store.insert(
        params({ title: 'Doc B', file_name: 'b.pdf' }),
      );
      // Backdate Doc B past the cutoff, like a document interrupted by a
      // restart of another replica
      db.rows.find(r => r.id === stale.id)!.updated_at = new Date(
        Date.now() - 11 * 60 * 1000,
      ).toISOString();

      const count = await store.markStaleProcessingFailed(
        undefined,
        new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      );

      expect(count).toBe(1);
      expect(
        await store.findBySessionAndTitle(SESSION, fresh.title),
      ).toMatchObject({ status: 'uploading' });
      expect(
        await store.findBySessionAndTitle(SESSION, stale.title),
      ).toMatchObject({ status: 'failed' });
    });
  });

  describe('countBySession', () => {
    it('counts the session rows', async () => {
      await store.insert(params());
      await store.insert(params({ title: 'Doc B', file_name: 'b.pdf' }));
      await store.insert(params({ session_id: 'vs-session-2' }));

      await expect(store.countBySession(SESSION)).resolves.toBe(2);
    });
  });
});
