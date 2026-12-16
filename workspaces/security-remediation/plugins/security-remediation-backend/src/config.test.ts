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

import { ConfigReader } from '@backstage/config';

import { readConfig } from './config';

function read(data: Record<string, unknown>) {
  return readConfig(
    new ConfigReader({ 'security-remediation': data } as never),
  );
}

describe('readConfig', () => {
  it('requires tpa', () => {
    expect(() => read({})).toThrow(/security-remediation\.tpa is required/);
  });

  it('defaults to service credentials', () => {
    const config = read({
      tpa: { baseUrl: 'http://tpa/' },
    });

    expect(config.tpa.baseUrl).toBe('http://tpa');
    expect(config.tpa.credentials).toEqual({ type: 'none' });
    expect(config.tpa.timeoutMs).toBe(10_000);
    expect(config.integrations).toEqual({ lightwell: undefined });
  });

  it('reads a static token', () => {
    const config = read({
      tpa: { baseUrl: 'http://tpa', auth: { token: 'tpa-token' } },
    });

    expect(config.tpa.credentials).toEqual({
      type: 'static',
      token: 'tpa-token',
    });
  });

  it('reads client credentials with defaults', () => {
    const config = read({
      tpa: {
        baseUrl: 'http://tpa',
        auth: {
          clientCredentials: {
            tokenUrl: 'https://sso.example/token',
            clientId: 'id',
            clientSecret: 'secret',
            scopes: ['api.read'],
          },
        },
      },
    });

    expect(config.tpa.credentials).toEqual({
      type: 'clientCredentials',
      tokenUrl: 'https://sso.example/token',
      clientId: 'id',
      clientSecret: 'secret',
      scopes: ['api.read'],
      tokenEndpointAuthMethod: undefined,
      timeoutMs: 10_000,
    });
  });

  it('enables an integration when it has credentials', () => {
    const config = read({
      tpa: { baseUrl: 'http://tpa' },
      integrations: {
        lightwell: {
          auth: {
            clientCredentials: {
              tokenUrl: 'https://sso.example/token',
              clientId: 'id',
              clientSecret: 'secret',
            },
          },
        },
      },
    });

    expect(config.integrations.lightwell).toMatchObject({
      enabled: true,
      baseUrl: 'https://console.redhat.com/api/lightwell/v0.1',
    });
    expect(config.integrations.lightwell?.credentials.type).toBe(
      'clientCredentials',
    );
  });

  it('rejects an integration this release does not support', () => {
    expect(() =>
      read({
        tpa: { baseUrl: 'http://tpa' },
        integrations: { snyk: { token: 'x' } },
      }),
    ).toThrow(/Unsupported security-remediation integration "snyk"/);
  });

  it('leaves the integration disabled without credentials', () => {
    const config = read({
      tpa: { baseUrl: 'http://tpa' },
      integrations: { lightwell: {} },
    });

    expect(config.integrations.lightwell?.enabled).toBe(false);
  });

  it('rejects an unsupported token endpoint auth method', () => {
    expect(() =>
      read({
        tpa: {
          baseUrl: 'http://tpa',
          auth: {
            clientCredentials: {
              tokenUrl: 'https://sso.example/token',
              clientId: 'id',
              clientSecret: 'secret',
              tokenEndpointAuthMethod: 'private_key_jwt',
            },
          },
        },
      }),
    ).toThrow(/unsupported tokenEndpointAuthMethod/);
  });
});
