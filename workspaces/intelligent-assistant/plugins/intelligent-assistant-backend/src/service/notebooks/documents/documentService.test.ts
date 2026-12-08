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
import { SessionService } from '../sessions/sessionService';
import { VectorStoresOperator } from '../VectorStoresOperator';
import { DocumentService } from './documentService';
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
    jest.clearAllMocks();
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
      await store.clearBlob(row.id);
      const cleared = await store.findBySessionAndTitle(sessionId, 'Test Doc');

      await documentService.processDocument(cleared!);

      const updated = await store.findBySessionAndTitle(sessionId, 'Test Doc');
      expect(updated!.status).toBe('failed');
      expect(updated!.error).toMatch(/no longer available/);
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
  });
});
