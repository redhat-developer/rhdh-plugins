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
import { NotAllowedError, NotFoundError } from '@backstage/errors';

import { DocumentStore } from '../documents/documentStore';
import { NotebookSession, SessionMetadata } from '../types/notebooksTypes';
import { buildVectorStoreMetadata, extractSessionFromMetadata } from '../utils';
import { VectorStoresOperator } from '../VectorStoresOperator';

/**
 * Service for managing notebook sessions with dedicated vector stores
 * - Session ID is the vector store ID
 * - Session metadata stored in VectorStore metadata field
 * - Uses VectorStoresOperator to proxy through lightspeed-core
 * - Document rows (and counts) come from the DocumentStore
 */
export class SessionService {
  private logger: LoggerService;
  private client: VectorStoresOperator;
  private store: DocumentStore;
  private providerId: string;

  constructor(
    client: VectorStoresOperator,
    logger: LoggerService,
    store: DocumentStore,
  ) {
    this.client = client;
    this.logger = logger;
    this.store = store;
    this.providerId = 'notebooks';
  }

  /**
   * Create a new notebook session
   * @param userId - User ID creating the session
   * @param name - Session name
   * @param description - Optional session description
   * @param metadata - Optional session metadata
   * @returns Created notebook session
   */
  async createSession(
    userId: string,
    name: string,
    description?: string,
    metadata?: SessionMetadata,
  ): Promise<NotebookSession> {
    const now = new Date().toISOString();

    this.logger.info(`Creating session for user ${userId}`);

    // Build temporary session object to generate metadata
    const tempSession: NotebookSession = {
      session_id: 'temp', // Placeholder - will be replaced with vector store ID
      user_id: userId,
      name,
      description: description || '',
      created_at: now,
      updated_at: now,
      metadata: {
        ...metadata,
        conversation_id: null,
        provider_id: this.providerId,
      },
    };

    const vectorStore = await this.client.vectorStores.create({
      name: name || `Session for ${userId}`,
      provider_id: this.providerId,
      metadata: buildVectorStoreMetadata(tempSession),
    });

    const sessionId = vectorStore.id;

    // Build final session object with actual ID
    const session: NotebookSession = {
      ...tempSession,
      session_id: sessionId,
      document_count: 0,
    };

    this.logger.info(`Created session ${sessionId} for user ${userId}`);
    return session;
  }

  /**
   * Retrieve session metadata and verify ownership
   * @param sessionId - Session ID to retrieve
   * @param userId - User ID requesting access
   * @returns Notebook session and its vector store
   * @throws NotFoundError if session not found or has no metadata
   * @throws NotAllowedError if user does not own the session
   */
  async fetchSession(
    sessionId: string,
    userId: string,
  ): Promise<{ session: NotebookSession; vectorStore: any }> {
    // Retrieve vector store to get metadata
    const vectorStore = await this.client.vectorStores.retrieve(sessionId);

    if (!vectorStore.metadata) {
      throw new NotFoundError(`Session ${sessionId} has no metadata`);
    }

    const session = extractSessionFromMetadata(
      sessionId,
      vectorStore.metadata as Record<string, any>,
    );

    // Verify ownership
    if (session.user_id !== userId) {
      throw new NotAllowedError(
        `User ${userId} does not have access to session ${sessionId}`,
      );
    }

    return { session, vectorStore };
  }

  /**
   * Retrieve a session with its document count and verify ownership
   * @param sessionId - Session ID to retrieve
   * @param userId - User ID requesting access
   * @returns Notebook session including its document count
   * @throws NotFoundError if session not found or has no metadata
   * @throws NotAllowedError if user does not own the session
   */
  async readSession(
    sessionId: string,
    userId: string,
  ): Promise<NotebookSession> {
    const { session } = await this.fetchSession(sessionId, userId);
    session.document_count = await this.getDocumentCount(sessionId);
    return session;
  }

  private async getDocumentCount(sessionId: string): Promise<number> {
    try {
      return await this.store.countBySession(sessionId);
    } catch (error) {
      this.logger.warn(
        `Failed to fetch document count for session ${sessionId}: ${error}`,
      );
      return 0;
    }
  }

