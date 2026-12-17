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

import type { LoggerService } from '@backstage/backend-plugin-api';
import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import type {
  AIAssetIncrementalEntityProvider,
  EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import type { OgxEntityProviderConfig } from '../types';
import { buildAgentPage, OGX_AGENT_PROVIDER_NAME } from './ogxEntities';

/**
 * Burst context of the OGX agent provider: the complete config-backed page.
 *
 * @internal
 */
export interface OgxAgentBurstContext {
  page: DeferredEntity[];
}

/**
 * Native incremental OGX agent provider.
 *
 * The source is the startup configuration at
 * `ai-catalog.entityProviders.ogx.agents`; no agent REST API, change feed or
 * configuration reload is used. `around()` builds the complete page — the
 * passive source Location `location:default/ai-source-ogx-agents` plus one
 * `AiResource` (`spec.type: agent`) per configured agent — and `next()`
 * returns it with `done: true` and no cursor.
 *
 * Absent or empty agent configuration is a valid empty enumeration: only the
 * Location is submitted and prior agents are removed by the module's normal
 * completed-scan sweep. Agents whose IDs sanitize to the same entity name
 * are logged and all omitted (see `buildAgentPage`).
 *
 * @internal
 */
export class OgxAgentEntityProvider implements AIAssetIncrementalEntityProvider<
  never,
  OgxAgentBurstContext
> {
  private readonly config: OgxEntityProviderConfig;
  private readonly logger: LoggerService;

  constructor(options: {
    config: OgxEntityProviderConfig;
    logger: LoggerService;
  }) {
    this.config = options.config;
    // Backstage renders `plugin` as the console prefix; this is a log label,
    // not a change to the Catalog module or entity-provider identity.
    this.logger = options.logger.child({
      plugin: 'ogx-agent-connector',
      target: OGX_AGENT_PROVIDER_NAME,
    });
  }

  getProviderName(): string {
    return OGX_AGENT_PROVIDER_NAME;
  }

  async around(
    burst: (context: OgxAgentBurstContext) => Promise<void>,
  ): Promise<void> {
    const agents = this.config.agents ?? [];
    this.logger.info(
      `Building ${agents.length} configured OGX agents for native ingestion`,
    );
    const page = buildAgentPage(agents, this.logger);
    this.logger.info(
      `Built OGX agent page with ${page.length - 1} agents (${page.length} entities)`,
    );
    await burst({ page });
  }

  async next(
    context: OgxAgentBurstContext,
  ): Promise<EntityIteratorResult<never>> {
    return { done: true, entities: context.page };
  }
}
