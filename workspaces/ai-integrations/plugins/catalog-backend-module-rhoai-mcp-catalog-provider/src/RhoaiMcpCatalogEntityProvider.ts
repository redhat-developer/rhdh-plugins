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
  AI_SOURCE_REF_ANNOTATION,
  buildVersionAnnotations,
  validateAIAssetMetadata,
  validateSourceLocation,
  type AIAssetIncrementalEntityProvider,
  type EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import type { RhoaiMcpCatalogProviderConfig } from './config';
import { createCaDispatcher, RhoaiMcpCatalogClient } from './client';
import { mapRhoaiMcpServerToEntity } from './mapper';
import type { AccessTokenProvider } from './types';

const PROVIDER_NAME = 'rhoai-mcp-catalog-provider';

/** Opaque native-ingestion pagination state. @public */
export interface RhoaiMcpCatalogCursor {
  version: 1;
  configuration: string;
  nextPageToken: string;
  visited: string[];
}

/** Runtime dependencies supplied to the entity provider. @public */
export interface RhoaiMcpCatalogEntityProviderOptions {
  tokenProvider: AccessTokenProvider;
  fetchApi?: typeof fetch;
}

/** Incrementally imports RHOAI MCP Catalog records as catalog entities. @public */
export class RhoaiMcpCatalogEntityProvider
  implements AIAssetIncrementalEntityProvider<RhoaiMcpCatalogCursor, undefined>
{
  private readonly client: RhoaiMcpCatalogClient;
  private readonly logger: LoggerService;
  private readonly configuration: string;
  private readonly sourceLocation: Entity;

  constructor(
    private readonly config: RhoaiMcpCatalogProviderConfig,
    logger: LoggerService,
    options: RhoaiMcpCatalogEntityProviderOptions,
  ) {
    this.logger = logger.child({ target: PROVIDER_NAME });
    this.client = new RhoaiMcpCatalogClient(
      config.baseUrl,
      options.tokenProvider,
      options.fetchApi,
      createCaDispatcher(config.caData),
    );
    this.configuration = createHash('sha256')
      .update(
        JSON.stringify([
          sanitizeUrl(config.baseUrl),
          config.pageSize ?? null,
          config.defaultOwner,
          config.defaultLifecycle,
        ]),
      )
      .digest('hex');
    const sourceName = `ai-source-${createHash('sha256')
      .update(
        JSON.stringify(['rhoai-mcp-catalog', sanitizeUrl(config.baseUrl)]),
      )
      .digest('hex')
      .slice(0, 40)}`;
    this.sourceLocation = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Location',
      metadata: {
        name: sourceName,
        namespace: 'default',
        annotations: {
          [AI_SOURCE_REF_ANNOTATION]: `location:default/${sourceName}`,
          [ANNOTATION_LOCATION]: `${PROVIDER_NAME}:${sourceName}`,
          [ANNOTATION_ORIGIN_LOCATION]: `${PROVIDER_NAME}:${sourceName}`,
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
    cursor?: RhoaiMcpCatalogCursor,
  ): Promise<EntityIteratorResult<RhoaiMcpCatalogCursor>> {
    if (cursor) this.validateCursor(cursor);
    const page = await this.client.listMcpServers({
      pageSize: this.config.pageSize,
      nextPageToken: cursor?.nextPageToken,
    });
    const entities = this.mapItems(page.items);
    entities.push({
      entity: structuredClone(this.sourceLocation),
      locationKey: PROVIDER_NAME,
    });
    const nextPageToken = page.nextPageToken.trim();
    if (!nextPageToken) return { done: true, entities };
    const visited = cursor?.visited ?? [];
    if (visited.includes(nextPageToken)) {
      throw new Error('RHOAI MCP Catalog returned a repeated page token');
    }
    return {
      done: false,
      entities,
      cursor: {
        version: 1,
        configuration: this.configuration,
        nextPageToken,
        visited: [...visited, nextPageToken],
      },
    };
  }

  private mapItems(items: unknown[]): DeferredEntity[] {
    const entities: DeferredEntity[] = [];
    for (const [index, item] of items.entries()) {
      try {
        const entity = mapRhoaiMcpServerToEntity(item, {
          owner: this.config.defaultOwner,
          lifecycle: this.config.defaultLifecycle,
          placeholderRemoteUrl: this.config.baseUrl,
        });
        entity.metadata.annotations = {
          ...entity.metadata.annotations,
          [ANNOTATION_LOCATION]: `url:${sanitizeUrl(this.config.baseUrl)}`,
          [ANNOTATION_ORIGIN_LOCATION]: `url:${sanitizeUrl(
            this.config.baseUrl,
          )}`,
          [AI_ASSET_CATEGORY_ANNOTATION]: 'mcp-server',
          [AI_ASSET_SOURCE_ANNOTATION]: stringifyEntityRef(this.sourceLocation),
          ...buildVersionAnnotations(
            (entity.metadata.annotations ?? {})[
              'modelcontextprotocol.io/version'
            ],
          ),
        };
        validateAIAssetMetadata(entity, {
          warn: message => this.logger.warn(message),
        });
        entities.push({ entity, locationKey: PROVIDER_NAME });
      } catch {
        this.logger.warn(
          `Skipping unmappable RHOAI MCP Catalog record at page index ${index}`,
        );
      }
    }
    return entities;
  }

  private validateCursor(cursor: RhoaiMcpCatalogCursor): void {
    if (
      cursor.version !== 1 ||
      cursor.configuration !== this.configuration ||
      typeof cursor.nextPageToken !== 'string' ||
      !cursor.nextPageToken ||
      !Array.isArray(cursor.visited) ||
      cursor.visited.some(value => typeof value !== 'string') ||
      !cursor.visited.includes(cursor.nextPageToken)
    ) {
      throw new Error('Invalid RHOAI MCP Catalog ingestion cursor');
    }
  }
}

function sanitizeUrl(value: string): string {
  const url = new URL(value);
  url.username = '';
  url.password = '';
  return url.toString().replace(/\/+$/, '');
}
