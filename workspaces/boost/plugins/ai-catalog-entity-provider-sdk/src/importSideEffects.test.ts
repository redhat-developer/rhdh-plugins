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

const loaded: string[] = [];

jest.mock(
  '@backstage/plugin-catalog-backend-module-incremental-ingestion',
  () => {
    loaded.push('incremental-ingestion');
    return {};
  },
  { virtual: true },
);
jest.mock(
  '@backstage/plugin-catalog-node',
  () => {
    loaded.push('catalog-node');
    return {};
  },
  { virtual: true },
);
jest.mock(
  '@backstage/backend-plugin-api',
  () => {
    loaded.push('backend-plugin-api');
    return {};
  },
  { virtual: true },
);
jest.mock(
  '@backstage/backend-defaults',
  () => {
    loaded.push('backend-defaults');
    return {};
  },
  { virtual: true },
);
jest.mock(
  'knex',
  () => {
    loaded.push('knex');
    return {};
  },
  { virtual: true },
);

describe('SDK import side effects', () => {
  it('loads no native module, backend or database code and starts no timers', () => {
    jest.useFakeTimers();
    try {
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const sdk = require('./index');
        expect(
          new sdk.AIAssetSourceRelationsProcessor().getProcessorName(),
        ).toBe('AIAssetSourceRelationsProcessor');
        expect(sdk.AI_ASSET_VERSION_SCHEME_ANNOTATION).toBe(
          'rhdh.io/ai-asset-version-scheme',
        );
      });
      expect(loaded).toEqual([]);
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});
