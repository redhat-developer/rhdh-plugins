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

import { CredentialError, type TokenProvider } from './types';

/** Refresh this many seconds before the advertised expiry. */
const REFRESH_SKEW_SECONDS = 60;
const DEFAULT_EXPIRES_IN_SECONDS = 300;

export interface ClientCredentialsOptions {
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scopes?: string[];
  tokenEndpointAuthMethod?: 'client_secret_basic' | 'client_secret_post';
  timeoutMs: number;
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number | string;
}

/**
 * Fetches and caches a service token with the OAuth2 client-credentials grant.
 *
 * Refreshes ahead of expiry, collapses concurrent refreshes into one request,
 * and never exposes the token to the browser.
 */
export class ClientCredentialsTokenProvider implements TokenProvider {
  private token?: string;
  private expiresAt = 0;
  private pending?: Promise<string>;

  constructor(private readonly options: ClientCredentialsOptions) {}

  invalidate(): void {
    this.token = undefined;
    this.expiresAt = 0;
  }

  async getToken(): Promise<string | undefined> {
    if (this.token && Date.now() < this.expiresAt) {
      return this.token;
    }
    if (!this.pending) {
      this.pending = this.fetchToken().finally(() => {
        this.pending = undefined;
      });
    }
    return this.pending;
  }

  private async fetchToken(): Promise<string> {
    const body = new URLSearchParams({ grant_type: 'client_credentials' });
    if (this.options.scopes?.length) {
      body.set('scope', this.options.scopes.join(' '));
    }
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    if (this.options.tokenEndpointAuthMethod === 'client_secret_post') {
      body.set('client_id', this.options.clientId);
      body.set('client_secret', this.options.clientSecret);
    } else {
      headers.Authorization = `Basic ${Buffer.from(
        `${this.options.clientId}:${this.options.clientSecret}`,
      ).toString('base64')}`;
    }

    let response: Response;
    try {
      response = await fetch(this.options.tokenUrl, {
        method: 'POST',
        headers,
        body: body.toString(),
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      throw new CredentialError(
        `Token endpoint request failed: ${(error as Error).message}`,
      );
    }

    if (!response.ok) {
      throw new CredentialError(
        `Token endpoint responded ${response.status} for ${this.options.clientId}`,
      );
    }

    const json = (await response.json()) as TokenResponse;
    if (!json.access_token) {
      throw new CredentialError('Token endpoint returned no access_token');
    }

    const expiresIn = Number(json.expires_in ?? DEFAULT_EXPIRES_IN_SECONDS);
    const lifetime = Number.isFinite(expiresIn)
      ? Math.max(0, expiresIn - REFRESH_SKEW_SECONDS)
      : DEFAULT_EXPIRES_IN_SECONDS;
    this.token = json.access_token;
    this.expiresAt = Date.now() + lifetime * 1_000;
    return this.token;
  }
}
