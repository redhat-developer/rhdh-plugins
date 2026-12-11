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
import { mockServices } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';

import { readModelCatalogApiEntityConfigs } from './config';
import { resolveModelCatalogNativeOptions } from './ingestion';

function options(instance: object, id = 'kserve-kubeflow-connector') {
  const [config] = readModelCatalogApiEntityConfigs(
    new ConfigReader({
      catalog: { providers: { modelCatalog: { [id]: instance } } },
    }),
  );
  return resolveModelCatalogNativeOptions(config);
}

describe('resolveModelCatalogNativeOptions', () => {
  it('applies D18 adapter defaults and omits absent optional fields', () => {
    const result = options({});
    expect(result).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 2 },
      restLength: { seconds: 30 },
    });
    expect(Object.keys(result)).not.toContain('backoff');
    expect(Object.keys(result)).not.toContain('rejectEmptySourceCollections');
    expect(Object.keys(result)).not.toContain('rejectRemovalsAbovePercentage');
  });

  it('forwards all six native fields when overridden', () => {
    expect(
      options({
        ingestion: {
          burstInterval: { seconds: 10 },
          burstLength: { minutes: 1 },
          restLength: { minutes: 15 },
          backoff: [{ seconds: 30 }, { minutes: 2 }],
          rejectEmptySourceCollections: true,
          rejectRemovalsAbovePercentage: 150,
        },
      }),
    ).toEqual({
      burstInterval: { seconds: 10 },
      burstLength: { minutes: 1 },
      restLength: { minutes: 15 },
      backoff: [{ seconds: 30 }, { minutes: 2 }],
      rejectEmptySourceCollections: true,
      rejectRemovalsAbovePercentage: 150,
    });
  });

  it('keeps overrides independent between instances', () => {
    const configs = readModelCatalogApiEntityConfigs(
      new ConfigReader({
        catalog: {
          providers: {
            modelCatalog: {
              a: { ingestion: { restLength: { minutes: 1 } } },
              b: {},
            },
          },
        },
      }),
    );
    const [a, b] = configs.map(c => resolveModelCatalogNativeOptions(c));
    expect(a.restLength).toEqual({ minutes: 1 });
    expect(b.restLength).toEqual({ seconds: 30 });
  });

  it('rejects a legacy cluster entry using the newly reserved ingestion key', () => {
    expect(() =>
      options({
        ingestion: { name: 'old-cluster', url: 'https://cluster.example.com' },
      }),
    ).toThrow(/ingestion.*reserved.*cluster/i);
  });

  it('maps a duration-based legacy schedule frequency to restLength and warns', () => {
    const logger = mockServices.logger.mock();
    const [config] = readModelCatalogApiEntityConfigs(
      new ConfigReader({
        catalog: {
          providers: {
            modelCatalog: {
              x: {
                schedule: {
                  frequency: { minutes: 7 },
                  timeout: { minutes: 3 },
                },
              },
            },
          },
        },
      }),
    );
    expect(resolveModelCatalogNativeOptions(config, logger).restLength).toEqual(
      { minutes: 7 },
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('schedule is deprecated'),
    );
  });

  it('prefers an explicit ingestion.restLength over the legacy schedule', () => {
    expect(
      options({
        schedule: { frequency: { minutes: 7 }, timeout: { minutes: 3 } },
        ingestion: { restLength: { seconds: 45 } },
      }).restLength,
    ).toEqual({ seconds: 45 });
  });

  it.each([-1, Number.POSITIVE_INFINITY, Number.NaN])(
    'rejects an invalid legacy schedule duration %s before native registration',
    seconds => {
      expect(() =>
        options({
          schedule: { frequency: { seconds }, timeout: { minutes: 3 } },
        }),
      ).toThrow(/finite nonnegative/);
    },
  );

  it('preserves a zero legacy rest duration', () => {
    expect(
      options({
        schedule: { frequency: { seconds: 0 }, timeout: { minutes: 3 } },
      }).restLength,
    ).toEqual({ seconds: 0 });
  });

  it('fails startup for a cron legacy frequency without restLength', () => {
    expect(() =>
      options({
        schedule: {
          frequency: { cron: '*/5 * * * *' },
          timeout: { minutes: 3 },
        },
      }),
    ).toThrow(/ingestion\.restLength/);
  });

  it('accepts a cron legacy frequency when restLength is explicit', () => {
    expect(
      options({
        schedule: {
          frequency: { cron: '*/5 * * * *' },
          timeout: { minutes: 3 },
        },
        ingestion: { restLength: { minutes: 5 } },
      }).restLength,
    ).toEqual({ minutes: 5 });
  });

  it.each([
    [{ burstLength: { seconds: 0 } }, /burstLength must be greater than zero/],
    [{ burstInterval: { seconds: -1 } }, /finite nonnegative/],
    [{ restLength: 'soon' }, /ingestion\.restLength/],
    [{ restLength: { fortnights: 1 } }, /not a valid duration/],
    [{ backoff: [] }, /backoff must not be empty/],
    [{ backoff: [{ minutes: -5 }] }, /backoff\[0\]/],
    [{ rejectEmptySourceCollections: 'maybe' }, /rejectEmptySourceCollections/],
    [{ rejectRemovalsAbovePercentage: -1 }, /finite and nonnegative/],
    [{ rejectRemovalsAbovePercentage: 'ten' }, /rejectRemovalsAbovePercentage/],
  ])('rejects invalid ingestion %p', (ingestion, message) => {
    expect(() => options({ ingestion })).toThrow(message);
  });
});
