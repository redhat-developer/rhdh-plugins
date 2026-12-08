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
import { ConflictError, NotFoundError } from '@backstage/errors';

import {
  DEFAULT_CHUNK_OVERLAP_TOKENS,
  DEFAULT_CHUNKING_STRATEGY_TYPE,
  DEFAULT_MAX_CHUNK_SIZE_TOKENS,
  DEFAULT_STALE_PROCESSING_MINUTES,
} from '../../constant';
import { SessionDocument, UpsertResult } from '../types/notebooksTypes';
import { VectorStoresOperator } from '../VectorStoresOperator';
import { convertToMarkdown } from './documentConverter';
import {
  DocumentStore,
  IaNotebookDocumentRow,
  NotebookDocumentStatus,
} from './documentStore';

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
    const staleMinutes =
      config?.getOptionalNumber(
        'intelligent-assistant.notebooks.documentStaleAfterMinutes',
      ) ?? DEFAULT_STALE_PROCESSING_MINUTES;
    this.staleAfterMs = staleMinutes * 60 * 1000;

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
   */
  async processDocument(row: IaNotebookDocumentRow): Promise<void> {
    const { id, session_id, title, file_name, file_type } = row;
    try {
      await this.store.updateStatus(id, 'processing');

      if (!row.file) {
        throw new Error(
          'Raw file bytes are no longer available for this document',
        );
      }

      const markdown = await convertToMarkdown(
        row.file,
        file_name || title,
        file_type,
      );
      const fileId = await this.uploadFile(markdown, title);
      // Re-read the title so a rename that happened while this pipeline was
      // running does not leave the vector entry under a stale title
      const currentRow = await this.store.findById(id);
      const currentTitle = currentRow?.title ?? title;
      await this.upsertDocument(session_id, currentTitle, {
        fileType: file_type,
        fileId,
      });

      await this.store.updateStatus(id, 'completed');
      await this.store.clearBlob(id);
      this.logger.info(
        `Document "${title}" (id: ${id}) processed successfully`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Document "${title}" (id: ${id}) processing failed: ${message}`,
      );
      await this.store.updateStatus(id, 'failed', message).catch(err => {
        this.logger.error(
          `Failed to persist failure state for document ${id}: ${err}`,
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
   * itself is not rewritten.
   */
  effectiveStatus(row: IaNotebookDocumentRow): {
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
  ): Promise<SessionDocument[]> {
    this.logger.info(`Listing documents for session ${sessionId}`);

    const rows = await this.store.listBySession(sessionId);

    const documents = rows
      .filter(row => !fileTypeFilter || row.file_type === fileTypeFilter)
      .map(row => {
        const { status, error } = this.effectiveStatus(row);
        return {
          document_id: row.title,
          source_type:
            (row.file_type as SessionDocument['source_type']) || 'text',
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
   * Remove a document: deletes the DB row (source of truth) and the
   * vector-store entry. The vector entry is best-effort — a document that
   * never completed processing has no vector entry to delete.
   * @throws NotFoundError if document not found in the document store
   */
  async deleteDocument(
    sessionId: string,
    documentTitle: string,
  ): Promise<void> {
    this.logger.info(`Deleting document ${documentTitle} from ${sessionId}`);

    const removed = await this.store.delete(sessionId, documentTitle);
    if (!removed) {
      throw new NotFoundError(`Resource not found: ${documentTitle}`);
    }

    const file = await this.findFileByTitle(sessionId, documentTitle);
    if (file) {
      await this.deleteVectorStoreFile(sessionId, documentTitle);
    }

    this.logger.info(
      `Deleted document ${documentTitle} from session ${sessionId}`,
    );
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
