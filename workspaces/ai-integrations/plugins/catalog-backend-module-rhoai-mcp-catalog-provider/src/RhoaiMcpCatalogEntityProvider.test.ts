/*
 * Copyright Red Hat, Inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import type { LoggerService } from '@backstage/backend-plugin-api';
import { RhoaiMcpCatalogEntityProvider } from './RhoaiMcpCatalogEntityProvider';
import type { RhoaiMcpCatalogProviderConfig } from './config';

function logger(): LoggerService {
  const value = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    child: jest.fn(),
  };
  value.child.mockReturnValue(value);
  return value as unknown as LoggerService;
}

const config: RhoaiMcpCatalogProviderConfig = {
  baseUrl: 'https://catalog.example.com',
  pageSize: 2,
  defaultOwner: 'unknown',
  defaultLifecycle: 'production',
};

describe('RhoaiMcpCatalogEntityProvider', () => {
  it('isolates malformed records and continues opaque pagination', async () => {
    const fetchApi = jest.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [
            {
              source_id: 'source',
              name: 'valid',
              version: '1',
              toolCount: 1,
            },
            { name: 'invalid' },
          ],
          nextPageToken: 'opaque-next',
          pageSize: 2,
          size: 2,
        }),
      ),
    );
    const log = logger();
    const provider = new RhoaiMcpCatalogEntityProvider(config, log, {
      tokenProvider: async () => 'token',
      fetchApi,
    });

    const result = await provider.next(undefined);
    expect(result.done).toBe(false);
    expect(result.entities).toHaveLength(2); // one API plus source Location
    expect(result.cursor).toMatchObject({ nextPageToken: 'opaque-next' });
    expect(log.warn).toHaveBeenCalledWith(
      'Skipping unmappable RHOAI MCP Catalog record at page index 1',
    );
  });

  it('finishes naturally on an empty nextPageToken', async () => {
    const provider = new RhoaiMcpCatalogEntityProvider(config, logger(), {
      tokenProvider: async () => 'token',
      fetchApi: jest.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [],
            nextPageToken: '',
            pageSize: 2,
            size: 0,
          }),
        ),
      ),
    });
    await expect(provider.next(undefined)).resolves.toMatchObject({
      done: true,
    });
  });
});
