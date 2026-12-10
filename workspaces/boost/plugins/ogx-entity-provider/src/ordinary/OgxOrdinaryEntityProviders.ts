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

import type {
  LoggerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';
import type {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';

import type { OgxEntityProviderConfig } from '../types';
import {
  buildAgentPage,
  buildModelPage,
  OGX_AGENT_PROVIDER_NAME,
  OGX_MODEL_PROVIDER_NAME,
} from '../providers/ogxEntities';
import { OgxModelSource } from '../providers/OgxModelSource';

interface OrdinaryProviderOptions {
  config: OgxEntityProviderConfig;
  logger: LoggerService;
  taskRunner: SchedulerServiceTaskRunner;
}

function scheduleRefresh(
  providerName: string,
  taskRunner: SchedulerServiceTaskRunner,
  logger: LoggerService,
  run: () => Promise<void>,
): Promise<void> {
  return taskRunner.run({
    id: `${providerName}:refresh`,
    fn: async () => {
      try {
        await run();
      } catch (error) {
        logger.error(
          `Error during ${providerName} refresh`,
          error instanceof Error ? error : undefined,
        );
      }
    },
  });
}

/**
 * Ordinary (non-native) OGX model provider of the qualified rollback
 * artifact.
 *
 * It keeps the provider name `ogx-model-entity-provider`, the entity name and
 * `locationKey`, and emits the same adopted page as the native provider: the
 * passive source Location plus the aggregate model-server entity with the
 * adopted category/version/source annotations. A successful read (including
 * a valid empty list) submits that page as a full mutation.
 *
 * A failed or malformed collection read submits **no** mutation — neither a
 * cached nor an empty replacement — so previously stored entities remain.
 * This holds after a restart without any in-memory cache. It keeps no
 * last-good store and performs no retry; the next scheduled run is the
 * recovery action.
 *
 * @internal
 */
export class OgxModelOrdinaryEntityProvider implements EntityProvider {
  private readonly config: OgxEntityProviderConfig;
  private readonly logger: LoggerService;
  private readonly taskRunner: SchedulerServiceTaskRunner;
  private readonly source: OgxModelSource;
  private connection?: EntityProviderConnection;

  constructor(options: OrdinaryProviderOptions) {
    this.config = options.config;
    this.logger = options.logger.child({ target: OGX_MODEL_PROVIDER_NAME });
    this.taskRunner = options.taskRunner;
    this.source = new OgxModelSource({
      config: this.config,
      logger: this.logger,
    });
  }

  getProviderName(): string {
    return OGX_MODEL_PROVIDER_NAME;
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;
    await scheduleRefresh(
      OGX_MODEL_PROVIDER_NAME,
      this.taskRunner,
      this.logger,
      () => this.run(),
    );
  }

  /** Read the model list and submit the full page, or nothing on failure. */
  async run(): Promise<void> {
    if (!this.connection) {
      throw new Error('OgxModelOrdinaryEntityProvider not initialized');
    }

    let page;
    try {
      const models = await this.source.readModels();
      page = buildModelPage(this.config, models, this.logger);
    } catch (error) {
      this.logger.error(
        `Failed to read the OGX model list; submitting no catalog mutation: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return;
    }

    await this.connection.applyMutation({ type: 'full', entities: page });
  }
}

/**
 * Ordinary (non-native) OGX agent provider of the qualified rollback
 * artifact. It submits the same adopted config-backed page as the native
 * provider (passive Location plus agents, colliding names omitted) as a full
 * mutation under `ogx-agent-entity-provider`.
 *
 * @internal
 */
export class OgxAgentOrdinaryEntityProvider implements EntityProvider {
  private readonly config: OgxEntityProviderConfig;
  private readonly logger: LoggerService;
  private readonly taskRunner: SchedulerServiceTaskRunner;
  private connection?: EntityProviderConnection;

  constructor(options: OrdinaryProviderOptions) {
    this.config = options.config;
    this.logger = options.logger.child({ target: OGX_AGENT_PROVIDER_NAME });
    this.taskRunner = options.taskRunner;
  }

  getProviderName(): string {
    return OGX_AGENT_PROVIDER_NAME;
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;
    await scheduleRefresh(
      OGX_AGENT_PROVIDER_NAME,
      this.taskRunner,
      this.logger,
      () => this.run(),
    );
  }

  /** Submit the full config-backed agent page. */
  async run(): Promise<void> {
    if (!this.connection) {
      throw new Error('OgxAgentOrdinaryEntityProvider not initialized');
    }
    await this.connection.applyMutation({
      type: 'full',
      entities: buildAgentPage(this.config.agents, this.logger),
    });
  }
}
