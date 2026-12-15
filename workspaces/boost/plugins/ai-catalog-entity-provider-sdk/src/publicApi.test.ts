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

// Compile fixtures: this file is type-checked by `yarn tsc:full`, so the
// type assertions and `@ts-expect-error` lines below are public API checks.
import type { Entity } from '@backstage/catalog-model';
import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import { AI_ASSET_SPEC_TYPES as COMMON_AI_ASSET_SPEC_TYPES } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';
import * as sdk from './index';
import type {
  AIAssetIncrementalEntityProvider,
  AIAssetMetadataValidationOptions,
  AIAssetVersionInput,
  AIAssetVersionScheme,
  EntityIteratorResult,
  SourceChangeStateStore,
  VersionSourceOptions,
} from './index';

const V2_0_1_RUNTIME_EXPORTS = [
  'AI_ASSET_CATEGORY_ANNOTATION',
  'AI_ASSET_VERSION_ANNOTATION',
  'AI_ASSET_SOURCE_ANNOTATION',
  'AI_ASSET_CATEGORIES',
  'normalizeAIAssetVersion',
  'validateAIAssetEntity',
  'AIAssetValidator',
  'DeltaSyncManager',
  'InMemoryCursorStore',
];

const NEW_RUNTIME_EXPORTS = [
  'AIAssetSourceRelationsProcessor',
  'RELATION_SOURCED_FROM',
  'RELATION_SOURCE_OF',
  'AI_ASSET_VERSION_ORIGINAL_ANNOTATION',
  'AI_ASSET_VERSION_SCHEME_ANNOTATION',
  'AI_SOURCE_REF_ANNOTATION',
  'AI_ASSET_SPEC_TYPES',
  'classifyVersionScheme',
  'buildVersionAnnotations',
  'compareVersions',
  'validateAIAssetMetadata',
  'validateSourceLocation',
];

describe('SDK public entry point', () => {
  it('exports exactly the retained and new runtime values', () => {
    expect(Object.keys(sdk).sort()).toEqual(
      [...V2_0_1_RUNTIME_EXPORTS, ...NEW_RUNTIME_EXPORTS].sort(),
    );
  });

  it('exports both version annotation constants', () => {
    expect(sdk.AI_ASSET_VERSION_ORIGINAL_ANNOTATION).toBe(
      'rhdh.io/ai-asset-version-original',
    );
    expect(sdk.AI_ASSET_VERSION_SCHEME_ANNOTATION).toBe(
      'rhdh.io/ai-asset-version-scheme',
    );
  });

  it('exports the passive source Location annotation constant for adopters', () => {
    expect(sdk.AI_SOURCE_REF_ANNOTATION).toBe('rhdh.io/ai-source-ref');
  });

  it('re-exports the ai-catalog-common taxonomy without duplicating it', () => {
    expect(sdk.AI_ASSET_SPEC_TYPES).toBe(COMMON_AI_ASSET_SPEC_TYPES);
    expect(sdk.AI_ASSET_CATEGORIES).toContain('agent');
  });

  it('keeps internal schemas and helpers private', () => {
    for (const name of [
      'AIAssetCategorySchema',
      'escapeDiagnosticValue',
      'describeEntity',
      'classifyVersionToken',
      'parseVersionSourceOptions',
      'KNOWN_VERSION_SCHEMES',
      'isPassiveSourceLocationCandidate',
    ]) {
      expect(name in sdk).toBe(false);
    }
    // @ts-expect-error internal schema is not a public export
    expect(sdk.AIAssetCategorySchema).toBeUndefined();
    // @ts-expect-error internal diagnostic helper is not a public export
    expect(sdk.escapeDiagnosticValue).toBeUndefined();
  });

  it('exports no completeScan, refresh, pacing or scan-signal API', () => {
    for (const name of [
      'completeScan',
      'refresh',
      'PacingPolicy',
      'ScanSignal',
    ]) {
      expect(name in sdk).toBe(false);
    }
  });
});

