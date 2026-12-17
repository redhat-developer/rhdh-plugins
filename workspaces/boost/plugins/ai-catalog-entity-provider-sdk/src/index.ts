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

/**
 * SDK for AI asset entity providers.
 *
 * Exports annotation constants, validation utilities, interface
 * contracts, and adapter types for the AI catalog entity model.
 *
 * @packageDocumentation
 */

export {
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  AI_ASSET_VERSION_SCHEME_ANNOTATION,
  AI_SOURCE_REF_ANNOTATION,
  AI_ASSET_CATEGORIES,
  type AIAssetCategory,
} from './annotations';

export { AI_ASSET_SPEC_TYPES } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';

export { normalizeAIAssetVersion } from './normalizeAIAssetVersion';

export {
  classifyVersionScheme,
  buildVersionAnnotations,
  compareVersions,
} from './versionScheme';
export type {
  AIAssetVersionScheme,
  AIAssetVersionDateFormat,
  AIAssetVersionDigestAlgorithm,
  VersionSourceOptions,
  AIAssetVersionInput,
} from './versionScheme';

export { validateAIAssetEntity } from './validateAIAssetEntity';

export { validateAIAssetMetadata } from './validateAIAssetMetadata';
export type { AIAssetMetadataValidationOptions } from './validateAIAssetMetadata';

export { validateSourceLocation } from './validateSourceLocation';

export { AIAssetValidator } from './AIAssetValidator';
export { AIAssetSourceRelationsProcessor } from './AIAssetSourceRelationsProcessor';
export {
  RELATION_SOURCED_FROM,
  RELATION_SOURCE_OF,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';

export type {
  AIAssetEntityProvider,
  DeltaResult,
} from './AIAssetEntityProvider';

export type {
  AIAssetIncrementalEntityProvider,
  EntityIteratorResult,
} from './AIAssetIncrementalEntityProvider';

export { DeltaSyncManager, InMemoryCursorStore } from './DeltaSyncManager';
export type {
  CursorState,
  CursorStore,
  ApplyDeltaOptions,
  DeltaSyncManagerOptions,
} from './DeltaSyncManager';

export type {
  SourceChangeStateStore,
  SourceChangeStateKey,
  SourceChangeState,
} from './SourceChangeStateStore';