  /**
   * Update session details
   * @param sessionId - Session ID to update
   * @param userId - User ID performing the update
   * @param name - New session name (optional)
   * @param description - New session description (optional)
   * @param metadata - New session metadata (optional)
   * @returns Updated notebook session
   * @throws NotAllowedError if user does not own the session
   */
  async updateSession(
    sessionId: string,
    userId: string,
    name?: string,
    description?: string,
    metadata?: SessionMetadata,
  ): Promise<NotebookSession> {
    const { session: existing, vectorStore } = await this.fetchSession(
      sessionId,
      userId,
    );
    existing.document_count = await this.getDocumentCount(sessionId);

    const updated: NotebookSession = {
      ...existing,
      name: name !== undefined ? name : existing.name,
      description:
        description !== undefined ? description : existing.description,
      metadata: metadata !== undefined ? metadata : existing.metadata,
      updated_at: new Date().toISOString(),
    };

    // Update vector store metadata while preserving embedding fields
    await this.client.vectorStores.update(sessionId, {
      embedding_model: vectorStore.embedding_model,
      embedding_dimension: vectorStore.embedding_dimension,
      metadata: buildVectorStoreMetadata(updated),
    });

    return updated;
  }

  /**
   * Delete a session and all associated files
   * @param sessionId - Session ID to delete
   * @param userId - User ID performing the deletion
   * @throws NotAllowedError if user does not own the session
   */
  async deleteSession(sessionId: string, userId: string): Promise<void> {
    // Verify ownership before deletion and get session details
    const { session } = await this.fetchSession(sessionId, userId);
    const conversationId = session.metadata?.conversation_id;

    // Delete associated conversation if it exists
    if (conversationId) {
      try {
        // Access the baseURL from the VectorStoresOperator client
        const baseURL = (this.client as any).baseURL;
        const response = await fetch(
          `${baseURL}/v2/conversations/${encodeURIComponent(conversationId)}?user_id=${encodeURIComponent(userId)}`,
          {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
          },
        );

        if (!response.ok) {
          this.logger.warn(
            `Failed to delete conversation ${conversationId}: HTTP ${response.status}`,
          );
        } else {
          this.logger.info(
            `Deleted conversation ${conversationId} for session ${sessionId}`,
          );
        }
      } catch (error) {
        this.logger.warn(
          `Failed to delete conversation ${conversationId}: ${error}`,
        );
      }
    }

    // Delete all vector store files
    try {
      const filesResponse =
        await this.client.vectorStores.files.list(sessionId);
      const files = filesResponse.data || [];

      await Promise.all(
        files.map(async (file: any) => {
          try {
            await this.client.vectorStores.files.delete(sessionId, file.id);
            this.logger.info(
              `Deleted vector store file ${file.id} (${file.attributes?.title || 'untitled'})`,
            );
          } catch (error) {
            this.logger.warn(
              `Failed to delete vector store file ${file.id}: ${error}`,
            );
          }
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Failed to clean up files for session ${sessionId}: ${error}`,
      );
    }

    // Delete persisted document rows
    try {
      await this.store.deleteBySession(sessionId);
    } catch (error) {
      this.logger.warn(
        `Failed to clean up document rows for session ${sessionId}: ${error}`,
      );
    }

    // Delete the vector store
    await this.client.vectorStores.delete(sessionId);
    this.logger.info(`Session ${sessionId} deleted`);
  }

  /**
   * List all sessions for a user
   * @param userId - User ID to filter sessions
   * @returns Array of notebook sessions sorted by creation date (newest first)
   */
  async listSessions(userId: string): Promise<NotebookSession[]> {
    const vectorStoresPage = await this.client.vectorStores.list();
    const vectorStores = vectorStoresPage.data;
    const sessions: NotebookSession[] = [];

    // Extract sessions first
    for (const store of vectorStores) {
      const session_user_id = (store.metadata?.user_id as string) || '';
      if (session_user_id === userId && store.metadata) {
        try {
          const session = extractSessionFromMetadata(
            store.id,
            store.metadata as Record<string, any>,
          );
          sessions.push(session);
        } catch (error) {
          this.logger.warn(
            `Failed to extract session from vector store ${store.id}: ${error}`,
          );
        }
      }
    }

    // Fetch document counts in parallel
    await Promise.all(
      sessions.map(async session => {
        try {
          session.document_count = await this.store.countBySession(
            session.session_id,
          );
        } catch (error) {
          this.logger.warn(
            `Failed to fetch document count for session ${session.session_id}: ${error}`,
          );
          session.document_count = 0;
        }
      }),
    );

    // Sort by created_at descending (newest first), then session_id for stable ties
    return sessions.sort((a, b) => {
      const byTime =
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (byTime !== 0) {
        return byTime;
      }
      return b.session_id.localeCompare(a.session_id);
    });
  }
}