describe('public type compile fixtures', () => {
  it('accepts the seven schemes and supported source context', () => {
    const schemes: AIAssetVersionScheme[] = [
      'semver',
      'semver-like',
      'commit',
      'digest',
      'date',
      'opaque',
      'unknown',
    ];
    // @ts-expect-error unknown scheme values are not part of the union
    const invalidScheme: AIAssetVersionScheme = 'custom-v1';
    const context: VersionSourceOptions = { dateFormat: 'YYYY-DD-MM' };
    // @ts-expect-error unsupported date formats are rejected
    const badContext: VersionSourceOptions = { dateFormat: 'DD/MM/YYYY' };
    expect(schemes).toHaveLength(7);
    expect([invalidScheme, context, badContext]).toHaveLength(3);
  });

  it('compares operands with independent context and no shared argument', () => {
    const a: AIAssetVersionInput = {
      rawVersion: '2026-13-01',
      scheme: 'date',
      sourceOptions: { dateFormat: 'YYYY-DD-MM' },
    };
    const b: AIAssetVersionInput = {
      rawVersion: '2026-02-01',
      scheme: 'date',
      sourceOptions: { dateFormat: 'YYYY-MM-DD' },
    };
    const result: -1 | 0 | 1 | undefined = sdk.compareVersions(a, b);
    // @ts-expect-error comparison has no shared source-context parameter
    sdk.compareVersions(a, b, { dateFormat: 'YYYYMMDD' });
    expect(result).toBe(-1);
  });

  it('types the SDK 3 normalizer with absent input, source context and warning options', () => {
    // Existing SDK 2.x call shape still compiles.
    const v2Call: string = sdk.normalizeAIAssetVersion('1.2.3', {
      entityRef: 'airesource:default/a',
      warn: () => {},
    });
    const absent: string = sdk.normalizeAIAssetVersion(undefined, {
      warn: () => {},
    });
    const withContext: string = sdk.normalizeAIAssetVersion('2026-13-01', {
      sourceOptions: { dateFormat: 'YYYY-DD-MM' },
    });
    const noOptions: string = sdk.normalizeAIAssetVersion('v1.2.3');
    sdk.normalizeAIAssetVersion('20260708', {
      warn: () => {},
      // @ts-expect-error source context is nested under sourceOptions
      dateFormat: 'YYYYMMDD',
    });
    expect(() =>
      sdk.normalizeAIAssetVersion('20260708', {
        // @ts-expect-error unsupported date formats are rejected
        sourceOptions: { dateFormat: 'DD/MM/YYYY' },
      }),
    ).toThrow('Invalid VersionSourceOptions');
    expect([v2Call, absent, withContext, noOptions]).toEqual([
      '1.2.3',
      '0.0.0-unknown',
      '0.0.0-20260113',
      '1.2.3',
    ]);
  });

  it('requires the target validator warn callback and returns void', () => {
    const entity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'AiResource',
      metadata: {
        name: 'x',
        annotations: {
          'rhdh.io/ai-asset-category': 'skill',
          'rhdh.io/ai-asset-source': 'location:default/src',
          ...sdk.buildVersionAnnotations('1.0.0'),
        },
      },
      spec: { type: 'skill' },
    };
    const options: AIAssetMetadataValidationOptions = { warn: () => {} };
    const result: void = sdk.validateAIAssetMetadata(entity, options);
    // @ts-expect-error the warn callback is required
    const missingWarn: AIAssetMetadataValidationOptions = {};
    expect(() =>
      // @ts-expect-error options are required
      sdk.validateAIAssetMetadata(entity),
    ).toThrow();
    expect([result, missingWarn]).toHaveLength(2);
  });

  it('types a native adapter without legacy entities() or refresh()', async () => {
    type Cursor = { page: number };
    type Context = { pageSize: number };
    class TestNativeProvider implements AIAssetIncrementalEntityProvider<
      Cursor,
      Context
    > {
      getProviderName(): string {
        return 'test-native-provider';
      }

      async around(burst: (context: Context) => Promise<void>): Promise<void> {
        await burst({ pageSize: 1 });
      }

      async next(
        _context: Context,
        cursor?: Cursor,
      ): Promise<EntityIteratorResult<Cursor>> {
        const page = cursor?.page ?? 0;
        const entities: DeferredEntity[] = [];
        return page === 0
          ? { done: false, entities, cursor: { page: 1 } }
          : { done: true, entities };
      }
    }
    const provider: AIAssetIncrementalEntityProvider<Cursor, Context> =
      new TestNativeProvider();
    expect('entities' in provider).toBe(false);
    expect('refresh' in provider).toBe(false);

    const pages: EntityIteratorResult<Cursor>[] = [];
    await provider.around(async context => {
      let result = await provider.next(context);
      pages.push(result);
      while (!result.done) {
        result = await provider.next(context, result.cursor);
        pages.push(result);
      }
    });
    expect(pages.map(p => p.done)).toEqual([false, true]);
    expect(pages[0]).toEqual({
      done: false,
      entities: [],
      cursor: { page: 1 },
    });

    // @ts-expect-error a non-final page must carry a cursor
    const missingCursor: EntityIteratorResult<Cursor> = {
      done: false,
      entities: [],
    };
    expect(missingCursor).toBeDefined();
  });

  it('types the source change-token store contract', () => {
    const store: SourceChangeStateStore = {
      get: async () => undefined,
      set: async () => {},
      delete: async () => {},
    };
    // @ts-expect-error keys require providerName and sourceRef
    store.get({ sourceRef: 'location:default/a' });
    expect(store).toBeDefined();
  });
});
