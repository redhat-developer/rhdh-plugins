/*
 * Copyright Red Hat, Inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { createCaDispatcher, RhoaiMcpCatalogClient } from './client';

describe('RhoaiMcpCatalogClient', () => {
  it('uses bearer authentication and opaque pagination without redirects', async () => {
    const fetchApi = jest.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [],
          nextPageToken: 'next',
          pageSize: 25,
          size: 0,
        }),
      ),
    );
    const tokenProvider = jest.fn().mockResolvedValue(' rotating-token ');
    const client = new RhoaiMcpCatalogClient(
      'https://catalog.example.com/root/',
      tokenProvider,
      fetchApi,
    );

    await expect(
      client.listMcpServers({ pageSize: 25, nextPageToken: '+/%opaque' }),
    ).resolves.toMatchObject({ nextPageToken: 'next' });
    const [url, init] = fetchApi.mock.calls[0];
    expect(url.pathname).toBe('/root/api/mcp_catalog/v1alpha1/mcp_servers');
    expect(url.searchParams.get('nextPageToken')).toBe('+/%opaque');
    expect(init).toEqual({
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer rotating-token',
      },
      redirect: 'error',
    });
    expect(tokenProvider).toHaveBeenCalledTimes(1);
  });

  it('does not include response bodies or tokens in HTTP errors', async () => {
    const client = new RhoaiMcpCatalogClient(
      'https://catalog.example.com',
      async () => 'TOP_SECRET',
      jest.fn().mockResolvedValue(new Response('SECRET_BODY', { status: 401 })),
    );
    const error = await client.listMcpServers({}).catch(value => value);
    expect(String(error)).toContain('HTTP 401');
    expect(String(error)).not.toMatch(/TOP_SECRET|SECRET_BODY/);
  });

  it('does not expose details from transport or TLS failures', async () => {
    const client = new RhoaiMcpCatalogClient(
      'https://catalog.example.com',
      async () => 'TOP_SECRET',
      jest
        .fn()
        .mockRejectedValue(
          new Error('certificate rejected by SECRET_INTERNAL_PROXY'),
        ),
    );
    const error = await client.listMcpServers({}).catch(value => value);
    expect(String(error)).toContain('before receiving an HTTP response');
    expect(String(error)).not.toMatch(/TOP_SECRET|SECRET_INTERNAL_PROXY/);
  });

  it('creates a TLS dispatcher from base64-encoded PEM CA data', async () => {
    const caData = Buffer.from(
      '-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----',
    ).toString('base64');
    const dispatcher = createCaDispatcher(caData);
    expect(dispatcher).toBeDefined();
    await dispatcher?.close();

    expect(() =>
      createCaDispatcher(Buffer.from('not a certificate').toString('base64')),
    ).toThrow(/base64-encoded PEM CA certificate/);
  });

  it.each([null, {}, { items: [] }])(
    'rejects malformed response %j',
    async body => {
      const client = new RhoaiMcpCatalogClient(
        'https://catalog.example.com',
        async () => 'token',
        jest.fn().mockResolvedValue(new Response(JSON.stringify(body ?? null))),
      );
      await expect(client.listMcpServers({})).rejects.toThrow(/invalid page/);
    },
  );
});
