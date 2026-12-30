/*
 * Copyright Red Hat, Inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigReader } from '@backstage/config';
import {
  createAccessTokenProvider,
  DEFAULT_SERVICE_ACCOUNT_TOKEN_FILE,
  readRhoaiMcpCatalogProviderConfig,
} from './config';

function root(
  provider?: Record<string, string | number | boolean>,
): ConfigReader {
  return new ConfigReader(
    provider
      ? {
          catalog: {
            providers: {
              rhoaiMcpCatalog: { default: provider },
            },
          },
        }
      : {},
  );
}

describe('RHOAI MCP Catalog provider config', () => {
  it('is inactive when the reserved instance is absent', () => {
    expect(readRhoaiMcpCatalogProviderConfig(root())).toBeUndefined();
  });

  it('can be disabled without retaining a valid endpoint', () => {
    expect(
      readRhoaiMcpCatalogProviderConfig(root({ enabled: false })),
    ).toBeUndefined();
  });

  it('defaults to the rotating service-account token file', () => {
    expect(
      readRhoaiMcpCatalogProviderConfig(
        root({ baseUrl: 'https://catalog.example.com' }),
      ),
    ).toMatchObject({
      tokenFile: DEFAULT_SERVICE_ACCOUNT_TOKEN_FILE,
      defaultOwner: 'unknown',
      defaultLifecycle: 'production',
    });
  });

  it('rejects ambiguous credentials and invalid pagination', () => {
    expect(() =>
      readRhoaiMcpCatalogProviderConfig(
        root({
          baseUrl: 'https://catalog.example.com',
          token: 'token',
          tokenFile: '/token',
        }),
      ),
    ).toThrow(/both token and tokenFile/);
    expect(() =>
      readRhoaiMcpCatalogProviderConfig(
        root({ baseUrl: 'https://catalog.example.com', pageSize: 0 }),
      ),
    ).toThrow(/pageSize/);
  });

  it('rejects endpoints that could expose the bearer token', () => {
    expect(() =>
      readRhoaiMcpCatalogProviderConfig(
        root({ baseUrl: 'http://catalog.example.com' }),
      ),
    ).toThrow(/must use HTTPS/);
    expect(() =>
      readRhoaiMcpCatalogProviderConfig(
        root({ baseUrl: 'https://user:password@catalog.example.com' }),
      ),
    ).toThrow(/must not contain credentials/);
  });

  it('requires tokenFile to reference an absolute mounted path', () => {
    expect(() =>
      readRhoaiMcpCatalogProviderConfig(
        root({
          baseUrl: 'https://catalog.example.com',
          tokenFile: 'relative/token',
        }),
      ),
    ).toThrow(/absolute path/);
  });

  it('accepts KubeConfig-style base64 CA data', () => {
    const caData = Buffer.from(
      '-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----',
    ).toString('base64');
    expect(
      readRhoaiMcpCatalogProviderConfig(
        root({ baseUrl: 'https://catalog.example.com', caData }),
      ),
    ).toMatchObject({ caData });
  });

  it('rereads a mounted token file so projected tokens can rotate', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'rhoai-mcp-token-'));
    const tokenFile = join(directory, 'token');
    try {
      await writeFile(tokenFile, 'first-token');
      const tokenProvider = createAccessTokenProvider({
        baseUrl: 'https://catalog.example.com',
        tokenFile,
        defaultOwner: 'unknown',
        defaultLifecycle: 'production',
      });
      await expect(tokenProvider()).resolves.toBe('first-token');

      await writeFile(tokenFile, 'rotated-token');
      await expect(tokenProvider()).resolves.toBe('rotated-token');
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });
});
