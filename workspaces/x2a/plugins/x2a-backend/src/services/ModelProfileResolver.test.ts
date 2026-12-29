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
import type {
  JsonObject,
  X2AConfig,
} from '@red-hat-developer-hub/backstage-plugin-x2a-node';
import { ModelProfileResolver } from './ModelProfileResolver';
import { DEFAULT_LLM_MODEL } from './constants';

function buildConfig(overrides: Partial<X2AConfig> = {}) {
  return mockServices.rootConfig({
    data: {
      x2a: {
        credentials: {
          llm: { LLM_MODEL: 'default-model' },
        },
        ...overrides,
      } as unknown as JsonObject,
    },
  });
}

describe('ModelProfileResolver', () => {
  it('includes the built-in default profile', () => {
    const resolver = new ModelProfileResolver(buildConfig());

    expect(resolver.list()).toEqual([
      {
        id: 'default',
        label: 'System default',
        description: 'Built-in X2A model configuration',
        displayModel: 'default-model',
      },
    ]);
    expect(resolver.resolve(undefined)).toMatchObject({
      id: 'default',
      displayModel: 'default-model',
      credentials: { LLM_MODEL: 'default-model' },
      env: {},
    });
  });

  it('resolves and snapshots a custom profile', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({
        modelProfiles: {
          'deep-analysis': {
            label: 'Deep analysis',
            credentials: { AWS_REGION: 'us-east-1' },
            env: { LLM_MODEL: 'env-model', MAX_TOKENS: 32000 },
          },
        },
      }),
    );

    const profile = resolver.resolve('deep-analysis');
    expect(profile.displayModel).toBe('env-model');
    expect(profile.credentials).toEqual({ AWS_REGION: 'us-east-1' });
    expect(profile.env).toEqual({
      LLM_MODEL: 'env-model',
      MAX_TOKENS: '32000',
    });
    const { modelConfigSnapshot, modelEnvironment } =
      resolver.resolveForJob('deep-analysis');
    expect(modelConfigSnapshot).toEqual({
      profileId: 'deep-analysis',
      label: 'Deep analysis',
      model: 'env-model',
      envKeys: ['LLM_MODEL', 'MAX_TOKENS'],
      credentialKeys: ['AWS_REGION'],
    });
    expect(modelEnvironment).toEqual({
      AWS_REGION: 'us-east-1',
      LLM_MODEL: 'env-model',
      MAX_TOKENS: '32000',
    });
    expect(JSON.stringify(modelConfigSnapshot)).not.toContain('us-east-1');
  });

  it('uses the built-in fallback model for both the snapshot and environment', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({ credentials: { llm: {} } }),
    );
    const { modelConfigSnapshot, modelEnvironment } =
      resolver.resolveForJob(undefined);

    expect(modelConfigSnapshot).toMatchObject({
      profileId: 'default',
      model: DEFAULT_LLM_MODEL,
    });
    expect(modelEnvironment).toEqual({ LLM_MODEL: DEFAULT_LLM_MODEL });
  });

  it.each(['credential-model', '  credential-model  '])(
    'uses credentials.LLM_MODEL when env is omitted: %j',
    model => {
      const resolver = new ModelProfileResolver(
        buildConfig({
          modelProfiles: {
            'test-fast': {
              credentials: {
                LLM_MODEL: model,
                OPENAI_API_KEY: 'test-key',
              },
            },
          },
        }),
      );

      expect(resolver.resolve('test-fast').env).toEqual({});
      expect(resolver.resolveForJob('test-fast')).toMatchObject({
        modelEnvironment: {
          LLM_MODEL: 'credential-model',
          OPENAI_API_KEY: 'test-key',
        },
        modelConfigSnapshot: { model: 'credential-model' },
      });
      expect(resolver.resolveForJob(undefined).modelEnvironment.LLM_MODEL).toBe(
        'default-model',
      );
    },
  );

  it('normalizes the model override without trimming credentials', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({
        modelProfiles: {
          custom: {
            credentials: {
              OPENAI_API_KEY: ' key-with-spaces ',
              LLM_MODEL: 'credential-model',
            },
            env: { LLM_MODEL: '  actual-model  ' },
          },
        },
      }),
    );

    expect(resolver.resolve('custom')).toMatchObject({
      displayModel: 'actual-model',
      credentials: { OPENAI_API_KEY: ' key-with-spaces ' },
      env: { LLM_MODEL: 'actual-model' },
    });
    const { modelConfigSnapshot, modelEnvironment } =
      resolver.resolveForJob('custom');
    expect(modelConfigSnapshot.model).toBe(modelEnvironment.LLM_MODEL);
    expect(modelConfigSnapshot.model).toBe('actual-model');
    expect(modelEnvironment.OPENAI_API_KEY).toBe(' key-with-spaces ');
  });

  it.each(['', '   ', '\t\n'])(
    'rejects a blank model override: %j',
    modelOverride => {
      expect(
        () =>
          new ModelProfileResolver(
            buildConfig({
              modelProfiles: {
                custom: {
                  credentials: {
                    LLM_MODEL: 'credential-model',
                    OPENAI_API_KEY: 'test-key',
                  },
                  env: { LLM_MODEL: modelOverride },
                },
              },
            }),
          ),
      ).toThrow('LLM_MODEL must be a non-empty string in env or credentials');
    },
  );

  it('normalizes scalar values and ignores null and undefined values', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({
        modelProfiles: {
          custom: {
            credentials: {
              LLM_MODEL: 'credential-model',
              OPENAI_API_KEY: 'test-key',
              UNUSED: null,
              UNSET: undefined,
            },
            env: {
              LLM_MODEL: null,
              MAX_TOKENS: 32000,
              TEMPERATURE: 0,
              STREAMING: false,
              UNUSED: null,
              UNSET: undefined,
            },
          },
        },
      }),
    );

    expect(resolver.resolve('custom')).toMatchObject({
      displayModel: 'credential-model',
      credentials: {
        LLM_MODEL: 'credential-model',
        OPENAI_API_KEY: 'test-key',
      },
      env: { MAX_TOKENS: '32000', TEMPERATURE: '0', STREAMING: 'false' },
    });
    expect(resolver.resolveForJob('custom').modelConfigSnapshot).toMatchObject({
      envKeys: ['MAX_TOKENS', 'TEMPERATURE', 'STREAMING'],
      credentialKeys: ['LLM_MODEL', 'OPENAI_API_KEY'],
    });
  });

  describe.each(['credentials.llm', 'credentials', 'env'] as const)(
    '%s validation',
    fieldName => {
      it.each([
        { value: Infinity, message: 'must be a finite number' },
        {
          value: Number.MAX_SAFE_INTEGER + 1,
          message: 'is an integer outside the safe range',
        },
      ])('rejects $value before stringification', ({ value, message }) => {
        const overrides: Partial<X2AConfig> =
          fieldName === 'credentials.llm'
            ? {
                credentials: {
                  llm: { INVALID: value } as unknown as Record<string, string>,
                },
              }
            : {
                modelProfiles: {
                  custom: {
                    credentials: { OPENAI_API_KEY: 'test-key' },
                    [fieldName]: { INVALID: value },
                  },
                },
              };
        const profileId =
          fieldName === 'credentials.llm' ? 'default' : 'custom';

        expect(() => new ModelProfileResolver(buildConfig(overrides))).toThrow(
          `Invalid model profile "${profileId}": ${fieldName} value "INVALID" ${message}`,
        );
      });
    },
  );

  it('rejects a manually defined default profile', () => {
    expect(
      () =>
        new ModelProfileResolver(
          buildConfig({
            modelProfiles: {
              default: {
                credentials: { OPENAI_API_KEY: 'test-key' },
              },
            },
          }),
        ),
    ).toThrow('"default" is reserved');
  });

  it('rejects a missing profile before preparing a job', () => {
    const resolver = new ModelProfileResolver(buildConfig());

    expect(() => resolver.resolveForJob('missing')).toThrow(
      'Model profile "missing" was not found',
    );
  });

  it('rejects a profile without LLM_MODEL instead of inheriting the default model', () => {
    expect(
      () =>
        new ModelProfileResolver(
          buildConfig({
            modelProfiles: {
              invalid: {
                credentials: { OPENAI_API_KEY: 'test-key' },
              },
            },
          }),
        ),
    ).toThrow('LLM_MODEL must be a non-empty string in env or credentials');
  });

  it.each(['', '   ', '\t\n'])(
    'rejects a blank credentials.LLM_MODEL: %j',
    model => {
      expect(
        () =>
          new ModelProfileResolver(
            buildConfig({
              modelProfiles: {
                custom: {
                  credentials: {
                    LLM_MODEL: model,
                    OPENAI_API_KEY: 'test-key',
                  },
                },
              },
            }),
          ),
      ).toThrow('LLM_MODEL must be a non-empty string in env or credentials');
    },
  );

  it('rejects a profile without usable credentials', () => {
    expect(
      () =>
        new ModelProfileResolver(
          buildConfig({
            modelProfiles: {
              invalid: {
                credentials: { OPENAI_API_KEY: undefined },
                env: { LLM_MODEL: 'env-model' },
              },
            },
          }),
        ),
    ).toThrow('credentials must contain at least one non-empty value');
  });

  it('rejects an invalid profile ID', () => {
    expect(
      () =>
        new ModelProfileResolver(
          buildConfig({
            modelProfiles: {
              InvalidID: {
                credentials: { OPENAI_API_KEY: 'test-key' },
              },
            },
          }),
        ),
    ).toThrow('Invalid model profile ID');
  });
});
