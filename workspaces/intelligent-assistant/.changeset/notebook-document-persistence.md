---
'@red-hat-developer-hub/backstage-plugin-intelligent-assistant': minor
'@red-hat-developer-hub/backstage-plugin-intelligent-assistant-backend': minor
'@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common': minor
---

Persist AI Notebooks document uploads in the plugin database and process them asynchronously (RHIDP-18487).

- Document uploads return `202` immediately after the metadata and raw bytes are stored; parsing and vector-store indexing run in the background, and documents appear in the session's document list right away with a `status` (`uploading` / `processing` / `completed` / `failed`) and, on failure, a persisted `error` detail.
- **Breaking behavioral change:** parse and conversion errors that previously rejected the upload synchronously (HTTP 400) are now reported asynchronously through the document `status` and list endpoints after the `202` acceptance. Clients must not treat a `2xx` upload response as "the file was accepted and parsed" — poll the status endpoint for the outcome.
- **Breaking wire change:** the status endpoint's values changed from the vector store's `in_progress` to `uploading`/`processing`, and `cancelled` no longer occurs. Third-party consumers matching on `in_progress` or `cancelled` must be updated.
- Failed documents can be re-processed via the new `POST /v1/sessions/:sessionId/documents/:documentId/retry` endpoint without re-uploading the file.
- In-flight documents whose last update is older than a configurable staleness threshold (`intelligent-assistant.notebooks.documentStaleAfterMinutes`, default 10, minimum 1) are reported as `failed` (retryable) on read and persisted as `failed` at plugin startup; recently-touched rows are never swept, which keeps restart recovery safe with multiple backend replicas.
- Document list and status responses gain additive `status` and `error` fields, with shared types exported from `@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common`.

Documents uploaded before this change exist only in the vector store; at startup the plugin imports them into the document store as `completed` rows (without their raw bytes), so they remain visible in the document list and fully manageable. The frontend document-status type now uses the shared `NotebookDocumentStatus` contract, replacing the stale `'in_progress'`/`'cancelled'` status values.
