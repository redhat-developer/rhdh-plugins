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

import type {
  HttpAuthService,
  LoggerService,
  PermissionsService,
  UserInfoService,
} from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { ConflictError, NotFoundError } from '@backstage/errors';
import type { BasicPermission } from '@backstage/plugin-permission-common';

import express, { Router } from 'express';

import {
  iaNotebooksPermission,
  type NotebookDocumentRetryResponse,
  type NotebookDocumentStatusResponse,
} from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common';

import { StringDecoder } from 'node:string_decoder';
import { Readable, Transform } from 'stream';

import {
  DEFAULT_LIGHTSPEED_SERVICE_HOST,
  DEFAULT_LIGHTSPEED_SERVICE_PORT,
  DEFAULT_MAX_FILE_SIZE_MB,
  EXPRESS_JSON_BODY_LIMIT,
  HTTP_STATUS_ACCEPTED,
  HTTP_STATUS_GONE,
  HTTP_STATUS_INTERNAL_ERROR,
  MAX_DOCUMENT_TITLE_LENGTH,
  MAX_QUERY_LENGTH,
  MAX_QUERY_RETRIES,
  NOTEBOOKS_SYSTEM_PROMPT,
  upload,
} from '../constant';
import { createRateLimitMiddleware } from '../middleware/createRateLimitMiddleware';
import {
  createIdentityMiddleware,
  getIdentity,
} from '../middleware/getIdentity';
import { userPermissionAuthorization } from '../permission';
import { isValidFileSize, isValidFileType } from './documents/documentHelpers';
import { DocumentService } from './documents/documentService';
import { DocumentStore } from './documents/documentStore';
import { SessionService } from './sessions/sessionService';
import {
  createDocumentListResponse,
  createDocumentResponse,
  createSessionListResponse,
  createSessionResponse,
} from './types/notebooksTypes';
import { handleError } from './utils';
import { VectorStoresOperator } from './VectorStoresOperator';

export interface NotebooksRouterOptions {
  logger: LoggerService;
  config: Config;
  httpAuth: HttpAuthService;
  userInfo: UserInfoService;
  permissions: PermissionsService;
  documentStore: DocumentStore;
}

