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

/** One page returned by the RHOAI MCP Catalog API. @public */
export interface RhoaiMcpCatalogPage {
  items: unknown[];
  nextPageToken: string;
  pageSize: number;
  size: number;
}

/** Fields consumed from one RHOAI MCP Catalog server record. @public */
export interface RhoaiMcpServer {
  source_id: string;
  name: string;
  version: string;
  toolCount: number;
  displayName?: string;
  description?: string;
  provider?: string;
  deploymentMode?: 'local' | 'remote';
  transports?: Array<'stdio' | 'http' | 'sse'>;
  endpoints?: {
    http?: string;
    sse?: string;
  };
  artifacts?: Array<{ uri: string }>;
  documentationUrl?: string;
  repositoryUrl?: string;
  sourceCodeUrl?: string;
  tags?: string[];
  license?: string;
}

/** Supplies a bearer token, allowing projected tokens to rotate. @public */
export type AccessTokenProvider = () => Promise<string>;
