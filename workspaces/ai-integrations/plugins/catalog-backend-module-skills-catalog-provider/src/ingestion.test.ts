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

import { readSkillsCatalogProviderConfigs } from './config';
import { resolveSkillsNativeOptions } from './ingestion';

function options(instance: object, id = 'skills') {
  const [config] = readSkillsCatalogProviderConfigs(
    new ConfigReader({
      catalog: {
        providers: {
          skillsCatalogProvider: {
            [id]: {
              sources: [
                {
                  connectorPluginId: 'npx-skill-connector',
                  sourceType: 'npx',
                  sourceId: 'npm',
                },
              ],
              defaultOwner: 'team-skills',
              defaultLifecycle: 'production',
              ...instance,
            },
          },
        },
      },
    }),
  );
  return resolveSkillsNativeOptions(config);
}

describe('resolveSkillsNativeOptions', () => {
  it('applies D18 adapter defaults and omits absent optional fields', () => {
    const result = options({});
    expect(result).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 9 },
      restLength: { minutes: 10 },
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
    const configs = readSkillsCatalogProviderConfigs(
      new ConfigReader({
        catalog: {
          providers: {
            skillsCatalogProvider: {
              a: {
                sources: [
                  {
                    connectorPluginId: 'npx',
                    sourceType: 'npx',
                    sourceId: 'a',
                  },
                ],
                defaultOwner: 'team',
                defaultLifecycle: 'production',
                ingestion: { restLength: { minutes: 1 } },
              },
              b: {
                sources: [
                  {
                    connectorPluginId: 'npx',
                    sourceType: 'npx',
                    sourceId: 'b',
                  },
                ],
                defaultOwner: 'team',
                defaultLifecycle: 'production',
              },
            },
          },
        },
      }),
    );
    const [a, b] = configs.map(c => resolveSkillsNativeOptions(c));
    expect(a.restLength).toEqual({ minutes: 1 });
    expect(b.restLength).toEqual({ minutes: 10 });
  });

  it('maps a duration-based legacy schedule frequency to restLength and warns', () => {
    const logger = mockServices.logger.mock();
    const [config] = readSkillsCatalogProviderConfigs(
      new ConfigReader({
        catalog: {
          providers: {
            skillsCatalogProvider: {
              x: {
                sources: [
                  {
                    connectorPluginId: 'npx',
                    sourceType: 'npx',
                    sourceId: 'x',
                  },
                ],
                defaultOwner: 'team',
                defaultLifecycle: 'production',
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
    expect(resolveSkillsNativeOptions(config, logger).restLength).toEqual({
      minutes: 7,
    });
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
