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
  /**
   * Generation counter, bumped whenever the row's content is replaced
   * (re-upload or retry). Background pipelines capture the attempt their
   * row was written with and abandon themselves when it moves, so a stale
   * pipeline can never overwrite a newer attempt's state.
   */
  attempt: number;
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
  'attempt',
  'created_at',
  'updated_at',
];

/**
 * Row shape returned by list queries: every column except the raw-bytes
 * blob, which only single-row fetches include.
 */
export type IaNotebookDocumentListRow = Omit<IaNotebookDocumentRow, 'file'>;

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
      attempt: 1,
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
   * Insert a row for a pre-persistence document discovered in the vector
   * store: `completed`, with no raw bytes (the original upload is gone).
   * Returns false when a row for the title already exists (or appears
   * concurrently), which keeps the startup backfill idempotent.
   */
  async insertLegacy(params: {
    session_id: string;
    user_id: string;
    title: string;
    file_type: string;
    created_at?: string;
  }): Promise<boolean> {
    const now = new Date().toISOString();
    const row: IaNotebookDocumentRow = {
      id: randomUUID(),
      status: 'completed',
      error: null,
      attempt: 1,
      file_name: null,
      file: null,
      created_at: params.created_at || now,
      updated_at: now,
      session_id: params.session_id,
      user_id: params.user_id,
      title: params.title,
      file_type: params.file_type,
    };

    try {
      await this.db(NOTEBOOK_DOCUMENTS_TABLE).insert(row);
    } catch (err) {
      if (isUniqueViolation(err)) {
        return false;
      }
      throw err;
    }
    return true;
  }

  /**
   * Insert a document row, or replace the content of an existing row with
   * the same title (preserving its id and created_at). Re-uploading a title
   * replaces the previous upload, matching the previous API semantics.
   *
   * The replace path compare-and-swaps on the attempt the caller read, so
   * two concurrent re-uploads of the same title cannot both claim the row:
   * the loser re-reads and retries, and only the newest attempt's pipeline
   * ever runs.
   */
  async insertOrReplace(
    params: InsertDocumentParams,
  ): Promise<IaNotebookDocumentRow> {
    for (let tries = 0; ; tries++) {
      try {
        return await this.insert(params);
      } catch (err) {
        if (!(err instanceof ConflictError)) {
          throw err;
        }
        const replaced = await this.replaceExisting(params, err);
        if (replaced) {
          return replaced;
        }
        // A concurrent re-upload moved the row between our read and write;
        // re-read and retry rather than clobbering its attempt
        if (tries >= 5) {
          throw err;
        }
      }
    }
  }

  /**
   * Replace the content of the row currently holding `params.title`.
   * Returns undefined when a concurrent re-upload claimed the row first
   * (the caller should retry), and rethrows the original conflict when the
   * row vanished between the insert and the read.
   */
  private async replaceExisting(
    params: InsertDocumentParams,
    conflict: ConflictError,
  ): Promise<IaNotebookDocumentRow | undefined> {
    const existing = await this.findBySessionAndTitle(
      params.session_id,
      params.title,
    );
    if (!existing) {
      throw conflict;
    }
    const patch = {
      file_name: params.file_name,
      file_type: params.file_type,
      file: params.file,
      status: 'uploading' as NotebookDocumentStatus,
      error: null,
      // Invalidate any pipeline still running for the previous content
      attempt: existing.attempt + 1,
      updated_at: new Date().toISOString(),
    };
    const claimed = await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ id: existing.id, attempt: existing.attempt })
      .update(patch);
    return claimed ? { ...existing, ...patch } : undefined;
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

  /**
   * List a session's document rows (blobs excluded), oldest first. The
   * returned rows have no `file` field at all — the type reflects that so
   * callers cannot branch on a blob that is not there.
   */
  async listBySession(sessionId: string): Promise<IaNotebookDocumentListRow[]> {
    return (await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ session_id: sessionId })
      .select(LIST_COLUMNS)
      .orderBy('created_at', 'asc')) as IaNotebookDocumentListRow[];
  }

  /**
   * Persist a status transition (and optional error detail). When
   * `expectedAttempt` is given, the update only applies while the row is
   * still on that attempt; returns whether the row was written, so a
   * pipeline replaced by a newer upload/retry can abandon itself.
   */
  async updateStatus(
    id: string,
    status: NotebookDocumentStatus,
    error?: string | null,
    expectedAttempt?: number,
  ): Promise<boolean> {
    const condition: Record<string, unknown> = { id };
    if (expectedAttempt !== undefined) {
      condition.attempt = expectedAttempt;
    }
    const affected = await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where(condition)
      .update({
        status,
        error: error ?? null,
        updated_at: new Date().toISOString(),
      });
    return affected > 0;
  }

  /**
   * Mark a row completed and clear its raw-bytes blob in a single UPDATE,
   * so a crash between the two writes cannot leave a completed row that
   * retains (and can never clean up) its blob. Attempt-guarded like
   * updateStatus; returns whether the row was written.
   */
  async complete(id: string, expectedAttempt: number): Promise<boolean> {
    const affected = await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ id, attempt: expectedAttempt })
      .update({
        status: 'completed',
        error: null,
        file: null,
        updated_at: new Date().toISOString(),
      });
    return affected > 0;
  }

  /**
   * Transition a failed row back to `uploading` for a retry, bumping its
   * attempt. Compare-and-swap on the attempt the caller read: returns false
   * (without touching the row) when a concurrent retry or re-upload already
   * moved it, so two concurrent retry requests cannot both drive a pipeline.
   */
  async startRetry(
    id: string,
    expectedAttempt: number,
  ): Promise<IaNotebookDocumentRow | undefined> {
    const affected = await this.db(NOTEBOOK_DOCUMENTS_TABLE)
      .where({ id, attempt: expectedAttempt })
      .update({
        status: 'uploading',
        error: null,
        attempt: expectedAttempt + 1,
        updated_at: new Date().toISOString(),
      });
    if (!affected) {
      return undefined;
    }
    return await this.findById(id);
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
   * Mark rows still in a non-terminal state (`uploading`/`processing`) as
   * failed. Called at plugin startup so documents interrupted by a restart
   * surface as failed + retryable.
   *
   * When `staleBefore` is given, only rows whose `updated_at` predates it
   * are marked. Restricting the sweep to rows already past the staleness
   * TTL keeps it consistent with staleness-on-read and safe in deployments
   * with multiple backend replicas: a row another replica is actively
   * processing (and recently touched) is never failed by this replica's
   * restart.
   */
  async markStaleProcessingFailed(
    message = 'Processing was interrupted by a plugin restart',
    staleBefore?: string,
  ): Promise<number> {
    const query = this.db(NOTEBOOK_DOCUMENTS_TABLE).whereIn('status', [
      'uploading',
      'processing',
    ]);
    // Reassign (not mutate): the query builder chains immutably in the test
    // double, and knex builders accept reassignment identically
    const scoped = staleBefore
      ? query.where('updated_at', '<', staleBefore)
      : query;
    return await scoped.update({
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
