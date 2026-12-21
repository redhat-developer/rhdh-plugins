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

/** How a source or provider authenticates against its API. */
export type CredentialConfig =
  | { type: 'none' }
  | { type: 'static'; token: string }
  | {
      type: 'clientCredentials';
      tokenUrl: string;
      clientId: string;
      clientSecret: string;
      scopes?: string[];
      tokenEndpointAuthMethod?: 'client_secret_basic' | 'client_secret_post';
      timeoutMs: number;
    };

/** Supplies a bearer token for outbound calls. */
export interface TokenProvider {
  getToken(): Promise<string | undefined>;
  /** Drops a cached token so the next call fetches a new one. */
  invalidate?(): void;
}

/** Raised when a token cannot be obtained (endpoint down, bad credentials). */
export class CredentialError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CredentialError';
  }
}
