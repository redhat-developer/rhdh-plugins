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

import { createHash } from 'node:crypto';
import type { LoggerService } from '@backstage/backend-plugin-api';
import {
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import {
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_VERSION_ORIGINAL_ANNOTATION,
  AI_SOURCE_REF_ANNOTATION,
  buildVersionAnnotations,
  validateAIAssetMetadata,
  validateSourceLocation,
  type AIAssetIncrementalEntityProvider,
  type EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import {
  mapServerToEntity,
  projectAnnotations,
  type McpServerMappingDefaults,
} from '@red-hat-developer-hub/backstage-plugin-catalog-mcp-registry-server-mapping';
import {
  resolveMcpRegistryProviderConfig,
  type McpRegistryProviderConfig,
  type ResolvedMcpRegistryProviderConfig,
} from './config';
import {
  buildPageRequestUrl,
  fetchRegistryPage,
  parseServersEndpointUrl,
  type McpRegistryServerEntry,
} from './client';
import { hasNativeRemote } from './providerUtils';
import { stripTrailingSlashes } from './util';

const PROVIDER_NAME = 'mcp-registry-provider';
const SYNC_STATUS_ANNOTATION = 'redhat.com/rhdh-mcp-registry-sync-status';

/** Opaque, JSON-serializable pagination state owned by native ingestion. @public */
export interface McpRegistryCursor {
  version: 1;
  configuration: string;
  nextCursor: string;
  visited: string[];
}

/** Optional dependencies for the registry provider. @public */
export interface McpRegistryEntityProviderOptions {
  /** @internal Test seam; production uses the platform fetch. */
  fetchApi?: typeof fetch;
}

/**
 * Reads one registry page per native invocation. Backstage owns mutations,
 * persisted pagination, scheduling and completed-scan sweep. No classic
 * provider, all-page buffer or last-good replacement runs alongside it.
 * @public
 */
export class McpRegistryEntityProvider
  implements AIAssetIncrementalEntityProvider<McpRegistryCursor, undefined>
{
  private readonly config: ResolvedMcpRegistryProviderConfig;
  private readonly logger: LoggerService;
  private readonly fetchApi: typeof fetch;
  private readonly configuration: string;
  private readonly sourceLocation: Entity;

  constructor(
    config: McpRegistryProviderConfig,
    logger: LoggerService,
    options?: McpRegistryEntityProviderOptions,
  ) {
    this.config = resolveMcpRegistryProviderConfig(config);
    for (const key of ['pageLimit', 'maxEntries'] as const) {
      if (config[key] !== undefined) {
        logger.warn(
          `MCP Registry ${key} is retired and ignored by native ingestion; use ingestion burst/rest settings instead. Scans reach natural source exhaustion.`,
        );
      }
    }
    this.logger = logger.child({ target: PROVIDER_NAME });
    this.fetchApi = options?.fetchApi ?? fetch;
    const endpoint = new URL(this.config.baseUrl);
    // Credentials may rotate without changing source scope. The opaque hash
    // contains no serialized credentials; native pacing is deliberately absent.
    endpoint.username = '';
    endpoint.password = '';
    this.configuration = createHash('sha256')
      .update(
        JSON.stringify([
          endpoint.toString(),
          this.config.apiVersion,
          this.config.pageSize ?? null,
          this.config.remotesOnly,
          this.config.latestVersion,
          this.config.baseName ?? null,
          this.config.defaultOwner ?? null,
          this.config.defaultLifecycle ?? null,
          this.config.hostAllowList
            ? [...new Set(this.config.hostAllowList)].sort((left, right) =>
                left < right ? -1 : Number(left > right),
              )
            : null,
        ]),
      )
      .digest('hex');
    const name = `ai-source-${createHash('sha256')
      .update(JSON.stringify(['mcp-registry', 'mcpRegistry']))
      .digest('hex')
      .slice(0, 40)}`;
    this.sourceLocation = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Location',
      metadata: {
        name,
        namespace: 'default',
        annotations: {
          [AI_SOURCE_REF_ANNOTATION]: `location:default/${name}`,
          [ANNOTATION_LOCATION]: `${PROVIDER_NAME}:${name}`,
          [ANNOTATION_ORIGIN_LOCATION]: `${PROVIDER_NAME}:${name}`,
        },
      },
      spec: {},
    };
    validateSourceLocation(this.sourceLocation);
  }

  getProviderName(): string {
    return PROVIDER_NAME;
  }

  async around(burst: (context: undefined) => Promise<void>): Promise<void> {
    await burst(undefined);
  }

  async next(
    _context: undefined,
    cursor?: McpRegistryCursor,
  ): Promise<EntityIteratorResult<McpRegistryCursor>> {
    if (cursor !== undefined) this.validateCursor(cursor);
    const url = buildPageRequestUrl(
      parseServersEndpointUrl(this.config.baseUrl, this.config.apiVersion),
      cursor?.nextCursor,
      this.config.pageSize,
      this.config.latestVersion,
    );
    const body = await fetchRegistryPage(
      this.fetchApi,
      url,
      this.config.hostAllowList,
    );
    const nextCursor = body.metadata.nextCursor;
    const visited = cursor?.visited ?? [];
    if (nextCursor && visited.includes(nextCursor)) {
      throw new Error(
        'MCP Registry returned a repeated cursor; ingestion is incomplete. Start a fresh scan after checking the registry.',
      );
    }
    const entities = this.mapEntries(body.servers);
    entities.push({
      entity: structuredClone(this.sourceLocation),
      locationKey: PROVIDER_NAME,
    });
    this.logger.info(
      `Read MCP registry page: ${entities.length - 1} assets; ${
        nextCursor ? 'continuation remains' : 'natural source exhaustion'
      }`,
    );
    if (!nextCursor) return { done: true, entities };
    return {
      done: false,
      entities,
      cursor: {
        version: 1,
        configuration: this.configuration,
        nextCursor,
        visited: [...visited, nextCursor],
      },
    };
  }

  private validateCursor(cursor: McpRegistryCursor): void {
    if (
      !cursor ||
      cursor.version !== 1 ||
      typeof cursor.configuration !== 'string' ||
      typeof cursor.nextCursor !== 'string' ||
      !cursor.nextCursor ||
      !Array.isArray(cursor.visited) ||
      cursor.visited.some(value => typeof value !== 'string') ||
      !cursor.visited.includes(cursor.nextCursor)
    ) {
      throw new Error(
        'Invalid MCP native cursor; ingestion is incomplete. Start a fresh scan using the supported incremental provider start endpoint.',
      );
    }
    if (cursor.configuration !== this.configuration) {
      throw new Error(
        'MCP source/traversal configuration changed; start a fresh scan using the supported incremental provider start endpoint before resuming.',
      );
    }
  }

  private mapEntries(entries: McpRegistryServerEntry[]): DeferredEntity[] {
    const entities: DeferredEntity[] = [];
    let skippedNonRemote = 0;
    for (const [index, entry] of entries.entries()) {
      try {
        if (this.config.remotesOnly && !hasNativeRemote(entry.server)) {
          skippedNonRemote++;
          continue;
        }
        const serverDoc = entry.server;
        const result = mapServerToEntity(serverDoc, this.mappingDefaults());
        const entity = result.entity;
        entity.metadata.annotations = {
          ...entity.metadata.annotations,
          ...projectAnnotations(
            serverDoc,
            result.consumedPaths,
            result.reservedAnnotationKeys,
          ),
        };
        // Conditional builder output must also remove a stale projected original.
        delete entity.metadata.annotations[
          AI_ASSET_VERSION_ORIGINAL_ANNOTATION
        ];
        Object.assign(entity.metadata.annotations, {
          [ANNOTATION_LOCATION]: `url:${stripTrailingSlashes(
            this.config.baseUrl,
          )}`,
          [ANNOTATION_ORIGIN_LOCATION]: `url:${stripTrailingSlashes(
            this.config.baseUrl,
          )}`,
          [SYNC_STATUS_ANNOTATION]: 'ok',
          [AI_ASSET_CATEGORY_ANNOTATION]: 'mcp-server',
          [AI_ASSET_SOURCE_ANNOTATION]: stringifyEntityRef(this.sourceLocation),
          ...buildVersionAnnotations(serverDoc.version),
        });
        validateAIAssetMetadata(entity, {
          warn: message => this.logger.warn(message),
        });
        entities.push({ entity, locationKey: PROVIDER_NAME });
      } catch {
        // Untrusted documents and mapper errors can contain arbitrary payloads.
        this.logger.warn(
          `Skipping unmappable MCP Registry server entry at page index ${index}`,
        );
      }
    }
    if (skippedNonRemote)
      this.logger.info(
        `MCP Registry remotesOnly skipped ${skippedNonRemote} non-remote server entries`,
      );
    return entities;
  }

  private mappingDefaults(): McpServerMappingDefaults {
    return {
      placeholderRemoteUrl: this.config.baseUrl,
      ...(this.config.defaultOwner ? { owner: this.config.defaultOwner } : {}),
      ...(this.config.defaultLifecycle
        ? { lifecycle: this.config.defaultLifecycle }
        : {}),
      ...(this.config.baseName ? { prefix: this.config.baseName } : {}),
    };
  }
}
