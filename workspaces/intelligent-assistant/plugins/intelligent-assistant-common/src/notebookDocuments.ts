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

/**
 * Notebook document types shared between the intelligent-assistant backend
 * and frontend (RHIDP-18487).
 */

/**
 * Lifecycle state of a notebook document.
 *
 * `uploading` → `processing` → `completed`, or `failed` with the error
 * detail persisted alongside the document. Failed documents are retryable
 * via the retry endpoint without re-uploading the file.
 *
 * Kept in sync with NotebookDocumentStatus in the backend's documentStore.
 *
 * @public
 */
export type NotebookDocumentStatus =
  'uploading' | 'processing' | 'completed' | 'failed';

/**
 * A document within a notebook session, as returned by
 * `GET /v1/sessions/:sessionId/documents`.
 *
 * @public
 */
export interface NotebookSessionDocument {
  /** The document title (documents are keyed by title within a session) */
  document_id: string;
  source_type: 'text' | 'pdf' | 'md' | 'json' | 'yaml' | 'log';
  created_at: string;
  updated_at: string;
  /** Processing lifecycle state */
  status?: NotebookDocumentStatus;
  /** Failure detail when status is `failed` */
  error?: string;
}

/** Response of `POST /v1/sessions/:sessionId/documents/:documentId/retry`.
 *
 * @public
 */
export interface NotebookDocumentRetryResponse {
  status: 'processing' | 'error';
  document_id?: string;
  session_id?: string;
  message?: string;
  error?: string;
}

/** Response of `GET /v1/sessions/:sessionId/documents/:documentId/status`.
 *
 * @public
 */
export interface NotebookDocumentStatusResponse {
  status: NotebookDocumentStatus;
  document_id: string;
  session_id: string;
  error?: string;
}
