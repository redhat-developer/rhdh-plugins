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

import { LightwellApiClient } from './LightwellApiClient';

const versions = {
  data: [
    {
      name: 'logback-classic',
      group: 'ch.qos.logback',
      version: '1.2.11',
      release: 'rhlw-00001',
      purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11.rhlw-00001',
      repository: 'https://repo-a',
    },
    {
      name: 'logback-classic',
      group: 'ch.qos.logback',
      version: '1.5.18',
      release: 'rhlw-00003',
      purl: 'pkg:maven/ch.qos.logback/logback-classic@1.5.18.rhlw-00003',
      repository: 'https://repo-b',
    },
    {
      name: 'logback-classic-blackbox',
      group: 'ch.qos.logback',
      version: '9.9.9',
      release: 'rhlw-00009',
      purl: 'pkg:maven/ch.qos.logback/logback-classic-blackbox@9.9.9.rhlw-00009',
      repository: 'https://repo-c',
    },
  ],
};

describe('LightwellApiClient', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
  });

  it('lists every remediated build for the exact package', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => versions,
    })) as unknown as typeof fetch;

    const client = new LightwellApiClient({
      enabled: true,
      baseUrl: 'https://security-remediation.invalid',
      token: 'token',
    });
    const facts = await client.getFacts([
      {
        basePurl: 'pkg:maven/ch.qos.logback/logback-classic',
        version: '1.2.11.rhlw-00001',
      },
    ]);

    expect(facts['pkg:maven/ch.qos.logback/logback-classic']).toEqual({
      securityLevel: 'remediated',
      repository: 'https://repo-a',
      builds: ['1.5.18.rhlw-00003', '1.2.11.rhlw-00001'],
    });
  });

  it('combines the purl version with the release when it is missing', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            name: 'logback-classic',
            group: 'ch.qos.logback',
            version: '1.2.11',
            release: 'rhlw-00001',
            purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
            repository: 'https://repo-a',
          },
        ],
      }),
    })) as unknown as typeof fetch;

    const client = new LightwellApiClient({
      enabled: true,
      baseUrl: 'https://security-remediation.invalid',
      token: 'token',
    });
    const facts = await client.getFacts([
      {
        basePurl: 'pkg:maven/ch.qos.logback/logback-classic',
        version: '1.2.11.rhlw-00001',
      },
    ]);

    expect(facts['pkg:maven/ch.qos.logback/logback-classic'].builds).toEqual([
      '1.2.11.rhlw-00001',
    ]);
  });

  it('queries Python for a PyPI PURL and keeps the PyPI fact key', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            name: 'pypdf2',
            version: '3.0.1',
            release: 'rhlw.1',
            purl: 'pkg:pypi/pypdf2@3.0.1+rhlw.1',
            repository:
              'https://packages.redhat.com/lightwell/python/remediated',
          },
        ],
      }),
    })) as unknown as typeof fetch;

    const client = new LightwellApiClient({
      enabled: true,
      baseUrl: 'https://security-remediation.invalid',
      token: 'token',
    });
    const facts = await client.getFacts([
      { basePurl: 'pkg:pypi/pypdf2', version: '3.0.1+rhlw.1' },
    ]);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('ecosystem=python&name=pypdf2'),
      expect.any(Object),
    );
    expect(facts['pkg:pypi/pypdf2']).toEqual({
      securityLevel: 'remediated',
      repository: 'https://packages.redhat.com/lightwell/python/remediated',
      builds: ['3.0.1+rhlw.1'],
    });
  });
});
