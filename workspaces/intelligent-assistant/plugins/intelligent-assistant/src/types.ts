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

import type { SourcesCardProps } from '@patternfly/chatbot';
import type { AlertProps } from '@patternfly/react-core';

import type { NotebookDocumentStatus } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant-common';

import type { IntelligentAssistantMessageKey } from './translations/ref';

/** Translation keys used by hardcoded sample prompts (no interpolations). */
export type SamplePromptKey = Extract<
  IntelligentAssistantMessageKey,
  `prompts.${string}`
>;

/** Translation keys used by notebook welcome prompts (no interpolations). */
export type NotebookPromptKey = Extract<
  IntelligentAssistantMessageKey,
  `notebooks.prompts.${string}`
>;

export type Conversations = {
  [key: string]: {
    user: string;
    bot: string;
    model: string;
    loading: boolean;
    timestamp: string;
    botTimestamp: string;
    error?: AlertProps;
  };
};

/**
 * @public
 * Referenced document metadata
 */
export type ReferencedDocument = {
  doc_title: string;
  doc_url: string;
  doc_description?: string;
  source?: string;
};

/**
 * @public
 * List of referenced documents
 */
export type ReferencedDocuments = ReferencedDocument[];

/**
 * @public
 * LCS model type - embedding or llm
 */
export type LCSModelType = 'embedding' | 'llm';

/**
 * @public
 * LCS model API model type
 */
export type LCSModelApiModelType = 'embedding' | 'llm';

/**
 * @public
 * LCS Model interface
 */
export interface LCSModel {
  identifier: string;
  metadata: {
    embedding_dimension: number;
  };
  api_model_type: LCSModelApiModelType;
  provider_id: string;
  type: 'model';
  provider_resource_id: string;
  model_type: LCSModelType;
  /**
   * Whether the model supports vision (JPEG image) input, set by the backend
   * GET /v1/models handler; absent if capability could not be determined.
   */
  supportsVision?: boolean;
}

/**
 * @public
 * Skill available in the Intelligent Assistant catalog
 */
export type Skill = {
  name: string;
  description: string;
};

export interface LCSConversation {
  provider: string;
  model: string;
  messages: BaseMessage[];
  started_at: string;
  completed_at: string;
  referenced_documents?: ReferencedDocuments;
}

export interface LCSShield {
  identifier: string;
  provider_id: string;
  type: 'shield';
  params: {};
  provider_resource_id: string;
}

/**
 * @public
 * Base message interface for chat messages
 */
export interface BaseMessage {
  name: string;
  type: string;
  id: number;
  content: string;
  model: string;
  timestamp: string;
  sources?: SourcesCardProps;
  referenced_documents?: ReferencedDocuments;
  error?: AlertProps;
}

/**
 * @public
 * Conversation summary type
 */
export type ConversationSummary = {
  conversation_id: string;
  last_message_timestamp: number;
  topic_summary: string | null;
};

export enum SupportedFileType {
  JSON = 'application/json',
  YAML = 'application/x-yaml',
  TEXT = 'text/plain',
}
export interface FileContent {
  content: string;
  type: string;
  name: string;
}

/**
 * @public
 * Attachment type for file attachments in chat messages
 */
export type Attachment = {
  attachment_type: string;
  content_type: string;
  content: string;
};

/**
 * @public
 * List of conversation summaries
 */
export type ConversationList = ConversationSummary[];

export type SamplePrompt =
  | {
      title: string;
      message: string;
    }
  | {
      titleKey: SamplePromptKey;
      messageKey: SamplePromptKey;
    };

export type SamplePrompts = SamplePrompt[];

/**
 * @public
 * Feedback capture payload for user feedback on AI responses
 */
export type CaptureFeedback = {
  conversation_id: string;
  user_question: string;
  llm_response: string;
  user_feedback: string;
  sentiment: number;
};

// Tool Calling Types
export interface ToolCall {
  id: number | string;
  toolName: string;
  description?: string;
  arguments: Record<string, any>;
  response?: string;
  startTime: number;
  endTime?: number;
  executionTime?: number; // in seconds
  isLoading: boolean;
}

export interface ToolCallEvent {
  id: number | string;
  token?: string | { tool_name: string; arguments: Record<string, any> };
  name?: string;
  args?: Record<string, any>;
  arguments?: Record<string, any>;
  type?: string;
}

export interface ToolResultEvent {
  id: number | string;
  token?: { tool_name: string; response: string };
  status?: string;
  content?: string;
}

/**
 * @public
 * Notebook session metadata from AI Notebooks API
 */
export type NotebookSessionMetadata = {
  category?: string;
  tags?: string[];
  project?: string;
  document_ids?: string[];
  conversation_id?: string;
};

/**
 * @public
 * Notebook session from AI Notebooks API
 */
export type NotebookSession = {
  session_id: string;
  user_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  document_count?: number;
  metadata?: NotebookSessionMetadata;
};

/**
 * @public
 * Supported file types for notebook document uploads
 */
export type NotebookDocumentSourceType =
  'text' | 'pdf' | 'md' | 'json' | 'yaml' | 'log';

/**
 * @public
 * Document within a notebook session
 */
export type SessionDocument = {
  document_id: string;
  title: string;
  session_id: string;
  user_id: string;
  source_type: NotebookDocumentSourceType;
  created_at: string;
  metadata?: Record<string, any>;
};

/**
 * @public
 * Response from the document upload endpoint (HTTP 202)
 */
export type UploadDocumentResponse = {
  status: 'processing';
  document_id: string;
  session_id: string;
  message: string;
};

/**
 * @public
 * Document processing status from the status polling endpoint.
 * The status union is the shared NotebookDocumentStatus contract from
 * intelligent-assistant-common, so it cannot drift from what the backend
 * emits.
 */
export type DocumentStatus = {
  status: NotebookDocumentStatus;
  document_id: string;
  session_id: string;
  error?: string;
};

/**
 * @public
 * Response wrapper for session creation
 */
export type SessionResponse = {
  status: 'success' | 'error';
  session?: NotebookSession;
  message?: string;
  error?: string;
};

/**
 * @public
 * Response wrapper for document list
 */
export type DocumentListResponse = {
  status: 'success' | 'error';
  session_id?: string;
  documents?: SessionDocument[];
  count?: number;
  error?: string;
};
