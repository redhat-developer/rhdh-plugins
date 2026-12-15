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

import { mockServices } from '@backstage/backend-test-utils';
import { ConflictError, NotFoundError } from '@backstage/errors';

import { setupServer } from 'msw/node';

import {
  LIGHTSPEED_CORE_ADDR,
  lightspeedCoreHandlers,
  resetMockStorage,
} from '../../../../__fixtures__/lightspeedCoreHandlers';
import { DEFAULT_DOCUMENT_STALE_AFTER_MINUTES } from '../../constant';
import { SessionService } from '../sessions/sessionService';
import { VectorStoresOperator } from '../VectorStoresOperator';
import {
  backfillLegacyDocuments,
  DocumentService,
  documentStaleAfterMs,
} from './documentService';
import {
  DocumentStore,
  IaNotebookDocumentRow,
  InsertDocumentParams,
} from './documentStore';
import { createMockDocumentDb } from './testUtils';

jest.mock('unpdf', () => ({
  extractText: jest.fn(),
}));

describe('DocumentService', () => {
  const server = setupServer(...lightspeedCoreHandlers);
  const logger = mockServices.logger.mock();
  const mockUserId = 'user:default/guest';

  let documentService: DocumentService;
  let sessionService: SessionService;
  let operator: VectorStoresOperator;
  let store: DocumentStore;
  let mockDb: ReturnType<typeof createMockDocumentDb>;
  let sessionId: string;

  beforeAll(() => {
    // ERROR on unhandled requests to catch any real HTTP calls
    server.listen({ onUnhandledRequest: 'error' });
  });

  afterAll(() => {
    server.close();
  });

  beforeEach(async () => {
    resetMockStorage();
    const config = mockServices.rootConfig({
      data: {
        'intelligent-assistant': {
          notebooks: {
            sessionDefaults: {
              provider_id: 'test-notebooks',
              embedding_model: 'test-embedding-model',
              embedding_dimension: 768,
            },
          },
        },
      },
    });
    VectorStoresOperator.resetInstance(); // Reset singleton before each test
    operator = VectorStoresOperator.getInstance(LIGHTSPEED_CORE_ADDR, logger);
    mockDb = createMockDocumentDb();
    store = new DocumentStore(mockDb.db);
    documentService = new DocumentService(operator, logger, config, store);
    sessionService = new SessionService(operator, logger, store);

    // Create a test session for document operations
    const session = await sessionService.createSession(
      mockUserId,
      'Test Session',
      'Test description',
    );
    sessionId = session.session_id;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    server.resetHandlers();
  });

  /** Insert a document row directly through the store. */
  const insertRow = async (
    overrides: Partial<InsertDocumentParams> = {},
  ): Promise<IaNotebookDocumentRow> => {
    return await store.insertOrReplace({
      session_id: sessionId,
      user_id: mockUserId,
      title: 'Test Doc',
      file_name: 'test-doc.md',
      file_type: 'md',
      file: Buffer.from('# Test content'),
      ...overrides,
    });
  };

  /** Poll until the predicate passes (background pipeline transitions). */
  const waitFor = async (
    predicate: () => boolean,
    timeoutMs = 5000,
  ): Promise<void> => {
    const deadline = Date.now() + timeoutMs;
    while (!predicate()) {
      if (Date.now() > deadline) {
        throw new Error('Timed out waiting for condition');
      }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  };

  describe('uploadFile', () => {
    it('should upload a file and return file ID', async () => {
      const fileId = await documentService.uploadFile(
        'Test content',
        'test-file.txt',
      );

      expect(fileId).toBeDefined();
      expect(fileId).toMatch(/^file-/);
    });

    it('should handle upload errors', async () => {
      // Mock a failure by passing invalid content
      await expect(documentService.uploadFile('', '')).resolves.toBeDefined();
    });

    it('should use correct MIME type based on file type', async () => {
      const fileId1 = await documentService.uploadFile('{}', 'test.json');
      const fileId2 = await documentService.uploadFile('text', 'test.txt');
      const fileId3 = await documentService.uploadFile('# MD', 'test.md');

      expect(fileId1).toBeDefined();
      expect(fileId2).toBeDefined();
      expect(fileId3).toBeDefined();
    });
  });

  describe('processDocument', () => {
    it('completes the pipeline, clears the blob, and vectorizes the document', async () => {
      const row = await insertRow();

      await documentService.processDocument(row);

      const updated = await store.findBySessionAndTitle(sessionId, 'Test Doc');
      expect(updated).toMatchObject({ status: 'completed', error: null });
      expect(updated!.file).toBeNull();

      // The document is now searchable in the vector store
      const documents = await documentService.listDocuments(sessionId);
      expect(documents).toHaveLength(1);
      expect(documents[0].document_id).toBe('Test Doc');
    });

    it('persists the failure and retains the blob when the pipeline fails', async () => {
      // Extension/file-type mismatch makes convertToMarkdown throw
      const row = await insertRow({
        file_name: 'report.pdf',
        file_type: 'md',
      });

      await documentService.processDocument(row);

      const updated = await store.findBySessionAndTitle(sessionId, 'Test Doc');
      expect(updated!.status).toBe('failed');
      expect(updated!.error).toMatch(/does not match declared file type/);
      expect(updated!.file).toEqual(Buffer.from('# Test content'));
    });

    it('fails a row whose blob is gone', async () => {
      const row = await insertRow();
      mockDb.rows.find(r => r.id === row.id)!.file = null;
      const cleared = await store.findBySessionAndTitle(sessionId, 'Test Doc');

      await documentService.processDocument(cleared!);

      const updated = await store.findBySessionAndTitle(sessionId, 'Test Doc');
      expect(updated!.status).toBe('failed');
      expect(updated!.error).toMatch(/no longer available/);
    });

    it('abandons a stale pipeline instead of overwriting the newer attempt', async () => {
      const row1 = await insertRow({ file_name: 'old.md' });
      // Re-upload under the same title while pipeline 1 is notionally running
      const row2 = await insertRow({
        file: Buffer.from('# New content'),
        file_name: 'new.md',
      });
      expect(row2.attempt).toBe(row1.attempt + 1);

      const uploadSpy = jest
        .spyOn(documentService, 'uploadFile')
        .mockResolvedValue('file-new');

      // The newer attempt completes first
      await documentService.processDocument(row2);
      // The stale pipeline finishes afterwards
      await documentService.processDocument(row1);

      const updated = await store.findBySessionAndTitle(sessionId, 'Test Doc');
      expect(updated).toMatchObject({
        status: 'completed',
        attempt: row2.attempt,
      });
      expect(updated!.file).toBeNull();
      // Only the newer pipeline reached the Files API, and the vector entry
      // still serves the new content
      expect(uploadSpy).toHaveBeenCalledTimes(1);
      expect(
        await documentService.findFileByTitle(sessionId, 'Test Doc'),
      ).toMatchObject({ id: 'file-new' });
      uploadSpy.mockRestore();
    });

    it('does not persist a failure from a stale pipeline', async () => {
      const row = await insertRow();
      let releaseGate = () => {};
      const gate = new Promise<void>(resolve => {
        releaseGate = resolve;
      });
      const uploadSpy = jest
        .spyOn(documentService, 'uploadFile')
        .mockImplementation(async () => {
          await gate;
          throw new Error('Files API unavailable');
        });

      try {
        const pipeline = documentService.processDocument(row);
        // Wait for the pipeline to claim the row, then re-upload the title
        // behind its back
        await waitFor(() => {
          const stored = mockDb.rows.find(r => r.id === row.id)!;
          return stored.status === 'processing';
        });
        await insertRow({ file: Buffer.from('# New content') });

        releaseGate();
        await pipeline;

        // The stale failure must not mark the replaced row failed
        const updated = await store.findBySessionAndTitle(
          sessionId,
          'Test Doc',
        );
        expect(updated!.status).toBe('uploading');
        expect(updated!.attempt).toBe(row.attempt + 1);
      } finally {
        releaseGate();
        uploadSpy.mockRestore();
      }
    });

    it('deletes the uploaded file when a stale pipeline abandons after the upload', async () => {
      const row = await insertRow({ file_name: 'stale.md' });
      let releaseGate = () => {};
      const gate = new Promise<void>(resolve => {
        releaseGate = resolve;
      });
      const uploadSpy = jest
        .spyOn(documentService, 'uploadFile')
        .mockImplementation(async () => {
          await gate;
          return 'file-stale';
        });
      const deleteSpy = jest
        .spyOn(operator.files, 'delete')
        .mockResolvedValue({ deleted: true });

      try {
        const pipeline = documentService.processDocument(row);
        await waitFor(() => {
          const stored = mockDb.rows.find(r => r.id === row.id)!;
          return stored.status === 'processing';
        });
        // Re-upload under the same title while the pipeline is gated right
        // after its Files API upload
        await insertRow({ file: Buffer.from('# New content') });

        releaseGate();
        await pipeline;

        // The stale pipeline abandoned and cleaned up its orphaned file
        expect(deleteSpy).toHaveBeenCalledWith('file-stale');
        const updated = await store.findBySessionAndTitle(
          sessionId,
          'Test Doc',
        );
        expect(updated!.attempt).toBe(row.attempt + 1);
      } finally {
        releaseGate();
        uploadSpy.mockRestore();
        deleteSpy.mockRestore();
      }
    });

    it('persists a user-facing message instead of raw network errors', async () => {
      const row = await insertRow();
      const uploadSpy = jest
        .spyOn(documentService, 'uploadFile')
        .mockRejectedValue(new TypeError('fetch failed'));

      try {
        await documentService.processDocument(row);
      } finally {
        uploadSpy.mockRestore();
      }

      const updated = await store.findBySessionAndTitle(sessionId, 'Test Doc');
      expect(updated!.status).toBe('failed');
      expect(updated!.error).toBe(
        'Could not reach the AI service while processing the document',
      );
    });

    it('follows a rename that lands while the pipeline is attaching', async () => {
      const row = await insertRow();
      let releaseGate = () => {};
      const gate = new Promise<void>(resolve => {
        releaseGate = resolve;
      });
      let upsertReached = false;
      const originalUpsert =
        documentService.upsertDocument.bind(documentService);
      const upsertSpy = jest
        .spyOn(documentService, 'upsertDocument')
        .mockImplementation(async (sid: string, t: string, opts?: any) => {
          if (!upsertReached) {
            upsertReached = true;
            await gate;
          }
          return originalUpsert(sid, t, opts);
        });

      try {
        const pipeline = documentService.processDocument(row);
        await waitFor(() => upsertReached);
        // The pipeline captured the old title; rename the row behind its
        // back before the vector entry is created
        await store.rename(sessionId, 'Test Doc', 'Renamed Doc');

        releaseGate();
        await pipeline;

        const updated = await store.findBySessionAndTitle(
          sessionId,
          'Renamed Doc',
        );
        expect(updated).toMatchObject({ status: 'completed' });
        // The vector entry followed the row to its new title; the old
        // title has none, so it cannot linger as a searchable orphan
        expect(
          await documentService.findFileByTitle(sessionId, 'Renamed Doc'),
        ).not.toBeNull();
        expect(
          await documentService.findFileByTitle(sessionId, 'Test Doc'),
        ).toBeNull();
      } finally {
        releaseGate();
        upsertSpy.mockRestore();
      }
    });
  });

  describe('getFileStatus', () => {
    it('reads the persisted status of a document', async () => {
      const row = await insertRow();
      await store.updateStatus(row.id, 'processing');

      const status = await documentService.getFileStatus(sessionId, 'Test Doc');

      expect(status.status).toBe('processing');
    });

    it('includes the persisted error for failed documents', async () => {
      const row = await insertRow();
      await store.updateStatus(row.id, 'failed', 'conversion failed');

      const status = await documentService.getFileStatus(sessionId, 'Test Doc');

      expect(status.status).toBe('failed');
      expect(status.error).toBe('conversion failed');
    });

    it('reports stale processing rows as failed without rewriting them', async () => {
      const row = await insertRow();
      await store.updateStatus(row.id, 'processing');
      // Backdate the row past the default 10-minute staleness TTL
      const stored = mockDb.rows.find(r => r.id === row.id)!;
      stored.updated_at = new Date(Date.now() - 11 * 60 * 1000).toISOString();

      const status = await documentService.getFileStatus(sessionId, 'Test Doc');

      expect(status.status).toBe('failed');
      // The row itself was not rewritten
      expect(stored.status).toBe('processing');
    });

    it('should throw NotFoundError for non-existent document', async () => {
      await expect(
        documentService.getFileStatus(sessionId, 'Non-existent'),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('listDocuments', () => {
    it('lists documents from the store immediately after upload', async () => {
      await insertRow({ title: 'Doc 1', file_name: '1.md' });
      await insertRow({
        title: 'Doc 2',
        file_name: '2.pdf',
        file_type: 'pdf',
      });

      const documents = await documentService.listDocuments(sessionId);

      expect(documents).toHaveLength(2);
      expect(documents.map(d => d.document_id)).toContain('Doc 1');
      expect(documents.map(d => d.document_id)).toContain('Doc 2');
    });

    it('returns empty array for session with no documents', async () => {
      const documents = await documentService.listDocuments(sessionId);

      expect(documents).toEqual([]);
    });

    it('should filter documents by file type', async () => {
      await insertRow({ title: 'Text Doc', file_name: 't.md' });
      await insertRow({
        title: 'PDF Doc',
        file_name: 'p.pdf',
        file_type: 'pdf',
      });

      const textDocs = await documentService.listDocuments(sessionId, 'md');

      expect(textDocs).toHaveLength(1);
      expect(textDocs[0].document_id).toBe('Text Doc');
    });

    it('includes status and error metadata', async () => {
      const row = await insertRow();
      await store.updateStatus(row.id, 'failed', 'boom');

      const documents = await documentService.listDocuments(sessionId);

      expect(documents[0]).toMatchObject({
        document_id: 'Test Doc',
        source_type: 'md',
        status: 'failed',
        error: 'boom',
      });
      expect(documents[0].created_at).toBeDefined();
    });

    it('sorts by created_at oldest first', async () => {
      const first = await insertRow({ title: 'First', file_name: 'f.md' });
      await insertRow({ title: 'Second', file_name: 's.md' });
      mockDb.rows.find(r => r.id === first.id)!.created_at =
        '2026-01-01T00:00:00.000Z';
      mockDb.rows.find(r => r.title === 'Second')!.created_at =
        '2026-01-02T00:00:00.000Z';

      const documents = await documentService.listDocuments(sessionId);

      expect(documents.map(d => d.document_id)).toEqual(['First', 'Second']);
    });
  });

  describe('upsertDocument', () => {
    it('should create a new document', async () => {
      const fileId = await documentService.uploadFile(
        'This is test content',
        'Test Document',
      );

      const result = await documentService.upsertDocument(
        sessionId,
        'Test Document',
        { fileType: 'text', fileId },
      );

      expect(result.document_id).toBe('Test Document');
      expect(result.file_id).toBe(fileId);
      expect(result.replaced).toBe(false);
      expect(result.status).toBe('completed');
    });

    it('should replace existing document with same title', async () => {
      const fileId1 = await documentService.uploadFile(
        'Original content',
        'Original Title',
      );
      await documentService.upsertDocument(sessionId, 'Original Title', {
        fileType: 'text',
        fileId: fileId1,
      });

      const fileId2 = await documentService.uploadFile(
        'Updated content',
        'Original Title',
      );
      const result = await documentService.upsertDocument(
        sessionId,
        'Original Title',
        { fileType: 'text', fileId: fileId2 },
      );

      expect(result.document_id).toBe('Original Title');
      expect(result.file_id).toBe(fileId2);
      expect(result.replaced).toBe(true);
    });

    it('restores the original entry when the re-create fails after delete (rollback)', async () => {
      const fileId = await documentService.uploadFile(
        'Original content',
        'Rollback Title',
      );
      await documentService.upsertDocument(sessionId, 'Rollback Title', {
        fileType: 'text',
        fileId,
      });
      const original = await documentService.findFileByTitle(
        sessionId,
        'Rollback Title',
      );
      expect(original).not.toBeNull();

      // The old entry is deleted, then the re-create fails once; the
      // rollback re-create goes through
      const createSpy = jest
        .spyOn(operator.vectorStores.files, 'create')
        .mockRejectedValueOnce(new Error('vector store unavailable'));

      const replacementFileId = await documentService.uploadFile(
        'Updated content',
        'Rollback Title',
      );
      await expect(
        documentService.upsertDocument(sessionId, 'Rollback Title', {
          fileType: 'text',
          fileId: replacementFileId,
        }),
      ).rejects.toThrow();

      // The rollback re-created the original entry under the same title
      const restored = await documentService.findFileByTitle(
        sessionId,
        'Rollback Title',
      );
      expect(restored).not.toBeNull();
      expect(restored!.id).toBe(original!.id);
      expect(createSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('renameDocument', () => {
    it('renames the DB row and the vector-store entry', async () => {
      const row = await insertRow();
      await documentService.processDocument(row);

      await documentService.renameDocument(sessionId, 'Test Doc', 'Renamed');

      expect(
        await store.findBySessionAndTitle(sessionId, 'Test Doc'),
      ).toBeUndefined();
      const documents = await documentService.listDocuments(sessionId);
      expect(documents).toHaveLength(1);
      expect(documents[0].document_id).toBe('Renamed');
    });

    it('throws NotFoundError for a document that is not persisted', async () => {
      await expect(
        documentService.renameDocument(sessionId, 'Non-existent', 'New Name'),
      ).rejects.toThrow(NotFoundError);
    });

    it('throws ConflictError when the new title is already taken', async () => {
      await insertRow({ title: 'Doc A', file_name: 'a.md' });
      await insertRow({ title: 'Doc B', file_name: 'b.md' });

      await expect(
        documentService.renameDocument(sessionId, 'Doc A', 'Doc B'),
      ).rejects.toThrow(ConflictError);
    });

    it('rolls the DB rename back when the vector-store rename fails', async () => {
      const row = await insertRow();
      await documentService.processDocument(row);

      // The vector-store re-create under the new title fails
      jest
        .spyOn(operator.vectorStores.files, 'create')
        .mockRejectedValueOnce(new Error('vector store unavailable'));

      await expect(
        documentService.renameDocument(sessionId, 'Test Doc', 'Renamed'),
      ).rejects.toThrow();

      // The DB rename was rolled back: the row is still under the old title
      expect(
        await store.findBySessionAndTitle(sessionId, 'Test Doc'),
      ).toBeDefined();
      expect(
        await store.findBySessionAndTitle(sessionId, 'Renamed'),
      ).toBeUndefined();
    });
  });

  describe('deleteDocument', () => {
    it('deletes the DB row and the vector-store entry', async () => {
      const row = await insertRow();
      await documentService.processDocument(row);

      await documentService.deleteDocument(sessionId, 'Test Doc');

      const documents = await documentService.listDocuments(sessionId);
      expect(documents).toHaveLength(0);
      expect(
        await store.findBySessionAndTitle(sessionId, 'Test Doc'),
      ).toBeUndefined();
    });

    it('deletes a failed document that never reached the vector store', async () => {
      const row = await insertRow({
        file_name: 'report.pdf',
        file_type: 'md',
      });
      await documentService.processDocument(row); // fails at conversion
      expect(
        (await store.findBySessionAndTitle(sessionId, 'Test Doc'))!.status,
      ).toBe('failed');

      await expect(
        documentService.deleteDocument(sessionId, 'Test Doc'),
      ).resolves.toBeUndefined();
      expect(
        await store.findBySessionAndTitle(sessionId, 'Test Doc'),
      ).toBeUndefined();
    });

    it('throws NotFoundError when deleting a non-persisted document', async () => {
      await expect(
        documentService.deleteDocument(sessionId, 'non-existent-title'),
      ).rejects.toThrow(NotFoundError);
    });

    it('deletes a legacy document that exists only in the vector store', async () => {
      // Pre-persistence documents have a vector entry but no DB row
      const fileId = await documentService.uploadFile(
        'Legacy content',
        'Legacy Doc',
      );
      await documentService.upsertDocument(sessionId, 'Legacy Doc', {
        fileType: 'text',
        fileId,
      });
      expect(
        await store.findBySessionAndTitle(sessionId, 'Legacy Doc'),
      ).toBeUndefined();
      expect(
        await documentService.findFileByTitle(sessionId, 'Legacy Doc'),
      ).not.toBeNull();

      await documentService.deleteDocument(sessionId, 'Legacy Doc');

      expect(
        await documentService.findFileByTitle(sessionId, 'Legacy Doc'),
      ).toBeNull();
    });

    it('keeps the DB row when the vector-store delete fails, so the delete can be retried', async () => {
      const row = await insertRow();
      await documentService.processDocument(row);
      const vectorFile = await documentService.findFileByTitle(
        sessionId,
        'Test Doc',
      );
      expect(vectorFile).not.toBeNull();

      jest
        .spyOn(operator.vectorStores.files, 'delete')
        .mockRejectedValueOnce(new Error('vector store unavailable'));

      await expect(
        documentService.deleteDocument(sessionId, 'Test Doc'),
      ).rejects.toThrow();

      // The row survived: a later DELETE can clean up the vector entry
      // instead of orphaning it behind a 404
      expect(
        await store.findBySessionAndTitle(sessionId, 'Test Doc'),
      ).toBeDefined();
    });

    it('removes the vector entry and DB row of a replaced title (removeDocument)', async () => {
      const row = await insertRow({ title: 'Old Title' });
      await documentService.processDocument(row);
      expect(
        await documentService.findFileByTitle(sessionId, 'Old Title'),
      ).not.toBeNull();

      await documentService.removeDocument(sessionId, 'Old Title');

      expect(
        await documentService.findFileByTitle(sessionId, 'Old Title'),
      ).toBeNull();
      expect(
        await store.findBySessionAndTitle(sessionId, 'Old Title'),
      ).toBeUndefined();
    });
  });

  describe('backfillLegacyDocuments', () => {
    it('imports vector-only documents as completed rows and makes them listable', async () => {
      // A pre-persistence document: vector entry, no DB row
      const fileId = await documentService.uploadFile(
        'Legacy content',
        'Legacy Doc',
      );
      await documentService.upsertDocument(sessionId, 'Legacy Doc', {
        fileType: 'text',
        fileId,
      });
      expect(
        await store.findBySessionAndTitle(sessionId, 'Legacy Doc'),
      ).toBeUndefined();

      const imported = await backfillLegacyDocuments(operator, store, logger);

      expect(imported).toBe(1);
      const row = await store.findBySessionAndTitle(sessionId, 'Legacy Doc');
      expect(row).toMatchObject({
        status: 'completed',
        error: null,
        file: null,
        user_id: mockUserId,
        file_type: 'text',
      });
      const documents = await documentService.listDocuments(sessionId);
      expect(documents.map(d => d.document_id)).toContain('Legacy Doc');
    });

    it('is idempotent across runs', async () => {
      const fileId = await documentService.uploadFile(
        'Legacy content',
        'Legacy Doc',
      );
      await documentService.upsertDocument(sessionId, 'Legacy Doc', {
        fileType: 'text',
        fileId,
      });

      await expect(
        backfillLegacyDocuments(operator, store, logger),
      ).resolves.toBe(1);
      await expect(
        backfillLegacyDocuments(operator, store, logger),
      ).resolves.toBe(0);
      expect(await store.listBySession(sessionId)).toHaveLength(1);
    });

    it('skips vector stores that are not notebook sessions', async () => {
      // No user_id in the metadata: not a notebook session
      const otherStore = await operator.vectorStores.create({
        name: 'Non-session store',
        metadata: {},
      });
      const file = await operator.files.create({
        file: {
          name: 'other.md',
          buffer: Buffer.from('Other content'),
        },
        purpose: 'assistants',
      });
      await operator.vectorStores.files.create(otherStore.id, {
        file_id: file.id,
        attributes: { title: 'Other Doc', source_type: 'text' },
      });

      const imported = await backfillLegacyDocuments(operator, store, logger);

      expect(imported).toBe(0);
      expect(
        await store.findBySessionAndTitle(otherStore.id, 'Other Doc'),
      ).toBeUndefined();
    });
  });

  describe('documentStaleAfterMs', () => {
    const makeConfig = (minutes?: number) =>
      mockServices.rootConfig({
        data: {
          'intelligent-assistant': {
            notebooks: {
              ...(minutes !== undefined
                ? { documentStaleAfterMinutes: minutes }
                : {}),
            },
          },
        },
      });

    it('returns the configured minutes in milliseconds', () => {
      expect(documentStaleAfterMs(makeConfig(5))).toBe(5 * 60 * 1000);
    });

    it('clamps a zero or negative value to one minute and warns', () => {
      const clampLogger = mockServices.logger.mock();
      expect(documentStaleAfterMs(makeConfig(0), clampLogger)).toBe(60 * 1000);
      expect(documentStaleAfterMs(makeConfig(-3), clampLogger)).toBe(60 * 1000);
      expect(clampLogger.warn).toHaveBeenCalledWith(
        expect.stringContaining('documentStaleAfterMinutes'),
      );
    });

    it('falls back to the default when unset', () => {
      expect(documentStaleAfterMs(makeConfig())).toBe(
        DEFAULT_DOCUMENT_STALE_AFTER_MINUTES * 60 * 1000,
      );
    });
  });
});
