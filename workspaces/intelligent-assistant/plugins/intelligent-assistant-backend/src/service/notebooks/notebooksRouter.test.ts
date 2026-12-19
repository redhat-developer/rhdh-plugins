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
import { AuthorizeResult } from '@backstage/plugin-permission-common';

import express from 'express';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import request from 'supertest';
import { extractText } from 'unpdf';

import { iaNotebooksPermission } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common';

import {
  LIGHTSPEED_CORE_ADDR,
  lightspeedCoreHandlers,
  resetMockStorage,
} from '../../../__fixtures__/lightspeedCoreHandlers';
import { DocumentService } from './documents/documentService';
import { DocumentStore } from './documents/documentStore';
import { createMockDocumentDb } from './documents/testUtils';
import { createNotebooksRouter } from './notebooksRouters';
import { SessionService } from './sessions/sessionService';
import { VectorStoresOperator } from './VectorStoresOperator';

jest.mock('unpdf', () => ({
  extractText: jest.fn(),
}));

const mockUserId = 'user:default/guest';

describe('Notebooks Router', () => {
  const server = setupServer(...lightspeedCoreHandlers);
  let app: express.Application;
  let httpAuth: ReturnType<typeof mockServices.httpAuth>;
  let routerLogger: ReturnType<typeof mockServices.logger.mock>;
  let documentStore: DocumentStore;
  let mockDb: ReturnType<typeof createMockDocumentDb>;

  beforeAll(() => {
    // Only intercept Llama Stack requests, bypass local Express app requests
    server.listen({
      onUnhandledRequest: (req, print) => {
        // Allow requests to localhost Express app (supertest)
        if (req.url.includes('127.0.0.1') || req.url.includes('localhost')) {
          return;
        }
        // Log warnings for unhandled requests instead of throwing
        print.warning();
      },
    });
  });

  afterAll(() => {
    server.close();
  });

  beforeEach(async () => {
    resetMockStorage();
    VectorStoresOperator.resetInstance(); // Reset singleton before each test
    const logger = mockServices.logger.mock();
    routerLogger = logger;
    const config = mockServices.rootConfig({
      data: {
        'intelligent-assistant': {
          servicePort: 7007,
          notebooks: {
            enabled: true,
            queryDefaults: {
              model: 'test-model',
              provider_id: 'test-provider',
            },
            sessionDefaults: {
              provider_id: 'test-notebooks',
              embedding_model: 'test-embedding-model',
              embedding_dimension: 768,
            },
          },
        },
      },
    });

    httpAuth = mockServices.httpAuth();
    const userInfo = mockServices.userInfo.mock({
      getUserInfo: async () => ({
        userEntityRef: mockUserId,
        ownershipEntityRefs: [mockUserId],
      }),
    });
    const permissions = mockServices.permissions.mock({
      authorize: async () => [{ result: AuthorizeResult.ALLOW }],
    });

    mockDb = createMockDocumentDb();
    documentStore = new DocumentStore(mockDb.db);

    const router = await createNotebooksRouter({
      logger,
      config,
      httpAuth,
      userInfo,
      permissions,
      documentStore,
    });

    app = express();
    app.use(router);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    server.resetHandlers();
  });

  describe('GET /health', () => {
    it('should return ok status', async () => {
      const response = await request(app).get('/notebooks/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('Session Management', () => {
    describe('POST /v1/sessions', () => {
      it('should create a new session', async () => {
        const response = await request(app)
          .post('/notebooks/v1/sessions')
          .send({
            name: 'Test Session',
            description: 'Test description',
          });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('success');
        expect(response.body.session.session_id).toBeDefined();
        expect(response.body.session.name).toBe('Test Session');
        expect(response.body.session.description).toBe('Test description');
      });

      it('should return 400 if name is missing', async () => {
        const response = await request(app)
          .post('/notebooks/v1/sessions')
          .send({ description: 'Test' });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('name is required');
      });
    });

    describe('GET /v1/sessions', () => {
      it('should list user sessions', async () => {
        // Create a test session
        await request(app)
          .post('/notebooks/v1/sessions')
          .send({ name: 'Test Session' });

        const response = await request(app).get('/notebooks/v1/sessions');

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('success');
        expect(Array.isArray(response.body.sessions)).toBe(true);
        expect(response.body.sessions.length).toBe(1);
      });
    });

    describe('GET /v1/sessions/:sessionId', () => {
      it('should return 404 for non-existing session', async () => {
        const response = await request(app).get(
          '/notebooks/v1/sessions/non-existing-session-id',
        );

        expect(response.status).toBe(404);
        expect(response.body.status).toBe('error');
      });

      it('should retrieve an existing session', async () => {
        const createResponse = await request(app)
          .post('/notebooks/v1/sessions')
          .send({ name: 'Test Session' });

        const sessionId = createResponse.body.session.session_id;
        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}`,
        );

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('success');
        expect(response.body.session.session_id).toBe(sessionId);
        expect(response.body.session.name).toBe('Test Session');
      });
    });

    describe('PUT /v1/sessions/:sessionId', () => {
      it('should return 404 for non-existing session', async () => {
        const response = await request(app)
          .put('/notebooks/v1/sessions/non-existing-session-id')
          .send({ name: 'Updated Name' });

        expect(response.status).toBe(404);
        expect(response.body.status).toBe('error');
      });

      it('should update session', async () => {
        const createResponse = await request(app)
          .post('/notebooks/v1/sessions')
          .send({ name: 'Original Name' });

        const sessionId = createResponse.body.session.session_id;
        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}`)
          .send({ name: 'Updated Name' });

        expect(response.status).toBe(200);
        expect(response.body.session.name).toBe('Updated Name');
      });
    });

    describe('DELETE /v1/sessions/:sessionId', () => {
      it('should return 404 for non-existing session', async () => {
        const response = await request(app).delete(
          '/notebooks/v1/sessions/non-existing-session-id',
        );

        expect(response.status).toBe(404);
        expect(response.body.status).toBe('error');
      });

      it('should delete session', async () => {
        const createResponse = await request(app)
          .post('/notebooks/v1/sessions')
          .send({ name: 'Test Session' });

        const sessionId = createResponse.body.session.session_id;

        const response = await request(app).delete(
          `/notebooks/v1/sessions/${sessionId}`,
        );

        expect(response.status).toBe(200);
        expect(response.body.message).toContain('deleted successfully');

        // Verify deletion
        const listResponse = await request(app).get('/notebooks/v1/sessions');
        expect(listResponse.body.sessions).toHaveLength(0);
      });
    });
  });

  describe('Document Management', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post('/notebooks/v1/sessions')
        .send({ name: 'Test Session' });
      sessionId = response.body.session.session_id;
    });

    /** Poll the document status endpoint until predicate passes. */
    const waitForDocumentStatus = async (
      title: string,
      predicate: (body: any) => boolean,
      timeoutMs = 5000,
    ): Promise<any> => {
      const deadline = Date.now() + timeoutMs;
      for (;;) {
        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent(title)}/status`,
        );
        if (response.status === 200 && predicate(response.body)) {
          return response.body;
        }
        if (Date.now() > deadline) {
          throw new Error(
            `Timed out waiting for document status: ${JSON.stringify(response.body)}`,
          );
        }
        await new Promise(resolve => setTimeout(resolve, 25));
      }
    };

    describe('Document read request counts', () => {
      const documentTitle = 'Counted Document';
      let upstreamReads: string[];

      const recordUpstreamRead = ({
        request: upstreamRequest,
      }: {
        request: Request;
      }) => {
        const url = new URL(upstreamRequest.url);
        if (
          upstreamRequest.method === 'GET' &&
          url.origin === LIGHTSPEED_CORE_ADDR &&
          url.pathname.startsWith(`/v1/vector-stores/${sessionId}`)
        ) {
          upstreamReads.push(url.pathname);
        }
      };

      beforeEach(async () => {
        const operator = VectorStoresOperator.getInstance(
          LIGHTSPEED_CORE_ADDR,
          mockServices.logger.mock(),
        );
        const file = await operator.files.create({
          file: { name: 'counted.md', buffer: Buffer.from('Test content') },
          purpose: 'assistants',
        });
        // Finish fixture setup before counting reads; upload attachment is asynchronous.
        await operator.vectorStores.files.create(sessionId, {
          file_id: file.id,
          attributes: { title: documentTitle, source_type: 'text' },
        });
        // The DB row is the source of truth for listing/status/counts
        const row = await documentStore.insertOrReplace({
          session_id: sessionId,
          user_id: mockUserId,
          title: documentTitle,
          file_name: 'counted.md',
          file_type: 'text',
          file: Buffer.from('Test content'),
        });
        await documentStore.updateStatus(row.id, 'completed');

        upstreamReads = [];
        server.events.on('request:match', recordUpstreamRead);
      });

      afterEach(() => {
        server.events.removeListener('request:match', recordUpstreamRead);
      });

      it('should check ownership and list documents without vector-store document reads', async () => {
        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );

        expect(response.status).toBe(200);
        expect(response.body.documents).toEqual([
          expect.objectContaining({
            document_id: documentTitle,
            status: 'completed',
          }),
        ]);
        expect(upstreamReads).toEqual([`/v1/vector-stores/${sessionId}`]);
      });

      it('should check ownership and read document status without vector-store document reads', async () => {
        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent(documentTitle)}/status`,
        );

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          status: 'completed',
          document_id: documentTitle,
          session_id: sessionId,
        });
        expect(upstreamReads).toEqual([`/v1/vector-stores/${sessionId}`]);
      });

      it('should still populate the document count when reading session details', async () => {
        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}`,
        );

        expect(response.status).toBe(200);
        expect(response.body.session.document_count).toBe(1);
        expect(upstreamReads).toEqual([`/v1/vector-stores/${sessionId}`]);
      });

      it('should update a session with one metadata read while retaining its count and embedding settings', async () => {
        const operator = VectorStoresOperator.getInstance(
          LIGHTSPEED_CORE_ADDR,
          mockServices.logger.mock(),
        );
        const vectorStore = await operator.vectorStores.retrieve(sessionId);
        let updateBody: unknown;
        server.use(
          http.get(
            `${LIGHTSPEED_CORE_ADDR}/v1/vector-stores/${sessionId}`,
            () =>
              HttpResponse.json({
                ...vectorStore,
                embedding_model: 'preserved-embedding-model',
                embedding_dimension: 384,
              }),
          ),
          http.put(
            `${LIGHTSPEED_CORE_ADDR}/v1/vector-stores/${sessionId}`,
            async ({ request: upstreamRequest }) => {
              updateBody = await upstreamRequest.json();
              return HttpResponse.json({ id: sessionId });
            },
          ),
        );
        upstreamReads = [];

        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}`)
          .send({ name: 'Renamed Notebook' });

        expect(response.status).toBe(200);
        expect(response.body.session).toMatchObject({
          name: 'Renamed Notebook',
          user_id: mockUserId,
          document_count: 1,
        });
        expect(updateBody).toMatchObject({
          embedding_model: 'preserved-embedding-model',
          embedding_dimension: 384,
          metadata: { name: 'Renamed Notebook', user_id: mockUserId },
        });
        expect(upstreamReads).toEqual([`/v1/vector-stores/${sessionId}`]);
      });

      it('should list files only once when deleting a session', async () => {
        const response = await request(app).delete(
          `/notebooks/v1/sessions/${sessionId}`,
        );

        expect(response.status).toBe(200);
        expect(upstreamReads).toEqual([
          `/v1/vector-stores/${sessionId}`,
          `/v1/vector-stores/${sessionId}/files`,
        ]);
      });

      it('should query without a document-count lookup', async () => {
        server.use(
          http.post(
            `${LIGHTSPEED_CORE_ADDR}/v1/responses`,
            () =>
              new HttpResponse('data: [DONE]\n\n', {
                headers: { 'Content-Type': 'text/event-stream' },
              }),
          ),
        );

        const response = await request(app)
          .post(`/notebooks/v1/sessions/${sessionId}/query`)
          .send({ query: 'What is in this notebook?' });

        expect(response.status).toBe(200);
        expect(upstreamReads).toEqual([`/v1/vector-stores/${sessionId}`]);
      });

      it('should reject another owner before listing any documents', async () => {
        const operator = VectorStoresOperator.getInstance(
          LIGHTSPEED_CORE_ADDR,
          mockServices.logger.mock(),
        );
        await operator.vectorStores.update(sessionId, {
          metadata: { user_id: 'user:default/other' },
        });

        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent(documentTitle)}/status`,
        );

        expect(response.status).toBe(403);
        expect(upstreamReads).toEqual([`/v1/vector-stores/${sessionId}`]);
      });
    });

    describe('PUT /v1/sessions/:sessionId/documents', () => {
      it('should create a document', async () => {
        // Upload validation must not load an unused document count.
        const readSession = jest.spyOn(SessionService.prototype, 'readSession');
        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Test Document')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Test content'), 'test.txt');

        expect(response.status).toBe(202);
        expect(response.body.status).toBe('processing');
        expect(response.body.document_id).toBe('Test Document');
        expect(response.body.session_id).toBe(sessionId);
        expect(readSession).not.toHaveBeenCalled();
      });

      it('should return 400 if title missing', async () => {
        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content'), 'test.txt');

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('title is required');
      });

      it('should return 400 for unsupported file type', async () => {
        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Test')
          .field('fileType', 'unsupported')
          .attach('file', Buffer.from('Content'), 'test.txt');

        expect(response.status).toBe(400);
        expect(response.body.error).toContain('Unsupported file type');
      });

      it('should return 400 if title exceeds 255 characters', async () => {
        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'a'.repeat(256))
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content'), 'test.txt');

        expect(response.status).toBe(400);
        expect(response.body.error).toContain('255 characters or less');
        expect(await documentStore.listBySession(sessionId)).toHaveLength(0);
      });

      it('should return 400 if newTitle exceeds 255 characters', async () => {
        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Short')
          .field('newTitle', 'a'.repeat(256))
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content'), 'test.txt');

        expect(response.status).toBe(400);
        expect(response.body.error).toContain('255 characters or less');
      });

      it('should create a document from a pdf', async () => {
        (extractText as jest.Mock).mockResolvedValueOnce({
          totalPages: 1,
          text: 'PDF text',
        });

        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Test PDF')
          .field('fileType', 'pdf')
          .attach('file', Buffer.from('%PDF-1.7'), 'test.pdf');

        expect(response.status).toBe(202);
        expect(response.body.document_id).toBe('Test PDF');
      });

      it('should return 202 without echoing file content when pdf extraction fails, then persist the failure', async () => {
        (extractText as jest.Mock).mockRejectedValueOnce(
          new Error('Invalid PDF structure.'),
        );
        const content = '%PDF-1.4 truncated secret content';

        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Broken PDF')
          .field('fileType', 'pdf')
          .attach('file', Buffer.from(content), 'broken.pdf');

        // The failure now happens in the background pipeline
        expect(response.status).toBe(202);

        const status = await waitForDocumentStatus(
          'Broken PDF',
          body => body.status === 'failed',
        );
        expect(status.error).toContain(
          'Failed to extract text from broken.pdf',
        );
        expect(JSON.stringify(status)).not.toContain(content);
      });

      it('should return 202 after only the DB write and list the document immediately', async () => {
        let releasePipeline = () => {};
        const gate = new Promise<void>(resolve => {
          releasePipeline = resolve;
        });
        const uploadFileSpy = jest
          .spyOn(DocumentService.prototype, 'uploadFile')
          .mockImplementation(async () => {
            await gate;
            return 'file-gated';
          });

        try {
          const response = await request(app)
            .put(`/notebooks/v1/sessions/${sessionId}/documents`)
            .field('title', 'Gated Doc')
            .field('fileType', 'txt')
            .attach('file', Buffer.from('Content'), 'gated.txt');

          // Response arrived while the pipeline is still gated
          expect(response.status).toBe(202);
          expect(response.body.status).toBe('processing');
          expect(uploadFileSpy).toHaveBeenCalledTimes(1);

          // The document is already visible with a non-terminal status
          const listResponse = await request(app).get(
            `/notebooks/v1/sessions/${sessionId}/documents`,
          );
          expect(listResponse.body.documents).toEqual([
            expect.objectContaining({
              document_id: 'Gated Doc',
              status: expect.stringMatching(/^(uploading|processing)$/),
            }),
          ]);

          releasePipeline();
          const finalStatus = await waitForDocumentStatus(
            'Gated Doc',
            body => body.status === 'completed',
          );
          expect(finalStatus.error).toBeUndefined();
        } finally {
          releasePipeline();
          uploadFileSpy.mockRestore();
        }
      });

      it('should replace a document re-uploaded under the same title', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Replaced Doc')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Original'), 'replaced.txt');

        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Replaced Doc')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Updated'), 'replaced.txt');

        expect(response.status).toBe(202);

        const listResponse = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );
        expect(listResponse.body.documents).toHaveLength(1);
        expect(listResponse.body.documents[0].document_id).toBe('Replaced Doc');
      });

      it('should remove the old title row and vector entry on an upload with rename', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Notes')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Old content'), 'notes.txt');
        await waitForDocumentStatus(
          'Notes',
          body => body.status === 'completed',
        );

        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Notes')
          .field('newTitle', 'Notes v2')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('New content'), 'notes-v2.txt');

        expect(response.status).toBe(202);
        expect(response.body.document_id).toBe('Notes v2');
        await waitForDocumentStatus(
          'Notes v2',
          body => body.status === 'completed',
        );

        // The document list shows only the new title
        const listResponse = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );
        expect(
          listResponse.body.documents.map((d: any) => d.document_id),
        ).toEqual(['Notes v2']);

        // The old title has no vector entry either, so it can no longer
        // answer session queries
        const operator = VectorStoresOperator.getInstance(
          LIGHTSPEED_CORE_ADDR,
          mockServices.logger.mock(),
        );
        const filesResponse = await operator.vectorStores.files.list(sessionId);
        const titles = filesResponse.data.map((f: any) => f.attributes?.title);
        expect(titles).not.toContain('Notes');
        expect(titles).toContain('Notes v2');
      });

      it('should return 409 when an upload with rename targets an existing title', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Report')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Original report'), 'report.txt');
        await waitForDocumentStatus(
          'Report',
          body => body.status === 'completed',
        );

        const response = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Draft')
          .field('newTitle', 'Report')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Draft content'), 'draft.txt');

        expect(response.status).toBe(409);
        expect(response.body.error).toContain(
          'A resource with the title "Report" already exists',
        );

        // The existing document is untouched
        const listResponse = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );
        expect(
          listResponse.body.documents.map((d: any) => d.document_id),
        ).toEqual(['Report']);
        const status = await waitForDocumentStatus(
          'Report',
          body => body.status === 'completed',
        );
        expect(status.error).toBeUndefined();
      });
    });

    describe('GET /v1/sessions/:sessionId/documents', () => {
      it('should list documents', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Doc 1')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content 1'), 'doc1.txt');

        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );

        expect(response.status).toBe(200);
        expect(response.body.documents).toHaveLength(1);
      });

      it('should return empty array for session with no documents', async () => {
        const response = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );

        expect(response.status).toBe(200);
        expect(response.body.documents).toEqual([]);
      });
    });

    describe('PATCH /v1/sessions/:sessionId/documents/:documentId', () => {
      it('should rename a document', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Original Name')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content'), 'test.txt');

        const response = await request(app)
          .patch(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Original Name')}`,
          )
          .send({ title: 'New Name' });

        expect(response.status).toBe(200);
        expect(response.body.document_id).toBe('New Name');
        expect(response.body.message).toContain('renamed successfully');

        const listResponse = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );
        expect(
          listResponse.body.documents.map((d: any) => d.document_id),
        ).toContain('New Name');
      });

      it('should return 400 if title is missing', async () => {
        const response = await request(app)
          .patch(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Some Doc')}`,
          )
          .send({});

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('title is required');
      });

      it('should return 400 if title is empty string', async () => {
        const response = await request(app)
          .patch(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Some Doc')}`,
          )
          .send({ title: '   ' });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('title is required');
      });

      it('should return 400 if title exceeds 255 characters', async () => {
        const response = await request(app)
          .patch(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Some Doc')}`,
          )
          .send({ title: 'a'.repeat(256) });

        expect(response.status).toBe(400);
        expect(response.body.error).toContain('255 characters or less');
      });

      it('should return 404 for non-existent document', async () => {
        const response = await request(app)
          .patch(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Non-existent')}`,
          )
          .send({ title: 'New Name' });

        expect(response.status).toBe(404);
      });

      it('should return 409 when new title conflicts', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Doc A')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content A'), 'a.txt');

        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Doc B')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content B'), 'b.txt');

        const response = await request(app)
          .patch(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Doc A')}`,
          )
          .send({ title: 'Doc B' });

        expect(response.status).toBe(409);
      });
    });

    describe('DELETE /v1/sessions/:sessionId/documents/:documentId', () => {
      it('should delete document', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Test Doc')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content'), 'test.txt');

        const response = await request(app).delete(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Test Doc')}`,
        );

        expect(response.status).toBe(200);
        expect(response.body.message).toContain('deleted successfully');

        // Verify deletion
        const listResponse = await request(app).get(
          `/notebooks/v1/sessions/${sessionId}/documents`,
        );
        expect(listResponse.body.documents).toHaveLength(0);
      });
    });

    describe('POST /v1/sessions/:sessionId/documents/:documentId/retry', () => {
      it('re-drives a failed document from the stored bytes without re-upload', async () => {
        (extractText as jest.Mock).mockRejectedValueOnce(
          new Error('Invalid PDF structure.'),
        );
        const upload = await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Retry Doc')
          .field('fileType', 'pdf')
          .attach('file', Buffer.from('%PDF-1.7'), 'retry.pdf');
        expect(upload.status).toBe(202);
        await waitForDocumentStatus(
          'Retry Doc',
          body => body.status === 'failed',
        );

        (extractText as jest.Mock).mockResolvedValueOnce({
          totalPages: 1,
          text: 'PDF text',
        });
        const response = await request(app).post(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Retry Doc')}/retry`,
        );

        expect(response.status).toBe(202);
        expect(response.body.status).toBe('processing');
        expect(response.body.document_id).toBe('Retry Doc');

        const finalStatus = await waitForDocumentStatus(
          'Retry Doc',
          body => body.status === 'completed',
        );
        expect(finalStatus.error).toBeUndefined();
      });

      it('returns 404 for a document that does not exist', async () => {
        const response = await request(app).post(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Non-existent')}/retry`,
        );

        expect(response.status).toBe(404);
      });

      it('returns 409 when the document is not in a failed state', async () => {
        await request(app)
          .put(`/notebooks/v1/sessions/${sessionId}/documents`)
          .field('title', 'Healthy Doc')
          .field('fileType', 'txt')
          .attach('file', Buffer.from('Content'), 'healthy.txt');
        await waitForDocumentStatus(
          'Healthy Doc',
          body => body.status === 'completed',
        );

        const response = await request(app).post(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Healthy Doc')}/retry`,
        );

        expect(response.status).toBe(409);
      });

      it('returns 410 when a failed document no longer has stored bytes', async () => {
        const row = await documentStore.insertOrReplace({
          session_id: sessionId,
          user_id: mockUserId,
          title: 'Blobless Doc',
          file_name: 'blobless.txt',
          file_type: 'txt',
          file: Buffer.from('content'),
        });
        await documentStore.updateStatus(row.id, 'failed', 'boom');
        mockDb.rows.find(r => r.id === row.id)!.file = null;

        const response = await request(app).post(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Blobless Doc')}/retry`,
        );

        expect(response.status).toBe(410);
        expect(response.body.error).toContain('no longer available');
      });

      it('accepts a retry for a stale processing document', async () => {
        const row = await documentStore.insertOrReplace({
          session_id: sessionId,
          user_id: mockUserId,
          title: 'Stale Doc',
          file_name: 'stale.txt',
          file_type: 'txt',
          file: Buffer.from('stale content'),
        });
        await documentStore.updateStatus(row.id, 'processing');
        // Backdate past the default 10-minute staleness TTL
        mockDb.rows.find(r => r.id === row.id)!.updated_at = new Date(
          Date.now() - 11 * 60 * 1000,
        ).toISOString();

        const response = await request(app).post(
          `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Stale Doc')}/retry`,
        );

        expect(response.status).toBe(202);
        const finalStatus = await waitForDocumentStatus(
          'Stale Doc',
          body => body.status === 'completed',
        );
        expect(finalStatus.error).toBeUndefined();
      });

      it('returns 409 when a concurrent retry already claimed the document', async () => {
        const row = await documentStore.insertOrReplace({
          session_id: sessionId,
          user_id: mockUserId,
          title: 'Raced Doc',
          file_name: 'raced.txt',
          file_type: 'txt',
          file: Buffer.from('raced content'),
        });
        await documentStore.updateStatus(row.id, 'failed', 'boom');

        // The route reads the row, but a concurrent retry/re-upload moved
        // its attempt before the route's claim
        const current = await documentStore.findBySessionAndTitle(
          sessionId,
          'Raced Doc',
        );
        const staleRead = { ...current!, attempt: current!.attempt - 1 };
        mockDb.rows.find(r => r.id === row.id)!.attempt = current!.attempt + 1;
        const getDocumentSpy = jest
          .spyOn(DocumentService.prototype, 'getDocument')
          .mockResolvedValue(staleRead);

        try {
          const response = await request(app).post(
            `/notebooks/v1/sessions/${sessionId}/documents/${encodeURIComponent('Raced Doc')}/retry`,
          );

          expect(response.status).toBe(409);
          expect(response.body.error).toContain('concurrently retried');
          // The row was not driven to processing by the losing request
          const stored = await documentStore.findBySessionAndTitle(
            sessionId,
            'Raced Doc',
          );
          expect(stored!.status).toBe('failed');
        } finally {
          getDocumentSpy.mockRestore();
        }
      });
    });
  });

  describe('RBAC permission name contract', () => {
    it('POST /v1/sessions checks intelligent-assistant.notebooks', async () => {
      const authorize = jest.fn(async () => [
        { result: AuthorizeResult.ALLOW },
      ]);
      const logger = mockServices.logger.mock();
      const config = mockServices.rootConfig({
        data: {
          'intelligent-assistant': {
            servicePort: 7007,
            notebooks: {
              enabled: true,
              queryDefaults: {
                model: 'test-model',
                provider_id: 'test-provider',
              },
              sessionDefaults: {
                provider_id: 'test-notebooks',
                embedding_model: 'test-embedding-model',
                embedding_dimension: 768,
              },
            },
          },
        },
      });
      const userInfo = mockServices.userInfo.mock({
        getUserInfo: async () => ({
          userEntityRef: mockUserId,
          ownershipEntityRefs: [mockUserId],
        }),
      });
      const permissions = mockServices.permissions.mock({ authorize });

      const router = await createNotebooksRouter({
        logger,
        config,
        httpAuth: mockServices.httpAuth(),
        userInfo,
        permissions,
        documentStore: new DocumentStore(createMockDocumentDb().db),
      });

      const permissionApp = express();
      permissionApp.use(router);

      await request(permissionApp)
        .post('/notebooks/v1/sessions')
        .send({ name: 'Test Session' });

      expect(authorize).toHaveBeenCalledWith(
        [{ permission: iaNotebooksPermission }],
        expect.objectContaining({ credentials: expect.anything() }),
      );
    });
  });

  describe('Permission Denied (403)', () => {
    let deniedApp: express.Application;

    beforeEach(async () => {
      const logger = mockServices.logger.mock();
      const config = mockServices.rootConfig({
        data: {
          'intelligent-assistant': {
            servicePort: 7007,
            notebooks: {
              enabled: true,
              queryDefaults: {
                model: 'test-model',
                provider_id: 'test-provider',
              },
              sessionDefaults: {
                provider_id: 'test-notebooks',
                embedding_model: 'test-embedding-model',
                embedding_dimension: 768,
              },
            },
          },
        },
      });

      const deniedHttpAuth = mockServices.httpAuth();
      const userInfo = mockServices.userInfo.mock({
        getUserInfo: async () => ({
          userEntityRef: mockUserId,
          ownershipEntityRefs: [mockUserId],
        }),
      });
      const permissions = mockServices.permissions.mock({
        authorize: async () => [{ result: AuthorizeResult.DENY }],
      });

      const router = await createNotebooksRouter({
        logger,
        config,
        httpAuth: deniedHttpAuth,
        userInfo,
        permissions,
        documentStore: new DocumentStore(createMockDocumentDb().db),
      });

      deniedApp = express();
      deniedApp.use(router);
    });

    it('POST /v1/sessions returns 403', async () => {
      const response = await request(deniedApp)
        .post('/notebooks/v1/sessions')
        .send({ name: 'Test Session' });

      expect(response.status).toBe(403);
    });

    it('GET /v1/sessions returns 403', async () => {
      const response = await request(deniedApp).get('/notebooks/v1/sessions');

      expect(response.status).toBe(403);
    });

    it('GET /v1/sessions/:sessionId returns 403', async () => {
      const response = await request(deniedApp).get(
        '/notebooks/v1/sessions/some-session-id',
      );

      expect(response.status).toBe(403);
    });

    it('PUT /v1/sessions/:sessionId/documents returns 403', async () => {
      const response = await request(deniedApp)
        .put('/notebooks/v1/sessions/some-session-id/documents')
        .field('title', 'Test')
        .field('fileType', 'txt')
        .attach('file', Buffer.from('Content'), 'test.txt');

      expect(response.status).toBe(403);
    });

    it('POST /v1/sessions/:sessionId/documents/:documentId/retry returns 403', async () => {
      const response = await request(deniedApp)
        .post(
          '/notebooks/v1/sessions/some-session-id/documents/some-document/retry',
        )
        .send({});

      expect(response.status).toBe(403);
    });

    it('POST /v1/sessions/:sessionId/query returns 403', async () => {
      const response = await request(deniedApp)
        .post('/notebooks/v1/sessions/some-session-id/query')
        .send({ query: 'What is this about?' });

      expect(response.status).toBe(403);
    });
  });

  describe('Query Endpoint', () => {
    let sessionId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post('/notebooks/v1/sessions')
        .send({ name: 'Test Session' });
      sessionId = response.body.session.session_id;
    });

    it('should preserve UTF-8 characters split across stream chunks', async () => {
      const content = 'café';
      const event = Buffer.from(
        `event: response.output_text.delta\ndata: ${JSON.stringify({ delta: content })}\n\ndata: [DONE]\n\n`,
      );
      // Split between the two UTF-8 bytes of é.
      const splitIndex = event.indexOf(Buffer.from('é')) + 1;
      server.use(
        http.post(
          `${LIGHTSPEED_CORE_ADDR}/v1/responses`,
          () =>
            new HttpResponse(
              new ReadableStream({
                start(controller) {
                  controller.enqueue(event.subarray(0, splitIndex));
                  controller.enqueue(event.subarray(splitIndex));
                  controller.close();
                },
              }),
              { headers: { 'Content-Type': 'text/event-stream' } },
            ),
        ),
      );

      const response = await request(app)
        .post(`/notebooks/v1/sessions/${sessionId}/query`)
        .send({ query: 'What is in this notebook?' });

      expect(response.status).toBe(200);
      expect(response.text).toContain(content);
      expect(response.text).toContain('data: [DONE]');
    });

    it('should stream notebook content without logging event payloads', async () => {
      const content = 'private notebook content';
      const events = [
        ['response.output_text.delta', { delta: content }],
        [
          'response.completed',
          { response: { id: 'response-1', output: content } },
        ],
        [
          'response.output_item.done',
          {
            sequence_number: 7,
            output_index: 0,
            item: { id: 'item-1', type: 'message', text: content },
          },
        ],
      ];
      server.use(
        http.post(
          `${LIGHTSPEED_CORE_ADDR}/v1/responses`,
          () =>
            new HttpResponse(
              `${events
                .map(
                  ([event, data]) =>
                    `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`,
                )
                .join('')}data: [DONE]\n\n`,
              { headers: { 'Content-Type': 'text/event-stream' } },
            ),
        ),
      );

      const response = await request(app)
        .post(`/notebooks/v1/sessions/${sessionId}/query`)
        .send({ query: 'What is in this notebook?' });

      expect(response.status).toBe(200);
      expect(response.text).toContain(content);
      expect(response.text).toContain('data: [DONE]');
      expect(routerLogger.info).toHaveBeenCalledWith(
        'Notebook response completed',
        { responseId: 'response-1' },
      );
      expect(routerLogger.debug).toHaveBeenCalledWith(
        'Unhandled SSE event type: response.output_item.done',
        {
          sessionId,
          sequenceNumber: 7,
          outputIndex: 0,
          itemId: 'item-1',
          itemType: 'message',
        },
      );
      const logCalls = [
        ...routerLogger.info.mock.calls,
        ...routerLogger.debug.mock.calls,
        ...routerLogger.warn.mock.calls,
        ...routerLogger.error.mock.calls,
      ];
      expect(JSON.stringify(logCalls)).not.toContain(content);
    });

    it('should return 404 for non-existing session', async () => {
      const response = await request(app)
        .post('/notebooks/v1/sessions/non-existing-session/query')
        .send({ query: 'What is this about?' });

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
    });

    it('should return 400 if query missing', async () => {
      const response = await request(app)
        .post(`/notebooks/v1/sessions/${sessionId}/query`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('query is required');
    });
  });

  describe('Identity Deduplication', () => {
    it('should resolve identity only once for chained middleware route', async () => {
      const credentialsSpy = jest.spyOn(httpAuth, 'credentials');

      const createRes = await request(app)
        .post('/notebooks/v1/sessions')
        .send({ name: 'Dedup Test' });
      const sessionId = createRes.body.session.session_id;

      credentialsSpy.mockClear();

      await request(app).get(`/notebooks/v1/sessions/${sessionId}/documents`);

      expect(credentialsSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('rate limiting', () => {
    let rateLimitedApp: express.Application;

    beforeEach(async () => {
      resetMockStorage();
      VectorStoresOperator.resetInstance();
      const logger = mockServices.logger.mock();
      const config = mockServices.rootConfig({
        data: {
          'intelligent-assistant': {
            servicePort: 7007,
            rateLimit: {
              expensive: { max: 1 },
              general: { max: 1 },
            },
            notebooks: {
              enabled: true,
              queryDefaults: {
                model: 'test-model',
                provider_id: 'test-provider',
              },
              sessionDefaults: {
                provider_id: 'test-notebooks',
                embedding_model: 'test-embedding-model',
                embedding_dimension: 768,
              },
            },
          },
        },
      });

      const rateLimitedHttpAuth = mockServices.httpAuth();
      const userInfo = mockServices.userInfo.mock({
        getUserInfo: async () => ({
          userEntityRef: mockUserId,
          ownershipEntityRefs: [mockUserId],
        }),
      });
      const permissions = mockServices.permissions.mock({
        authorize: async () => [{ result: AuthorizeResult.ALLOW }],
      });

      const router = await createNotebooksRouter({
        logger,
        config,
        httpAuth: rateLimitedHttpAuth,
        userInfo,
        permissions,
        documentStore: new DocumentStore(createMockDocumentDb().db),
      });

      rateLimitedApp = express();
      rateLimitedApp.use(router);
    });

    it('returns 429 on expensive query endpoint when limit exceeded', async () => {
      const sessionRes = await request(rateLimitedApp)
        .post('/notebooks/v1/sessions')
        .send({ name: 'Rate Limit Test' });
      const sessionId = sessionRes.body.session.session_id;

      // Use an invalid body so the handler returns 400 without waiting on the
      // upstream streaming /v1/responses call (not mocked in this suite).
      const first = await request(rateLimitedApp)
        .post(`/notebooks/v1/sessions/${sessionId}/query`)
        .send({});
      const second = await request(rateLimitedApp)
        .post(`/notebooks/v1/sessions/${sessionId}/query`)
        .send({});

      expect(first.status).toBe(400);
      expect(first.body.error).toBe('query is required');
      expect(second.status).toBe(429);
      expect(second.headers['retry-after']).toBeDefined();
      expect(second.body.error.name).toBe('RateLimitExceeded');
    });

    it('returns 429 on general endpoint when limit exceeded', async () => {
      const first = await request(rateLimitedApp).get('/notebooks/v1/sessions');
      const second = await request(rateLimitedApp).get(
        '/notebooks/v1/sessions',
      );

      expect(first.status).toBe(200);
      expect(second.status).toBe(429);
    });

    it('does not rate limit health endpoint', async () => {
      const first = await request(rateLimitedApp).get('/notebooks/health');
      const second = await request(rateLimitedApp).get('/notebooks/health');

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
    });
  });
});
