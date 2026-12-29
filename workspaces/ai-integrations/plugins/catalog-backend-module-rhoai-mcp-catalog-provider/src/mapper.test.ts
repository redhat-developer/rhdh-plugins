/*
 * Copyright Red Hat, Inc.
 * Licensed under the Apache License, Version 2.0 (the "License");
 */

import { mapRhoaiMcpServerToEntity } from './mapper';

const defaults = {
  owner: 'platform-team',
  lifecycle: 'experimental',
  placeholderRemoteUrl: 'https://catalog.example.com',
};

describe('mapRhoaiMcpServerToEntity', () => {
  it('maps RHOAI identity, endpoints and OCI artifact metadata', () => {
    const entity = mapRhoaiMcpServerToEntity(
      {
        source_id: 'rhoai-source',
        name: 'weather',
        version: '1.2.3',
        toolCount: 2,
        displayName: 'Weather MCP',
        endpoints: {
          http: 'https://weather.example.com/mcp',
          sse: 'https://weather.example.com/sse',
        },
        artifacts: [{ uri: 'oci://quay.io/example/weather@sha256:123' }],
        documentationUrl: 'https://docs.example.com/weather',
      },
      defaults,
    );

    expect(entity).toMatchObject({
      kind: 'API',
      metadata: {
        title: 'Weather MCP',
        annotations: {
          'rhoai.redhat.com/mcp-source-id': 'rhoai-source',
          'rhoai.redhat.com/mcp-artifacts':
            '["oci://quay.io/example/weather@sha256:123"]',
        },
      },
      spec: {
        type: 'mcp-server',
        owner: 'platform-team',
        lifecycle: 'experimental',
        remotes: [
          { type: 'streamable-http', url: 'https://weather.example.com/mcp' },
          { type: 'sse', url: 'https://weather.example.com/sse' },
        ],
      },
    });
    expect(entity.metadata.name).toMatch(/^rhoai\.mcp__/);
  });

  it('uses source id, name and version for stable distinct identity', () => {
    const first = mapRhoaiMcpServerToEntity(
      { source_id: 'a', name: 'weather', version: '1', toolCount: 0 },
      defaults,
    );
    const second = mapRhoaiMcpServerToEntity(
      { source_id: 'b', name: 'weather', version: '1', toolCount: 0 },
      defaults,
    );
    expect(first.metadata.name).not.toBe(second.metadata.name);
  });

  it.each([
    {},
    { source_id: '', name: 'a', version: '1', toolCount: 0 },
    { source_id: 's', name: 'a', version: '1', toolCount: -1 },
  ])('rejects malformed records %#', record => {
    expect(() => mapRhoaiMcpServerToEntity(record, defaults)).toThrow();
  });
});
