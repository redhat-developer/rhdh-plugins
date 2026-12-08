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

import { Knex } from 'knex';

import { NotebookDocumentStatus } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common';

import { randomUUID } from 'node:crypto';

export const NOTEBOOK_DOCUMENTS_TABLE = 'ia_notebook_documents';

export type { NotebookDocumentStatus };

/** Row shape of the ia_notebook_documents table. */
export interface IaNotebookDocumentRow {
  id: string;
  session_id: string;
  user_id: string;
  title: string;
  /** Original upload filename; needed to re-drive the pipeline on retry. */
  file_name: string | null;
  file_type: string;
  status: NotebookDocumentStatus;
  error: string | null;
  /** Raw upload bytes; cleared after successful vectorization. */
  file: Buffer | null;
  created_at: string;
  updated_at: string;
}

/** Columns returned by list queries; the blob is excluded on purpose. */
const LIST_COLUMNS = [
  'id',
  'session_id',
  'user_id',
  'title',
  'file_name',
  'file_type',
  'status',
  'error',
  'created_at',
  'updated_at',
];

export interface InsertDocumentParams {
  session_id: string;
  user_id: string;
  title: string;
  file_name: string;
  file_type: string;
  file: Buffer;
}

function isUniqueViolation(err: unknown): boolean {
  const anyErr = err as { code?: string; message?: string };
  return (
    anyErr?.code === '23505' ||
    /duplicate key value|unique constraint/i.test(String(anyErr?.message ?? ''))
  );
}

function uniqueTitleError(title: string): ConflictError {
  return new ConflictError(
    `A resource with the title "${title}" already exists in this session`,
  );
}

/**
 * Knex-backed store for notebook document metadata and raw upload bytes.
 *
 * All access to ia_notebook_documents goes through this class so the blob
 * storage can later be swapped for an object-storage backend without
 * touching callers.
 */
export class DocumentStore {
  constructor(private readonly db: Knex) {}

  /** Insert a new document row in the `uploading` state. */
  async insert(params: InsertDocumentParams): Promise<IaNotebookDocumentRow> {
    const now = new Date().toISOString();
    const row: IaNotebookDocumentRow = {
      id: randomUUID(),
      status: 'uploading',
      error: null,
      created_at: now,
      updated_at: now,
      ...params,
    };

    try {
      await this.db(NOTEBOOK_DOCUMENTS_TABLE).insert(row);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw uniqueTitleError(params.title);
      }
      throw err;
    }
    return row;
  }

  /**
   * Insert a document row, or replace the content of an existing row with
   * the same title (preserving its id and created_at). Re-uploading a title
   * replaces the previous upload, matching the previous API semantics.
   */
  async insertOrReplace(
    params: InsertDocumentParams,
  ): Promise<IaNotebookDocumentRow> {
    let row: IaNotebookDocumentRow;
    try {
      row = await this.insert(params);
    } catch (err) {
      if (!(err instanceof ConflictError)) {
        throw err;
      }
      const existing = await this.findBySessionAndTitle(
        params.session_id,
        params.title,
      );
      if (!existing) {
        throw err;
      }
      const patch = {
        file_name: params.file_name,
        file_type: params.file_type,
        file: params.file,
        status: 'uploading' as NotebookDocumentStatus,
        error: null,
        updated_at: new Date().toISOString(),
      };
      await this.db(NOTEBOOK_DOCUMENTS_TABLE)
        .where({ id: existing.id })
        .update(patch);
      row = { ...existing, ...patch };
    }
    return row;
  }

  /** Fetch a single document row (including its blob) by session and title. */
  async findBySessionAndTitle(
    sessionId: string,
    title: string,
  ): Promise<IaNotebookDocumentRow | undefined> {
    return await this.db<IaNotebookDocumentRow>(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ session_id: sessionId, title })
      .first();
  }

  /** Fetch a single document row (including its blob) by id. */
  async findById(id: string): Promise<IaNotebookDocumentRow | undefined> {
    return await this.db<IaNotebookDocumentRow>(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ id })
      .first();
  }

  /** List a session's document rows (blobs excluded), oldest first. */
  async listBySession(sessionId: string): Promise<IaNotebookDocumentRow[]> {
    return (await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ session_id: sessionId })
      .select(LIST_COLUMNS)
      .orderBy('created_at', 'asc')) as IaNotebookDocumentRow[];
  }

  /** Persist a status transition (and optional error detail). */
  async updateStatus(
    id: string,
    status: NotebookDocumentStatus,
    error?: string | null,
  ): Promise<void> {
    await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ id })
      .update({
        status,
        error: error ?? null,
        updated_at: new Date().toISOString(),
      });
  }

  /** Clear the raw-bytes blob (called after successful vectorization). */
  async clearBlob(id: string): Promise<void> {
    await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ id })
      .update({ file: null, updated_at: new Date().toISOString() });
  }

  /** Rename a document within its session. */
  async rename(
    sessionId: string,
    currentTitle: string,
    newTitle: string,
  ): Promise<void> {
    try {
      await this.db(NOTEBOOK_DOCUMENTS_TABLE)
        .where({ session_id: sessionId, title: currentTitle })
        .update({ title: newTitle, updated_at: new Date().toISOString() });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw uniqueTitleError(newTitle);
      }
      throw err;
    }
  }

  /** Delete a document row; returns the number of rows removed. */
  async delete(sessionId: string, title: string): Promise<number> {
    return await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ session_id: sessionId, title })
      .del();
  }

  /** Delete every document row of a session (session deletion cleanup). */
  async deleteBySession(sessionId: string): Promise<number> {
    return await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ session_id: sessionId })
      .del();
  }

  /**
   * Mark every row still in a non-terminal state (`uploading`/`processing`)
   * as failed. Called at plugin startup so documents interrupted by a
   * restart surface as failed + retryable.
   */
  async markStaleProcessingFailed(
    message = 'Processing was interrupted by a plugin restart',
  ): Promise<number> {
    return await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .whereIn('status', ['uploading', 'processing'])
      .update({
        status: 'failed',
        error: message,
        updated_at: new Date().toISOString(),
      });
  }

  /** Number of document rows in a session. */
  async countBySession(sessionId: string): Promise<number> {
    const rows = await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ session_id: sessionId })
      .count('id as cnt');
    return Number((rows as Array<{ cnt: number | string }>)[0]?.cnt ?? 0);
  }
}
