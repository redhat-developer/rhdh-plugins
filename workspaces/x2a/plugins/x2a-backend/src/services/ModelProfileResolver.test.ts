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
            model: 'configured-model',
            credentials: { AWS_REGION: 'us-east-1' },
            env: { LLM_MODEL: 'env-model', LLM_MAX_TOKENS: 32000 },
          },
        },
      }),
    );

    const profile = resolver.resolve('deep-analysis');
    expect(profile.displayModel).toBe('env-model');
    expect(profile.credentials).toEqual({ AWS_REGION: 'us-east-1' });
    expect(profile.env).toEqual({
      LLM_MODEL: 'env-model',
      LLM_MAX_TOKENS: '32000',
    });
    const { modelConfigSnapshot, modelEnvironment } =
      resolver.resolveForJob('deep-analysis');
    expect(modelConfigSnapshot).toEqual({
      profileId: 'deep-analysis',
      label: 'Deep analysis',
      model: 'env-model',
      envKeys: ['LLM_MODEL', 'LLM_MAX_TOKENS'],
      credentialKeys: ['AWS_REGION'],
    });
    expect(modelEnvironment).toEqual({
      AWS_REGION: 'us-east-1',
      LLM_MODEL: 'env-model',
      LLM_MAX_TOKENS: '32000',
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

  it('defaults an omitted env map to an empty map', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({
        modelProfiles: {
          'test-fast': {
            model: 'test-fast-model',
            credentials: { X2A_TEST_PROFILE: 'true' },
          },
        },
      }),
    );

    expect(resolver.resolve('test-fast').env).toEqual({});
  });

  it('normalizes the model override without trimming credentials', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({
        modelProfiles: {
          custom: {
            model: 'configured-model',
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
                  model: 'configured-model',
                  credentials: { OPENAI_API_KEY: 'test-key' },
                  env: { LLM_MODEL: modelOverride },
                },
              },
            }),
          ),
      ).toThrow('env.LLM_MODEL must be a non-empty string');
    },
  );

  it('normalizes scalar values and ignores null and undefined values', () => {
    const resolver = new ModelProfileResolver(
      buildConfig({
        modelProfiles: {
          custom: {
            model: 'configured-model',
            credentials: {
              OPENAI_API_KEY: 'test-key',
              UNUSED: null,
              UNSET: undefined,
            },
            env: {
              LLM_MODEL: null,
              LLM_MAX_TOKENS: 32000,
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
      displayModel: 'configured-model',
      credentials: { OPENAI_API_KEY: 'test-key' },
      env: { LLM_MAX_TOKENS: '32000', TEMPERATURE: '0', STREAMING: 'false' },
    });
    expect(resolver.resolveForJob('custom').modelConfigSnapshot).toMatchObject({
      envKeys: ['LLM_MAX_TOKENS', 'TEMPERATURE', 'STREAMING'],
      credentialKeys: ['OPENAI_API_KEY'],
    });
  });

  it('rejects a manually defined default profile', () => {
    expect(
      () =>
        new ModelProfileResolver(
          buildConfig({
            modelProfiles: {
              default: {
                model: 'configured-model',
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

  it('rejects a profile without a model', () => {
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
    ).toThrow('model must be a non-empty string');
  });

  it('rejects a profile without usable credentials', () => {
    expect(
      () =>
        new ModelProfileResolver(
          buildConfig({
            modelProfiles: {
              invalid: {
                model: 'configured-model',
                credentials: { OPENAI_API_KEY: undefined },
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
                model: 'configured-model',
                credentials: { OPENAI_API_KEY: 'test-key' },
              },
            },
          }),
        ),
    ).toThrow('Invalid model profile ID');
  });
});
