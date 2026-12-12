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
import type {
  AuthService,
  DiscoveryService,
  LoggerService,
} from '@backstage/backend-plugin-api';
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
  type VersionSourceOptions,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import {
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import type { Config } from '@backstage/config';

import {
  fetchModelCatalogFromKey,
  fetchModelCatalogKeys,
} from '../clients/BridgeResourceConnector';
import { GenerateCatalogEntities } from '../clients/ModelCatalogGenerator';
import { readModelCatalogApiEntityConfigs } from './config';
import type { ModelCatalogConfig } from './types';

/**
 * Burst context of a model-catalog provider: the complete single page built
 * by `around()` from one successful bridge enumeration.
 *
 * @public
 */
export interface ModelCatalogBurstContext {
  page: DeferredEntity[];
}

function errorStatus(error: unknown): number | undefined {
  const status = (error as { status?: unknown })?.status;
  return typeof status === 'number' ? status : undefined;
}

/**
 * Native incremental entity provider for one model-catalog bridge
 * (`catalog.providers.modelCatalog.<id>`), allowing models and model servers
 * to be imported into RHDH.
 *
 * Registered through the Backstage incremental-ingestion extension point,
 * which owns scheduling, burst pacing, backoff, marks, page mutations and the
 * completed-scan sweep. `around()` reads the bridge `/list` inventory and
 * every listed model catalog, then `next()` returns the complete page with
 * `done: true`.
 *
 * A failed or incomplete read (404/503 not-ready or incomplete inventory,
 * other HTTP/transport/parse failures, a `/list` body that is not
 * `{ uris: string[] }`, or a failed detail read) throws from `around()`, so
 * no completed page and therefore no removal is produced. Backstage records
 * the failure and schedules the next attempt; the provider performs no retry
 * of its own. A detail record that is fetched but cannot be mapped is logged
 * and skipped without failing the scan.
 *
 * @public
 */
export class ModelCatalogResourceEntityProvider
  implements AIAssetIncrementalEntityProvider<never, ModelCatalogBurstContext>
{
  private readonly name: string;
  private readonly logger: LoggerService;
  private readonly discovery: DiscoveryService;
  private readonly auth: AuthService;
  private readonly config: ModelCatalogConfig;

  /**
   * Creates one provider per `catalog.providers.modelCatalog.<id>` instance.
   * @public
   */
  static fromConfig(deps: {
    config: Config;
    logger: LoggerService;
    discovery: DiscoveryService;
    auth: AuthService;
  }): ModelCatalogResourceEntityProvider[] {
    const { config, logger, discovery, auth } = deps;
    return readModelCatalogApiEntityConfigs(config).map(
      providerConfig =>
        new ModelCatalogResourceEntityProvider(
          providerConfig,
          logger,
          discovery,
          auth,
        ),
    );
  }

  private constructor(
    config: ModelCatalogConfig,
    logger: LoggerService,
    discovery: DiscoveryService,
    auth: AuthService,
  ) {
    this.config = config;
    this.name = config.id;
    this.discovery = discovery;
    this.auth = auth;
    this.logger = logger.child({
      target: this.getProviderName(),
    });
  }

  /** The provider configuration this instance was created from. */
  getConfig(): ModelCatalogConfig {
    return this.config;
  }

  /** Model Catalog entity provider must have a unique name */
  getProviderName(): string {
    return `ModelCatalogResourceEntityProvider:${this.name}`;
  }

  async around(
    burst: (context: ModelCatalogBurstContext) => Promise<void>,
  ): Promise<void> {
    const page = await this.readPage();
    await burst({ page });
  }

  async next(
    context: ModelCatalogBurstContext,
  ): Promise<EntityIteratorResult<never>> {
    return { done: true, entities: context.page };
  }

  /** Reads one complete inventory; throws when it is not trustworthy. */
  private async readPage(): Promise<DeferredEntity[]> {
    this.logger.info(
      `Discovering AiModelServerAPI entities from Model Server ${this.name}`,
    );

    // The discovery docs say to resolve the URL each time, as it can change.
    let url: string;
    let backendToken: { token: string };
    try {
      url = await this.discovery.getBaseUrl(this.name);
      backendToken = await this.auth.getPluginRequestToken({
        onBehalfOf: await this.auth.getOwnServiceCredentials(),
        targetPluginId: this.name,
      });
    } catch (error) {
      this.logError('Failed to prepare model catalog connection', error);
      throw new Error(`Model catalog connection setup for ${this.name} failed`);
    }

    let catalogKeys: unknown;
    try {
      catalogKeys = await fetchModelCatalogKeys(url, backendToken);
    } catch (error) {
      const status = errorStatus(error);
      if (status === 404 || status === 503) {
        // 404: the connector has not registered its routes yet.
        // 503: the connector has no trustworthy complete inventory yet.
        this.logger.info(
          `Connector plugin '${this.name}' is not ready or its inventory is incomplete (HTTP ${status}); ` +
            `the scan is reported incomplete and Backstage will retry on its schedule`,
        );
      } else {
        this.logError(`Failed to list model catalogs from ${this.name}`, error);
      }
      throw new Error(
        `Model catalog enumeration from ${this.name} failed${
          status ? ` (HTTP ${status})` : ''
        }`,
      );
    }

    if (
      !Array.isArray(catalogKeys) ||
      catalogKeys.some(key => typeof key !== 'string')
    ) {
      throw new Error(
        `Model catalog bridge ${this.name} returned an invalid /list response; expected { uris: string[] }`,
      );
    }
    this.logger.debug(`Found ${catalogKeys.length} model catalogs`);

    const source = this.buildSourceLocation();
    const sourceRef = stringifyEntityRef(source);
    // The bridge has no declared version or date format. Pass exactly the same
    // source context to the SDK builder and validator.
    const sourceOptions: VersionSourceOptions = {};
    const entityList: Entity[] = [];
    for (const key of catalogKeys as string[]) {
      let catalog;
      try {
        catalog = await fetchModelCatalogFromKey(url, key, backendToken);
      } catch (error) {
        this.logError('Failed to read a model catalog detail', error);
        throw new Error(
          `Model catalog detail read from ${this.name} failed; scan is incomplete`,
        );
      }
      try {
        entityList.push(...GenerateCatalogEntities(catalog, url, this.logger));
      } catch (error) {
        this.logError('Skipping unmappable model catalog', error);
      }
    }

    for (const entity of entityList) {
      // A missing bridge version must not inherit a copied source fallback or
      // an original-version annotation from an unrelated source contract.
      delete entity.metadata.annotations?.[
        AI_ASSET_VERSION_ORIGINAL_ANNOTATION
      ];
      entity.metadata.annotations = {
        ...entity.metadata.annotations,
        [ANNOTATION_LOCATION]: this.getProviderName(),
        [ANNOTATION_ORIGIN_LOCATION]: this.getProviderName(),
        [AI_ASSET_CATEGORY_ANNOTATION]: 'model-server',
        [AI_ASSET_SOURCE_ANNOTATION]: sourceRef,
        ...buildVersionAnnotations(undefined, sourceOptions),
      };
      validateAIAssetMetadata(entity, {
        sourceOptions,
        warn: message => this.logger.warn(message),
      });
    }
    this.logger.debug(`Found ${entityList.length} entities`);

    return [...entityList, source].map(entity => ({
      entity,
      locationKey: this.getProviderName(),
    }));
  }

  private buildSourceLocation(): Entity {
    const hash = createHash('sha256')
      .update(JSON.stringify(['model-catalog', this.config.id]), 'utf8')
      .digest('hex')
      .slice(0, 40);
    const source: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Location',
      metadata: {
        name: `ai-source-${hash}`,
        namespace: 'default',
      },
      spec: {},
    };
    source.metadata.annotations = {
      [ANNOTATION_LOCATION]: `${this.getProviderName()}:${
        source.metadata.name
      }`,
      [ANNOTATION_ORIGIN_LOCATION]: `${this.getProviderName()}:${
        source.metadata.name
      }`,
      [AI_SOURCE_REF_ANNOTATION]: stringifyEntityRef(source),
    };
    validateSourceLocation(source);
    return source;
  }

  private logError(message: string, error: unknown): void {
    // Remote error messages and source keys can include URLs, credentials or
    // payload excerpts. Keep only a local error category and HTTP status.
    this.logger.error(message, {
      name: error instanceof TypeError ? 'TypeError' : 'Error',
      status: errorStatus(error),
    });
  }
}
