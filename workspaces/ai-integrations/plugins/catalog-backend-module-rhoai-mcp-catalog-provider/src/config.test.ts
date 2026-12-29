/*
 * Copyright Red Hat, Inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { ConfigReader } from '@backstage/config';
import {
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
              rhoaiMcpCatalog: { rhoaiMcpCatalog: provider },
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
});
