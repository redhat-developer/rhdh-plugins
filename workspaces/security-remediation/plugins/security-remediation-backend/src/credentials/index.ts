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

import { ClientCredentialsTokenProvider } from './clientCredentials';
import { StaticTokenProvider } from './static';
import type { CredentialConfig, TokenProvider } from './types';

export { ClientCredentialsTokenProvider } from './clientCredentials';
export { StaticTokenProvider } from './static';
export { CredentialError } from './types';
export type { CredentialConfig, TokenProvider } from './types';

/** Builds the token provider for one source or integration. */
export function createTokenProvider(config: CredentialConfig): TokenProvider {
  switch (config.type) {
    case 'static':
      return new StaticTokenProvider(config.token);
    case 'clientCredentials':
      return new ClientCredentialsTokenProvider({
        tokenUrl: config.tokenUrl,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        scopes: config.scopes,
        tokenEndpointAuthMethod: config.tokenEndpointAuthMethod,
        timeoutMs: config.timeoutMs,
      });
    case 'none':
      return new StaticTokenProvider(undefined);
    default: {
      const exhaustive: never = config;
      throw new Error(
        `Unsupported credential configuration: ${JSON.stringify(exhaustive)}`,
      );
    }
  }
}

/**
 * Calls `fn` with the current token, retrying once with a fresh token when the
 * target rejects it and the provider can refresh.
 */
export async function withCredentialRetry<T>(
  tokens: TokenProvider,
  fn: (token?: string) => Promise<T>,
  isAuthError: (error: unknown) => boolean,
): Promise<T> {
  const token = await tokens.getToken();
  try {
    return await fn(token);
  } catch (error) {
    if (!isAuthError(error) || !tokens.invalidate) {
      throw error;
    }
    tokens.invalidate();
    return fn(await tokens.getToken());
  }
}