export async function createNotebooksRouter(
  options: NotebooksRouterOptions,
): Promise<Router> {
  const { logger, config, httpAuth, userInfo, permissions } = options;
  const notebooksRouter = Router();

  const lightSpeedPort =
    config.getOptionalNumber('intelligent-assistant.servicePort') ??
    DEFAULT_LIGHTSPEED_SERVICE_PORT;
  const lcsBaseUrl = `http://${DEFAULT_LIGHTSPEED_SERVICE_HOST}:${lightSpeedPort}`;
  const queryModel = config.getString(
    'intelligent-assistant.notebooks.queryDefaults.model',
  );
  const queryProvider = config.getString(
    'intelligent-assistant.notebooks.queryDefaults.provider_id',
  );
  const systemPrompt = NOTEBOOKS_SYSTEM_PROMPT;

  logger.info(`AI Notebooks connecting to Lightspeed-Core at ${lcsBaseUrl}`);

  const vectorStoresOperator = VectorStoresOperator.getInstance(
    lcsBaseUrl,
    logger,
  );
  const sessionService = new SessionService(
    vectorStoresOperator,
    logger,
    options.documentStore,
  );
  const documentService = new DocumentService(
    vectorStoresOperator,
    logger,
    config,
    options.documentStore,
  );

  const authorizer = userPermissionAuthorization(permissions);

  const expensiveRateLimiter = createRateLimitMiddleware(
    config,
    'expensive',
    logger,
  );
  const generalRateLimiter = createRateLimitMiddleware(
    config,
    'general',
    logger,
  );

  const requirePermission =
    (permission: BasicPermission) =>
    async (req: any, res: any, next: any): Promise<void> => {
      try {
        const { credentials } = getIdentity(req);
        await authorizer.authorizeUser(permission, credentials);
        next();
      } catch (error) {
        handleError(logger, res, error, 'Permission denied');
      }
    };

  const requireSessionOwnership =
    () => async (req: any, res: any, next: any) => {
      try {
        const { userEntityRef } = getIdentity(req);
        const { sessionId } = req.params;
        await sessionService.fetchSession(sessionId, userEntityRef);
        next();
      } catch (error) {
        handleError(
          logger,
          res,
          error,
          'Session ownership verification failed',
        );
      }
    };

  const withAuth =
    (handler: (req: any, res: any, userId: string) => Promise<void>) =>
    async (req: any, res: any, next: any) => {
      try {
        const { userEntityRef } = getIdentity(req);
        await handler(req, res, userEntityRef);
      } catch (error) {
        next(error);
      }
    };

  /**
   * Transforms Responses API SSE (event:/data: lines) into the legacy
   * streaming format that the frontend useConversationMessages hook expects:
   *   data: {"event": "<type>", "data": {...}}\n\n
   *
   * Also captures the conversation_id from the first response.created event
   * and persists it on the session when it is new.
   */
  const createResponsesApiTransform = (
    session: any,
    sessionId: string,
    userId: string,
  ) => {
    const decoder = new StringDecoder('utf8');
    let buffer = '';
    let conversationCaptured = !!session.metadata?.conversation_id;

    return new Transform({
      transform(chunk: any, _encoding: any, callback: any) {
        buffer += decoder.write(chunk);

        const blocks = buffer.split('\n\n');
        buffer = blocks.pop()!;

        for (const block of blocks) {
          if (!block.trim()) continue;

          const lines = block.split('\n');
          let eventType = '';
          let dataLine = '';

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith('data: ')) {
              dataLine = line.slice(6).trim();
            }
          }

          if (dataLine === '[DONE]') {
            this.push('data: [DONE]\n\n');
            continue;
          }

          if (!dataLine) continue;

          let parsed: any;
          try {
            parsed = JSON.parse(dataLine);
          } catch {
            continue;
          }

          if (eventType === 'response.created') {
            const convId = parsed?.response?.conversation;
            const requestId = parsed?.response?.id;

            if (convId && !conversationCaptured) {
              conversationCaptured = true;
              logger.info(`Captured conversation ID: ${convId}`);
              sessionService
                .updateSession(sessionId, userId, undefined, undefined, {
                  ...session.metadata,
                  conversation_id: convId,
                })
                .catch((err: any) =>
                  logger.error(`Failed to update session: ${err}`),
                );
            }

            const legacy = {
              event: 'start',
              data: { conversation_id: convId, request_id: requestId },
            };
            this.push(`data: ${JSON.stringify(legacy)}\n\n`);
          } else if (eventType === 'response.output_text.delta') {
            const legacy = {
              event: 'token',
              data: { token: parsed?.delta ?? '' },
            };
            this.push(`data: ${JSON.stringify(legacy)}\n\n`);
          } else if (eventType === 'response.completed') {
            logger.info('Notebook response completed', {
              responseId: parsed?.response?.id,
            });
          } else {
            // Log unhandled event types to help identify what we're missing
            logger.debug(`Unhandled SSE event type: ${eventType}`, {
              sessionId,
              sequenceNumber: parsed?.sequence_number,
              outputIndex: parsed?.output_index,
              itemId: parsed?.item?.id,
              itemType: parsed?.item?.type,
            });
          }
        }

        callback();
      },

      flush(callback: any) {
        buffer += decoder.end();
        if (buffer.trim()) {
          const lines = buffer.split('\n');
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              dataLine = line.slice(6).trim();
            }
          }
          if (dataLine === '[DONE]') {
            this.push('data: [DONE]\n\n');
          }
        }
        callback();
      },
    });
  };

  notebooksRouter.get('/health', express.json(), (_req, res) =>
    res.json({ status: 'ok' }),
  );
  notebooksRouter.use(
    '/v1',
    createIdentityMiddleware(httpAuth, userInfo, logger),
  );

  notebooksRouter.post(
    '/v1/sessions',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    withAuth(async (req, res, userId) => {
      const { name, description, metadata } = req.body;
      if (!name) {
        handleError(logger, res, 'name is required');
        return;
      }
      const session = await sessionService.createSession(
        userId,
        name,
        description,
        { ...metadata, conversation_id: null },
      );
      res.json(createSessionResponse(session, 'Session created successfully'));
    }),
  );

  notebooksRouter.get(
    '/v1/sessions',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    withAuth(async (_req, res, userId) => {
      const sessions = await sessionService.listSessions(userId);
      res.json(createSessionListResponse(sessions));
    }),
  );

  notebooksRouter.get(
    '/v1/sessions/:sessionId',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    withAuth(async (req, res, userId) => {
      const { sessionId } = req.params;
      const session = await sessionService.readSession(sessionId, userId);
      res.json(
        createSessionResponse(session, 'Session retrieved successfully'),
      );
    }),
  );

  notebooksRouter.put(
    '/v1/sessions/:sessionId',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    withAuth(async (req, res, userId) => {
      const { sessionId } = req.params;
      const { name, description, metadata } = req.body;
      const session = await sessionService.updateSession(
        sessionId,
        userId,
        name,
        description,
        metadata,
      );
      res.json(createSessionResponse(session, 'Session updated successfully'));
    }),
  );

  notebooksRouter.delete(
    '/v1/sessions/:sessionId',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    withAuth(async (req, res, userId) => {
      const { sessionId } = req.params;
      await sessionService.deleteSession(sessionId, userId);
      res.json(
        createSessionResponse(
          { session_id: sessionId } as any,
          'Session deleted successfully',
        ),
      );
    }),
  );

  notebooksRouter.get(
    '/v1/sessions/:sessionId/documents',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    requireSessionOwnership(),
    withAuth(async (req, res) => {
      const { sessionId } = req.params;
      const fileType = req.query.fileType as string | undefined;
      const documents = await documentService.listDocuments(
        sessionId,
        fileType,
      );
      res.json(createDocumentListResponse(sessionId, documents));
    }),
  );

  notebooksRouter.put(
    '/v1/sessions/:sessionId/documents',
    expensiveRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    upload.single('file') as any,
    withAuth(async (req, res, userId) => {
      const { sessionId } = req.params;
      const { fileType, title, newTitle } = req.body;

      if (!title) {
        handleError(logger, res, 'title is required');
        return;
      }

      // Titles are stored in a varchar(255) column; reject early instead of
      // surfacing a raw DB error (applies to both the original and the
      // effective, renamed title)
      const effectiveTitle = newTitle || title;
      if (
        String(title).length > MAX_DOCUMENT_TITLE_LENGTH ||
        String(effectiveTitle).length > MAX_DOCUMENT_TITLE_LENGTH
      ) {
        handleError(
          logger,
          res,
          `title must be ${MAX_DOCUMENT_TITLE_LENGTH} characters or less`,
        );
        return;
      }

      if (!fileType || !isValidFileType(fileType)) {
        handleError(
          logger,
          res,
          `Unsupported file type: ${fileType}. Supported types: md, txt, pdf, json, yaml, yml, log`,
        );
        return;
      }

      if (!req.file) {
        handleError(logger, res, 'No file uploaded');
        return;
      }

      if (!isValidFileSize(req.file.size)) {
        handleError(
          logger,
          res,
          `File exceeds maximum size of ${DEFAULT_MAX_FILE_SIZE_MB / (1024 * 1024)}MB`,
        );
        return;
      }

      await sessionService.fetchSession(sessionId, userId);

      // An upload that also renames replaces the document stored under the
      // original title (previous API semantics) — but must not silently
      // destroy a different document already stored under the new title:
      // reject with 409 like the pre-persistence upsert did
      const isRename = Boolean(newTitle) && newTitle !== title;
      if (isRename) {
        const collides =
          (await options.documentStore.findBySessionAndTitle(
            sessionId,
            effectiveTitle,
          )) ||
          (await documentService.findFileByTitle(sessionId, effectiveTitle));
        if (collides) {
          throw new ConflictError(
            `A resource with the title "${effectiveTitle}" already exists in this session`,
          );
        }
      }

      // Persist metadata + raw bytes, then acknowledge immediately. The
      // parse → upload → vectorize pipeline runs fully in the background
      // and persists its own status transitions.
      const row = await options.documentStore.insertOrReplace({
        session_id: sessionId,
        user_id: userId,
        title: effectiveTitle,
        file_name: req.file.originalname,
        file_type: fileType,
        file: req.file.buffer,
      });

      // Drop the old title's DB row and vector-store entry only after the
      // new row exists, so a failure in between can never lose the original
      // document — a partial state is retryable (or cleanable via DELETE)
      // instead
      if (isRename) {
        await documentService.removeDocument(sessionId, title);
      }

      res.status(HTTP_STATUS_ACCEPTED).json({
        status: 'processing',
        document_id: effectiveTitle,
        session_id: sessionId,
        message: 'Resource upload started',
      });

      documentService
        .processDocument(row)
        .catch((err: unknown) =>
          logger.error(
            `Background processing crashed for "${effectiveTitle}"`,
            err instanceof Error ? err : undefined,
          ),
        );
    }),
  );

  notebooksRouter.get(
    '/v1/sessions/:sessionId/documents/:documentId/status',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    requireSessionOwnership(),
    withAuth(async (req, res) => {
      const { sessionId, documentId } = req.params;
      const fileStatus = await documentService.getFileStatus(
        sessionId,
        documentId,
      );
      // Typed with the shared NotebookDocumentStatusResponse contract so the
      // backend response and the common-package type cannot drift
      const body: NotebookDocumentStatusResponse = {
        status: fileStatus.status,
        document_id: documentId,
        session_id: sessionId,
        ...(fileStatus.error && { error: fileStatus.error }),
      };
      res.json(body);
    }),
  );

  notebooksRouter.post(
    '/v1/sessions/:sessionId/documents/:documentId/retry',
    expensiveRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    requireSessionOwnership(),
    withAuth(async (req, res) => {
      const { sessionId, documentId } = req.params;

      const row = await documentService.getDocument(sessionId, documentId);
      if (!row) {
        throw new NotFoundError(`Resource not found: ${documentId}`);
      }

      const { status } = documentService.effectiveStatus(row);
      if (status !== 'failed') {
        throw new ConflictError(
          `Document "${documentId}" is not in a retryable state (status: ${row.status})`,
        );
      }

      if (!row.file) {
        // Inline rather than thrown: @backstage/errors has no GoneError and
        // handleError maps nothing to 410, but this condition is exactly
        // "the stored bytes are gone" (410 Gone), not a conflict or generic
        // failure — the closest shared-idiom codes would misdescribe it.
        const body: NotebookDocumentRetryResponse = {
          status: 'error',
          error:
            'The original file for this document is no longer available; please upload it again',
        };
        res.status(HTTP_STATUS_GONE).json(body);
        return;
      }

      // Atomically claim the retry (compare-and-swap on the attempt): a
      // concurrent retry or re-upload of the same title loses the race and
      // gets a 409 instead of driving a second pipeline for the row
      const retryRow = await options.documentStore.startRetry(
        row.id,
        row.attempt,
      );
      if (!retryRow) {
        throw new ConflictError(
          `Document "${documentId}" was concurrently retried or re-uploaded; fetch its status and retry again if needed`,
        );
      }

      const accepted: NotebookDocumentRetryResponse = {
        status: 'processing',
        document_id: documentId,
        session_id: sessionId,
        message: 'Resource retry started',
      };
      res.status(HTTP_STATUS_ACCEPTED).json(accepted);

      // Re-drive the pipeline from the stored bytes; no re-upload needed
      documentService
        .processDocument(retryRow)
        .catch((err: unknown) =>
          logger.error(
            `Background retry crashed for "${documentId}"`,
            err instanceof Error ? err : undefined,
          ),
        );
    }),
  );

  notebooksRouter.patch(
    '/v1/sessions/:sessionId/documents/:documentId',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    requireSessionOwnership(),
    withAuth(async (req, res) => {
      const { sessionId, documentId } = req.params;
      const { title } = req.body;

      if (!title || typeof title !== 'string' || !title.trim()) {
        handleError(logger, res, 'title is required');
        return;
      }

      if (title.trim().length > MAX_DOCUMENT_TITLE_LENGTH) {
        handleError(
          logger,
          res,
          `title must be ${MAX_DOCUMENT_TITLE_LENGTH} characters or less`,
        );
        return;
      }

      await documentService.renameDocument(sessionId, documentId, title.trim());
      res.json(
        createDocumentResponse(
          title.trim(),
          sessionId,
          'Document renamed successfully',
        ),
      );
    }),
  );

  notebooksRouter.delete(
    '/v1/sessions/:sessionId/documents/:documentId',
    generalRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json(),
    requireSessionOwnership(),
    withAuth(async (req, res) => {
      const { sessionId, documentId } = req.params;
      await documentService.deleteDocument(sessionId, documentId);
      res.json(
        createDocumentResponse(
          documentId,
          sessionId,
          'Resource deleted successfully',
        ),
      );
    }),
  );

  const validateNotebooksQuery = (query: unknown): string | null => {
    if (!query) return 'query is required';
    if (typeof query === 'string' && query.length > MAX_QUERY_LENGTH) {
      return `query exceeds maximum length of ${MAX_QUERY_LENGTH} characters`;
    }
    return null;
  };

  notebooksRouter.post(
    '/v1/sessions/:sessionId/query',
    expensiveRateLimiter,
    requirePermission(iaNotebooksPermission),
    express.json({ limit: EXPRESS_JSON_BODY_LIMIT }),
    withAuth(async (req, res, userId) => {
      const { sessionId } = req.params;
      const { query } = req.body;

      const queryError = validateNotebooksQuery(query);
      if (queryError) {
        handleError(logger, res, queryError);
        return;
      }

      const { session } = await sessionService.fetchSession(sessionId, userId);
      let conversationId = session.metadata?.conversation_id;

      const lcsRequest: any = {
        input: query,
        instructions: systemPrompt,
        tools: [{ type: 'file_search', vector_store_ids: [sessionId] }],
        tool_choice: 'required',
        model: `${queryProvider}/${queryModel}`,
        stream: true,
        temperature: 0.35,
        shield_ids: [],
        max_tool_calls: 15,
        ...(conversationId && { conversation: conversationId }),
      };

      for (let retries = 0; retries <= MAX_QUERY_RETRIES; retries++) {
        const abortController = new AbortController();

        const response = await fetch(
          `${lcsBaseUrl}/v1/responses?user_id=${encodeURIComponent(userId)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(lcsRequest),
            signal: abortController.signal,
          },
        );

        // Retry once if conversation not found (orphaned from interrupted query)
        if (
          !response.ok &&
          conversationId &&
          response.status === 404 &&
          retries === 0
        ) {
          logger.warn(`Conversation ${conversationId} not found - retrying`);
          await sessionService.updateSession(
            sessionId,
            userId,
            undefined,
            undefined,
            {
              ...session.metadata,
              conversation_id: null,
            },
          );
          delete lcsRequest.conversation;
          conversationId = null;
          continue;
        }

        if (!response.ok) {
          const errorBody = (await response.json()) as any;
          const errorMsg =
            errorBody?.detail?.[0]?.msg ||
            errorBody?.detail?.cause ||
            'Unknown error';
          const statusCode =
            response.status >= 400 && response.status < 500
              ? response.status
              : HTTP_STATUS_INTERNAL_ERROR;
          res.status(statusCode).json({
            status: 'error',
            error: `Error from Lightspeed Core: ${errorMsg}`,
          });
          return;
        }

        if (response.body) {
          const body = Readable.fromWeb(response.body as any);
          const transformStream = createResponsesApiTransform(
            session,
            sessionId,
            userId,
          );

          body.on('error', (error: Error) => {
            logger.error(
              `Upstream stream error while processing notebook query: ${error}`,
            );
            if (res.headersSent) {
              res.destroy();
            } else {
              res
                .status(500)
                .json({ status: 'error', error: 'Stream error occurred' });
            }
            abortController.abort();
            transformStream.destroy();
          });

          transformStream.on('error', (error: Error) => {
            logger.error(
              `Transform stream error while processing notebook query: ${error}`,
            );
            if (res.headersSent) {
              res.destroy();
            } else {
              res.status(500).json({
                status: 'error',
                error: 'Processing error occurred',
              });
            }
            body.destroy();
            abortController.abort();
          });

          res.on('close', () => {
            if (!res.writableFinished) {
              logger.warn(
                'Client disconnected while processing notebook query',
              );
              abortController.abort();
              body.destroy();
              transformStream.destroy();
            }
          });

          body.pipe(transformStream).pipe(res);
        }
        break;
      }
    }),
  );

  notebooksRouter.use((err: Error, req: any, res: any, _next: any) =>
    handleError(logger, res, err, req.path),
  );

  const router = Router();
  router.use('/notebooks', notebooksRouter);
  return router;
}
