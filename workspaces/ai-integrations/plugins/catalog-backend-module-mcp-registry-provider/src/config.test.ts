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
import { readMcpRegistryProviderConfig } from './config';
import { resolveMcpRegistryNativeOptions } from './ingestion';
import { createMockLogger } from './testUtils';

function read(instance: object, warn = jest.fn()) {
  return readMcpRegistryProviderConfig(
    new ConfigReader({
      catalog: {
        providers: {
          mcpRegistry: {
            mcpRegistry: {
              baseUrl: 'https://registry.example.com',
              ...instance,
            },
          },
        },
      },
    }),
    warn,
  )!;
}
function options(instance: object) {
  return resolveMcpRegistryNativeOptions(read(instance));
}

describe('MCP native configuration', () => {
  it('uses defaults for optional empty-string environment substitutions', () => {
    const config = read({
      apiVersion: '',
      baseName: '',
      defaultOwner: '',
      defaultLifecycle: '',
      remotesOnly: '',
      latestVersion: '',
    });
    expect(config.apiVersion).toBe('v1');
    expect(config.baseName).toBeUndefined();
    expect(config.defaultOwner).toBeUndefined();
    expect(config.defaultLifecycle).toBeUndefined();
    expect(config.remotesOnly).toBe(false);
    expect(config.latestVersion).toBe(false);
  });
  it('is inactive when the reserved instance is absent', () => {
    expect(readMcpRegistryProviderConfig(new ConfigReader({}))).toBeUndefined();
    const warn = jest.fn();
    expect(
      readMcpRegistryProviderConfig(
        new ConfigReader({
          catalog: {
            providers: {
              mcpRegistry: { another: { baseUrl: 'https://elsewhere.test' } },
            },
          },
        }),
        warn,
      ),
    ).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('additional instance'),
    );
  });
  it('retains source defaults separately from native defaults and omits optional overrides', () => {
    const config = read({});
    expect(config.apiVersion).toBe('v1');
    expect(config.remotesOnly).toBe(false);
    expect(config.latestVersion).toBe(false);
    expect(config.pageSize).toBeUndefined();
    expect(config.schedule).toBeUndefined();
    expect(options({})).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 2 },
      restLength: { minutes: 30 },
    });
    const logger = createMockLogger();
    resolveMcpRegistryNativeOptions(config, logger);
    expect(logger.warn).not.toHaveBeenCalled();
  });
  it('forwards all six native options', () => {
    const ingestion = {
      burstInterval: { seconds: 17 },
      burstLength: { minutes: 4 },
      restLength: { minutes: 7 },
      backoff: [{ seconds: 2 }],
      rejectEmptySourceCollections: true,
      rejectRemovalsAbovePercentage: 150,
    };
    expect(options({ ingestion })).toEqual(ingestion);
  });
  it('keeps separately read configurations independent', () => {
    expect(
      options({ ingestion: { restLength: { seconds: 12 } } }).restLength,
    ).toEqual({ seconds: 12 });
    expect(options({}).restLength).toEqual({ minutes: 30 });
  });
  it('maps explicit legacy frequency, warns, and gives native rest override precedence', () => {
    const schedule = { frequency: { minutes: 7 }, timeout: { minutes: 3 } };
    const logger = createMockLogger();
    expect(
      resolveMcpRegistryNativeOptions(read({ schedule }), logger).restLength,
    ).toEqual({ minutes: 7 });
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('schedule is deprecated'),
    );
    expect(
      options({ schedule, ingestion: { restLength: { seconds: 45 } } })
        .restLength,
    ).toEqual({ seconds: 45 });
  });
  it.each([{ cron: '*/5 * * * *' }, { trigger: 'manual' }])(
    'requires explicit native rest for unmigratable legacy frequency %j',
    frequency => {
      const schedule = { frequency, timeout: { minutes: 3 } };
      expect(() => options({ schedule })).toThrow(/ingestion.restLength/);
      expect(
        options({ schedule, ingestion: { restLength: { minutes: 2 } } })
          .restLength,
      ).toEqual({ minutes: 2 });
    },
  );
  it.each([-1, Infinity, NaN])(
    'rejects invalid legacy duration %s',
    seconds => {
      expect(() =>
        options({
          schedule: { frequency: { seconds }, timeout: { minutes: 3 } },
        }),
      ).toThrow(/finite nonnegative/);
    },
  );
  it('permits zero rest and upstream percentages above100', () => {
    expect(
      options({
        ingestion: {
          restLength: { seconds: 0 },
          rejectRemovalsAbovePercentage: 250,
        },
      }).rejectRemovalsAbovePercentage,
    ).toBe(250);
  });
  it.each([
    { burstLength: { seconds: 0 } },
    { burstInterval: { seconds: -1 } },
    { restLength: 'soon' },
    { restLength: { fortnights: 2 } },
    { backoff: [] },
    { backoff: [{ seconds: -1 }] },
    { rejectEmptySourceCollections: 'maybe' },
    { rejectRemovalsAbovePercentage: -1 },
    { rejectRemovalsAbovePercentage: Infinity },
    { rejectRemovalsAbovePercentage: 'ten' },
  ])('rejects invalid native settings before registration: %j', ingestion => {
    expect(() => options({ ingestion })).toThrow();
  });
  it('retains exact legacy limit keys only as ignored migration inputs', () => {
    const config = read({ maxEntries: 1, pageLimit: 1 });
    expect(config.maxEntries).toBe(1);
    expect(config.pageLimit).toBe(1);
    expect(options({ maxEntries: 1, pageLimit: 1 })).toEqual(options({}));
  });
  it('accepts ingestion as a known reserved-instance key and rejects nested extra registries', () => {
    expect(
      read({ ingestion: { restLength: { seconds: 1 } } }).ingestion?.restLength,
    ).toEqual({ seconds: 1 });
    expect(() =>
      read({ another: { baseUrl: 'https://elsewhere.test' } }),
    ).toThrow(/keyed instance/);
    expect(() =>
      readMcpRegistryProviderConfig(
        new ConfigReader({
          catalog: {
            providers: { mcpRegistry: { baseUrl: 'https://legacy.test' } },
          },
        }),
      ),
    ).toThrow(/reserved instance/);
  });
  it.each(['', 'broken', 'file:///secrets'])(
    'rejects invalid baseUrl %s',
    baseUrl => {
      expect(() => read({ baseUrl })).toThrow();
    },
  );
  it.each([0, -1, 1.5, Infinity, NaN])(
    'rejects invalid pageSize %s',
    pageSize => {
      expect(() => read({ pageSize })).toThrow();
    },
  );
  it('preserves source strings/defaults and lowercases host allowlists', () => {
    const config = read({
      baseName: 'prefix',
      defaultOwner: 'group:default/team',
      defaultLifecycle: 'production',
      hostAllowList: ['REGISTRY.EXAMPLE.COM'],
      remotesOnly: true,
      latestVersion: true,
      pageSize: 37,
    });
    expect(config).toEqual(
      expect.objectContaining({
        baseName: 'prefix',
        defaultOwner: 'group:default/team',
        defaultLifecycle: 'production',
        hostAllowList: ['registry.example.com'],
        remotesOnly: true,
        latestVersion: true,
        pageSize: 37,
      }),
    );
  });
  it('rejects a disallowed configured hostname', () => {
    expect(() => read({ hostAllowList: ['elsewhere.test'] })).toThrow(
      /hostAllowList/,
    );
  });
  it('warns when host restrictions are omitted', () => {
    const warn = jest.fn();
    read({}, warn);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('hostAllowList is not configured'),
    );
  });
});
