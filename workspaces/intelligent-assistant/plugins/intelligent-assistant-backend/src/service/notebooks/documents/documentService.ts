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

import { LoggerService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { ConflictError, InputError, NotFoundError } from '@backstage/errors';

import type { NotebookSessionDocument } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common';

import {
  DEFAULT_CHUNK_OVERLAP_TOKENS,
  DEFAULT_CHUNKING_STRATEGY_TYPE,
  DEFAULT_DOCUMENT_STALE_AFTER_MINUTES,
  DEFAULT_MAX_CHUNK_SIZE_TOKENS,
} from '../../constant';
import { UpsertResult } from '../types/notebooksTypes';
import { VectorStoresOperator } from '../VectorStoresOperator';
import { convertToMarkdown } from './documentConverter';
import {
  DocumentStore,
  IaNotebookDocumentRow,
  NotebookDocumentStatus,
} from './documentStore';

/**
 * Milliseconds after which an in-flight (non-terminal) document row is
 * considered stale: reported as failed on read, and eligible for the
 * interrupted-document sweep at plugin startup.
 *
 * The configured value is clamped to a minimum of one minute: a zero or
 * negative TTL would mark every in-flight document as failed immediately,
 * including one a request just started.
 */
export function documentStaleAfterMs(
  config: Config | undefined,
  logger?: LoggerService,
): number {
  const configured =
    config?.getOptionalNumber(
      'intelligent-assistant.notebooks.documentStaleAfterMinutes',
    ) ?? DEFAULT_DOCUMENT_STALE_AFTER_MINUTES;
  if (configured < 1) {
    logger?.warn(
      `intelligent-assistant.notebooks.documentStaleAfterMinutes must be at least 1; clamping ${configured} to 1`,
    );
    return 60 * 1000;
  }
  return configured * 60 * 1000;
}

/**
 * Map a pipeline failure to the user-facing description persisted on the
 * document row (and returned by the status and list endpoints).
 *
 * Validation and conversion failures (`InputError`) are user-facing by
 * construction. Everything else — network failures, upstream HTTP errors —
 * can carry internal detail (host names, URLs, response bodies), so it is
 * replaced with a generic description; the original error is still logged.
 */
function pipelineErrorMessage(error: unknown): string {
  if (error instanceof InputError) {
    return error.message;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (/^fetch failed$/i.test(message)) {
    return 'Could not reach the AI service while processing the document';
  }
  return 'The AI service failed while processing the document';
}

/**
 * One-time compatibility backfill for documents uploaded before the
 * persistence layer existed: they live only in the vector store, so without
 * this they are invisible in the document list and unmanageable.
 *
 * Walks every vector store that carries notebook session metadata (the same
 * set `listSessions` treats as sessions) and creates a `completed` row —
 * no raw bytes — for every vector-store file whose title has no row yet.
 * Idempotent and safe to run at every boot: existing titles are skipped via
 * the (session_id, title) unique constraint, and a failed run just retries
 * on the next restart.
 *
 * @returns The number of legacy documents imported.
 */
export async function backfillLegacyDocuments(
  client: VectorStoresOperator,
  store: DocumentStore,
  logger: LoggerService,
): Promise<number> {
  const storesPage = await client.vectorStores.list();
  let imported = 0;

  for (const vectorStore of storesPage.data ?? []) {
    const userId = vectorStore.metadata?.user_id as string | undefined;
    if (!userId) {
      continue; // not a notebook session
    }
    let files: any[];
    try {
      files = (await client.vectorStores.files.list(vectorStore.id)).data ?? [];
    } catch (err) {
      logger.warn(
        `Legacy document backfill: failed to list files of session ${vectorStore.id}: ${err}`,
      );
      continue;
    }
    for (const file of files) {
      const attributes = file.attributes ?? {};
      const title = attributes.title as string | undefined;
      if (!title) {
        continue;
      }
      const createdAt =
        typeof attributes.created_at === 'string'
          ? attributes.created_at
          : undefined;
      const created = await store.insertLegacy({
        session_id: vectorStore.id,
        user_id: userId,
        title,
        file_type: (attributes.source_type as string) || 'text',
        ...(createdAt ? { created_at: createdAt } : {}),
      });
      if (created) {
        imported++;
      }
    }
  }
  return imported;
}

/**
 * Service for managing documents within notebook sessions.
 *
 * Document metadata and raw upload bytes live in the DocumentStore (Knex);
 * the vector store (via VectorStoresOperator, proxied through
 * lightspeed-core) remains the search index. The DB is the source of truth
 * for listing and status.
 */
export class DocumentService {
  private logger: LoggerService;
  private client: VectorStoresOperator;
  private store: DocumentStore;
  private staleAfterMs: number;
  private chunkingStrategy: {
    type: string;
    static?: { max_chunk_size_tokens: number; chunk_overlap_tokens: number };
  };

  constructor(
    client: VectorStoresOperator,
    logger: LoggerService,
    config: Config | undefined,
    store: DocumentStore,
  ) {
    this.client = client;
    this.logger = logger;
    this.store = store;

    // A processing row whose updated_at is older than this is reported as
    // failed on read (its owning process most likely died).
    this.staleAfterMs = documentStaleAfterMs(config, logger);

    // Chunking strategy configuration
    const chunkingType =
      config?.getOptionalString(
        'intelligent-assistant.notebooks.chunkingStrategy.type',
      ) || DEFAULT_CHUNKING_STRATEGY_TYPE;

    if (chunkingType === 'static') {
      this.chunkingStrategy = {
        type: 'static',
        static: {
          max_chunk_size_tokens:
            config?.getOptionalNumber(
              'intelligent-assistant.notebooks.chunkingStrategy.maxChunkSizeTokens',
            ) || DEFAULT_MAX_CHUNK_SIZE_TOKENS,
          chunk_overlap_tokens:
            config?.getOptionalNumber(
              'intelligent-assistant.notebooks.chunkingStrategy.chunkOverlapTokens',
            ) || DEFAULT_CHUNK_OVERLAP_TOKENS,
        },
      };
    } else {
      this.chunkingStrategy = { type: 'auto' };
    }
  }

  /**
   * Shared upload/retry pipeline: parse → Files API upload → vector-store
   * attach, with every state transition persisted to the document store.
   * Runs in the background after the upload/retry HTTP response was sent;
   * failures are persisted on the row rather than thrown.
   *
   * Every write is guarded by the row's `attempt` generation: if the title
   * is re-uploaded or retried while this pipeline is running, the row moves
   * to a new attempt and this pipeline abandons itself instead of
   * overwriting the newer attempt's status, blob, or vector entry.
   */
  async processDocument(row: IaNotebookDocumentRow): Promise<void> {
    const { id, session_id, title, file_name, file_type, attempt } = row;
    const abandoned = () =>
      `Document "${title}" (id: ${id}) was re-uploaded or retried while processing; abandoning the stale pipeline`;
    try {
      const started = await this.store.updateStatus(
        id,
        'processing',
        null,
        attempt,
      );
      if (!started) {
        this.logger.info(abandoned());
        return;
      }

      if (!row.file) {
        // InputError so the persisted message stays user-facing (it tells
        // the user to re-upload) — see pipelineErrorMessage
        throw new InputError(
          'Raw file bytes are no longer available for this document',
        );
      }

      const markdown = await convertToMarkdown(
        row.file,
        file_name || title,
        file_type,
      );
      const fileId = await this.uploadFile(markdown, title);
      // Re-read the row so a rename or replace that happened while this
      // pipeline was running is respected: abandon if the row moved to a
      // newer attempt, otherwise vectorize under the current title.
      const currentRow = await this.store.findById(id);
      if (!currentRow || currentRow.attempt !== attempt) {
        // The row moved on; the file we just uploaded would be orphaned in
        // the Files API (it is never re-used), so delete it best-effort
        await this.client.files
          .delete(fileId)
          .catch(err =>
            this.logger.error(
              `Failed to delete orphaned file ${fileId} after abandoning "${title}": ${err}`,
            ),
          );
        this.logger.info(abandoned());
        return;
      }
      const writtenTitle = currentRow.title;
      await this.upsertDocument(session_id, writtenTitle, {
        fileType: file_type,
        fileId,
      });

      // Reconcile with a rename or replace that landed while we were
      // attaching, so no vector entry is left behind under a title the row
      // no longer has (it would stay searchable forever)
      const finalRow = await this.store.findById(id);
      if (!finalRow || finalRow.attempt !== attempt) {
        this.logger.info(abandoned());
        if (!finalRow || finalRow.title !== writtenTitle) {
          await this.deleteVectorStoreFile(session_id, writtenTitle).catch(
            err => {
              this.logger.error(
                `Failed to clean up vector entry for "${writtenTitle}" after the row moved: ${err}`,
              );
            },
          );
        }
        // The uploaded file is now unreferenced; delete it best-effort
        await this.client.files
          .delete(fileId)
          .catch(err =>
            this.logger.error(
              `Failed to delete orphaned file ${fileId} after abandoning "${title}": ${err}`,
            ),
          );
        return;
      }
      if (finalRow.title !== writtenTitle) {
        // Renamed mid-flight: follow the row to its new title
        await this.upsertDocument(session_id, finalRow.title, {
          fileType: file_type,
          fileId,
        });
        await this.deleteVectorStoreFile(session_id, writtenTitle).catch(
          err => {
            this.logger.error(
              `Failed to remove the old vector entry for "${writtenTitle}" after a rename: ${err}`,
            );
          },
        );
      }

      // Completes the row and clears its blob in one write
      await this.store.complete(id, attempt);
      this.logger.info(
        `Document "${title}" (id: ${id}) processed successfully`,
      );
    } catch (error: unknown) {
      const message = pipelineErrorMessage(error);
      this.logger.error(
        `Document "${title}" (id: ${id}) processing failed: ${message}`,
        error instanceof Error ? error : undefined,
      );
      await this.store
        .updateStatus(id, 'failed', message, attempt)
        .then(persisted => {
          if (!persisted) {
            this.logger.info(abandoned());
          }
        })
        .catch(err => {
          this.logger.error(
            `Failed to persist failure state for document ${id}: ${err}`,
            err instanceof Error ? err : undefined,
          );
        });
    }
  }

  /** Get a document row (including its blob) by session and title. */
  async getDocument(
    sessionId: string,
    title: string,
  ): Promise<IaNotebookDocumentRow | undefined> {
    return await this.store.findBySessionAndTitle(sessionId, title);
  }

  /**
   * Apply staleness-on-read: a row still in a non-terminal state whose
   * updated_at exceeds the configured TTL is reported as failed. The row
   * itself is not rewritten. Accepts list rows (which carry no blob) as
   * well as full rows.
   */
  effectiveStatus(
    row: Pick<IaNotebookDocumentRow, 'status' | 'error' | 'updated_at'>,
  ): {
    status: NotebookDocumentStatus;
    error: string | null;
  } {
    if (row.status === 'uploading' || row.status === 'processing') {
      const age = Date.now() - new Date(row.updated_at).getTime();
      if (age > this.staleAfterMs) {
        return { status: 'failed', error: 'Processing timed out' };
      }
    }
    return { status: row.status, error: row.error };
  }

  /**
   * Find a file by title in vector store
   * @param sessionId - Vector store ID
   * @param documentTitle - Document title to search for
   * @returns File object if found, null otherwise
   */
  async findFileByTitle(
    sessionId: string,
    documentTitle: string,
  ): Promise<any | null> {
    const filesResponse = await this.client.vectorStores.files.list(sessionId);
    return (
      filesResponse.data.find(
        (f: any) => f.attributes?.title === documentTitle,
      ) || null
    );
  }

  /**
   * Upload markdown content to the Files API
   * @param content - Markdown content string
   * @param title - File title/name
   * @returns File ID from the Files API
   * @throws Error if upload fails
   */
  async uploadFile(content: string, title: string): Promise<string> {
    try {
      const mdFilename = `${title.replace(/\.[^.]+$/, '')}.md`;

      const file = await this.client.files.create({
        file: {
          name: mdFilename,
          buffer: Buffer.from(content, 'utf-8'),
          type: 'text/markdown',
        },
        purpose: 'assistants',
      });

      this.logger.info(
        `File created - id: ${file.id}, filename: ${file.filename}`,
      );
      return file.id;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(`Failed to upload file: ${String(error)}`);
    }
  }

  /**
   * Upsert a document - create if it doesn't exist, update if it does.
   * Also used for rename-only operations when fileType/fileId are omitted.
   * @param sessionId - Vector store ID
   * @param title - Original document title
   * @param opts - Optional parameters for upload or rename
   * @param opts.fileType - Document source type (derived from existing file when omitted)
   * @param opts.fileId - File ID from Files API (derived from existing file when omitted)
   * @param opts.newTitle - New title for rename operation
   * @returns Upsert result with document ID and status
   * @throws NotFoundError if fileId is omitted and document does not exist
   * @throws ConflictError if newTitle conflicts with existing document
   */
  async upsertDocument(
    sessionId: string,
    title: string,
    opts?: {
      fileType?: string;
      fileId?: string;
      newTitle?: string;
    },
  ): Promise<UpsertResult> {
    const { fileType, fileId, newTitle } = opts || {};
    const existingFile = await this.findFileByTitle(sessionId, title);

    // Rename-only mode: no fileId means we must have an existing file
    let resolvedFileId: string;
    let resolvedFileType: string;
    if (fileId) {
      resolvedFileId = fileId;
      resolvedFileType = fileType || 'unknown';
    } else {
      if (!existingFile) {
        throw new NotFoundError(`Document not found: ${title}`);
      }
      resolvedFileId = existingFile.id;
      resolvedFileType =
        fileType ||
        (existingFile.attributes?.source_type as string) ||
        'unknown';
    }

    const createdAt =
      (existingFile?.attributes?.created_at as string) ||
      new Date().toISOString();

    if (newTitle && title !== newTitle) {
      const conflictingFile = await this.findFileByTitle(sessionId, newTitle);
      if (conflictingFile) {
        throw new ConflictError(
          `A resource with the title "${newTitle || title}" already exists in this session`,
        );
      }
    }

    if (existingFile) {
      await this.deleteVectorStoreFile(sessionId, title);
    }

    // Preserve existing attributes, override with known fields
    const baseAttrs = existingFile?.attributes || {};
    const attributes = {
      ...baseAttrs,
      title: newTitle || title,
      source_type: resolvedFileType,
      created_at: createdAt,
      updated_at: new Date().toISOString(),
    };

    try {
      const vectorStoreFile = await this.client.vectorStores.files.create(
        sessionId,
        {
          file_id: resolvedFileId,
          chunking_strategy: this.chunkingStrategy,
          attributes,
        },
      );

      this.logger.info(
        `Document "${newTitle || title}" (ID: ${title}) upsert started with file ${resolvedFileId}`,
      );

      return {
        document_id: newTitle || title,
        file_id: resolvedFileId,
        replaced: !!existingFile,
        status: vectorStoreFile.status,
      };
    } catch (error) {
      // Rollback: restore original entry if delete succeeded but create failed
      if (existingFile) {
        this.logger.error(
          `Failed to re-create vector store entry after delete for "${title}". Attempting rollback.`,
        );
        try {
          await this.client.vectorStores.files.create(sessionId, {
            file_id: existingFile.id,
            chunking_strategy: this.chunkingStrategy,
            attributes: existingFile.attributes || {},
          });
          this.logger.info(
            `Rollback succeeded: restored "${title}" in session ${sessionId}`,
          );
        } catch (rollbackError) {
          this.logger.error(
            `Rollback failed: document "${title}" (file ${existingFile.id}) is orphaned in session ${sessionId}`,
          );
        }
      }
      throw error;
    }
  }

  /**
   * Rename a document: updates the DB row first (source of truth), then the
   * vector-store entry when one exists. A document that is still processing
   * (or failed before vectorization) has no vector entry yet — the pipeline
   * re-reads the row title before attaching, so the rename simply takes
   * effect there. Rolls the DB rename back if the vector rename fails.
   * @throws NotFoundError if the document does not exist
   * @throws ConflictError if the new title is already taken in the session
   */
  async renameDocument(
    sessionId: string,
    currentTitle: string,
    newTitle: string,
  ): Promise<void> {
    const existing = await this.store.findBySessionAndTitle(
      sessionId,
      currentTitle,
    );
    if (!existing) {
      throw new NotFoundError(`Resource not found: ${currentTitle}`);
    }

    await this.store.rename(sessionId, currentTitle, newTitle);

    const vectorFile = await this.findFileByTitle(sessionId, currentTitle);
    if (!vectorFile) {
      // Nothing to rename in the vector store yet (see method doc)
      return;
    }

    try {
      await this.upsertDocument(sessionId, currentTitle, {
        fileId: vectorFile.id,
        fileType: existing.file_type,
        newTitle,
      });
    } catch (error) {
      this.logger.error(
        `Vector-store rename failed for "${currentTitle}" → "${newTitle}"; rolling back DB rename`,
        error instanceof Error ? error : undefined,
      );
      await this.store
        .rename(sessionId, newTitle, currentTitle)
        .catch(() => undefined);
      throw error;
    }
  }

  /**
   * Get file processing status from the document store
   * @param sessionId - Session ID
   * @param documentTitle - Document title
   * @returns Persisted status (with staleness-on-read applied) and error detail
   * @throws NotFoundError if document not found
   */
  async getFileStatus(
    sessionId: string,
    documentTitle: string,
  ): Promise<{ status: NotebookDocumentStatus; error?: string }> {
    const row = await this.store.findBySessionAndTitle(
      sessionId,
      documentTitle,
    );

    if (!row) {
      throw new NotFoundError(`Resource not found: ${documentTitle}`);
    }
    const { status, error } = this.effectiveStatus(row);
    return { status, ...(error ? { error } : {}) };
  }

  /**
   * List all documents in a session from the document store
   * @param sessionId - Session ID
   * @param fileTypeFilter - Optional filter by source type (text, pdf, url, etc.)
   * @returns Array of session documents
   */
  async listDocuments(
    sessionId: string,
    fileTypeFilter?: string,
  ): Promise<NotebookSessionDocument[]> {
    this.logger.info(`Listing documents for session ${sessionId}`);

    const rows = await this.store.listBySession(sessionId);

    const documents = rows
      .filter(row => !fileTypeFilter || row.file_type === fileTypeFilter)
      .map(row => {
        const { status, error } = this.effectiveStatus(row);
        return {
          document_id: row.title,
          source_type:
            (row.file_type as NotebookSessionDocument['source_type']) || 'text',
          status,
          ...(error ? { error } : {}),
          created_at: row.created_at,
          updated_at: row.updated_at,
        };
      });

    this.logger.info(
      `Found ${documents.length} documents in session ${sessionId}`,
    );
    return documents;
  }

  /**
   * Remove a document: deletes the vector-store entry first, then the DB row
   * (source of truth). Deleting the vector entry first keeps the operation
   * retryable: if it fails, the row survives and a subsequent DELETE can
   * clean up the vector entry, rather than orphaning a still-searchable
   * vector entry behind a missing DB row. A document that never completed
   * processing has no vector entry to delete.
   *
   * Documents uploaded before the persistence layer existed have no DB row
   * but may still have a vector entry; those are deleted from the vector
   * store so legacy documents remain manageable.
   * @throws NotFoundError if neither a DB row nor a vector entry exists
   */
  async deleteDocument(
    sessionId: string,
    documentTitle: string,
  ): Promise<void> {
    this.logger.info(`Deleting document ${documentTitle} from ${sessionId}`);

    const row = await this.store.findBySessionAndTitle(
      sessionId,
      documentTitle,
    );
    if (!row) {
      // Pre-persistence documents live only in the vector store
      const legacyFile = await this.findFileByTitle(sessionId, documentTitle);
      if (!legacyFile) {
        throw new NotFoundError(`Resource not found: ${documentTitle}`);
      }
      await this.client.vectorStores.files.delete(sessionId, legacyFile.id);
      this.logger.info(
        `Deleted legacy document ${documentTitle} from session ${sessionId}`,
      );
      return;
    }

    await this.removeDocument(sessionId, documentTitle);

    this.logger.info(
      `Deleted document ${documentTitle} from session ${sessionId}`,
    );
  }

  /**
   * Best-effort removal of everything stored under a title: the
   * vector-store entry first (so a failure leaves the DB row in place and
   * the cleanup retryable), then the DB row. Used by deleteDocument and by
   * an upload that renames a title (previous API semantics: the re-upload
   * replaces the document under the new title), so the old content cannot
   * keep answering session queries after it disappears from the document
   * list. Any pipeline still processing the old row abandons itself (its
   * guarded writes no longer match).
   */
  async removeDocument(sessionId: string, title: string): Promise<void> {
    await this.deleteVectorStoreFile(sessionId, title);
    await this.store.delete(sessionId, title);
  }

  /** Remove a document's vector store entry (no-op when absent). */
  private async deleteVectorStoreFile(
    sessionId: string,
    documentTitle: string,
  ): Promise<void> {
    const file = await this.findFileByTitle(sessionId, documentTitle);
    if (!file) {
      return;
    }
    await this.client.vectorStores.files.delete(sessionId, file.id);
  }
}
