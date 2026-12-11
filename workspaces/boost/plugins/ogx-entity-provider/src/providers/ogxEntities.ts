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
  type VersionSourceOptions,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import type {
  OgxAgentConfig,
  OgxEntityProviderConfig,
  OgxModelEntry,
} from '../types';
import {
  mapLifecycleStage,
  mapOwner,
  sanitizeEntityName,
} from './entityHelpers';

/** Catalog provider name and locationKey of the OGX model provider. */
export const OGX_MODEL_PROVIDER_NAME = 'ogx-model-entity-provider';

/** Catalog provider name and locationKey of the OGX agent provider. */
export const OGX_AGENT_PROVIDER_NAME = 'ogx-agent-entity-provider';

/** Fixed name of the aggregate OGX model-server entity. */
export const OGX_MODEL_SERVER_ENTITY_NAME = 'ogx-model-server';

/** Passive source Location for the configured OGX `/v1/models` collection. */
export const OGX_MODEL_SOURCE_LOCATION_NAME = 'ai-source-ogx-models';

/** Passive source Location for `ai-catalog.entityProviders.ogx.agents`. */
export const OGX_AGENT_SOURCE_LOCATION_NAME = 'ai-source-ogx-agents';

/**
 * OGX declares no date format or other version source context. Date-shaped
 * versions are therefore classified as `opaque`; no calendar format is
 * guessed. The same options are passed to the builder and the validator.
 */
export const OGX_VERSION_SOURCE_OPTIONS: VersionSourceOptions = {};

const SOURCE_NAMESPACE = 'default';

function sourceLocationRef(name: string): string {
  return stringifyEntityRef({
    kind: 'Location',
    namespace: SOURCE_NAMESPACE,
    name,
  });
}

/** Canonical source reference shared by the model entity and its Location. */
export const OGX_MODEL_SOURCE_REF = sourceLocationRef(
  OGX_MODEL_SOURCE_LOCATION_NAME,
);

/** Canonical source reference shared by agent entities and their Location. */
export const OGX_AGENT_SOURCE_REF = sourceLocationRef(
  OGX_AGENT_SOURCE_LOCATION_NAME,
);

function managedBy(providerName: string, entityName: string) {
  return {
    [ANNOTATION_LOCATION]: `${providerName}:${entityName}`,
    [ANNOTATION_ORIGIN_LOCATION]: `${providerName}:${entityName}`,
  };
}

/**
 * Build a passive source `Location` (`spec: {}`, no targets) whose
 * `rhdh.io/ai-source-ref` is its own canonical reference. The description is
 * a fixed, safe text — never credentials, URLs with secrets or serialized
 * configuration.
 */
function buildSourceLocation(options: {
  providerName: string;
  name: string;
  title: string;
  description: string;
}): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Location',
    metadata: {
      name: options.name,
      namespace: SOURCE_NAMESPACE,
      title: options.title,
      description: options.description,
      annotations: {
        ...managedBy(options.providerName, options.name),
        [AI_SOURCE_REF_ANNOTATION]: sourceLocationRef(options.name),
      },
    },
    spec: {},
  };
}

/** Passive Location representing the configured OGX model collection. */
export function buildModelSourceLocation(): Entity {
  return buildSourceLocation({
    providerName: OGX_MODEL_PROVIDER_NAME,
    name: OGX_MODEL_SOURCE_LOCATION_NAME,
    title: 'OGX models source',
    description:
      'Passive AI source: the model list of the configured OGX endpoint (/v1/models).',
  });
}

/** Passive Location representing the configured OGX agents. */
export function buildAgentSourceLocation(): Entity {
  return buildSourceLocation({
    providerName: OGX_AGENT_PROVIDER_NAME,
    name: OGX_AGENT_SOURCE_LOCATION_NAME,
    title: 'OGX agents source',
    description:
      'Passive AI source: agents configured at ai-catalog.entityProviders.ogx.agents.',
  });
}

/**
 * Build the aggregate `AiModelServerAPI` entity for a valid model list. A
 * valid empty list yields the same entity with an empty
 * `spec.models.available`.
 */
export function buildModelServerEntity(
  config: OgxEntityProviderConfig,
  models: OgxModelEntry[],
): Entity {
  const entityName = sanitizeEntityName(OGX_MODEL_SERVER_ENTITY_NAME);
  const modelNames = models.map(m => m.id);
  const firstOwner = models.find(m => m.owned_by)?.owned_by;
  const owner = mapOwner(firstOwner) ?? 'unknown';

  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'AiModelServerAPI',
    metadata: {
      name: entityName,
      title: 'OGX Model Server',
      description: `OGX model server at ${config.baseUrl} serving ${modelNames.length} models`,
      links: [{ title: 'API', url: config.baseUrl }],
      annotations: {
        ...managedBy(OGX_MODEL_PROVIDER_NAME, entityName),
        [AI_ASSET_CATEGORY_ANNOTATION]: 'model-server',
        [AI_ASSET_SOURCE_ANNOTATION]: OGX_MODEL_SOURCE_REF,
        // Raw configured value or undefined; no synthetic fallback token.
        ...buildVersionAnnotations(
          config.serverVersion,
          OGX_VERSION_SOURCE_OPTIONS,
        ),
      },
    },
    spec: {
      type: 'ai-model-server',
      lifecycle: 'production',
      owner,
      serverType: 'openai-v1',
      serverUrl: config.baseUrl,
      models: {
        discoverable: true,
        available: modelNames,
      },
    },
  };
}

/** Sanitized entity name of a configured agent (`ogx-agent-<agent.id>`). */
export function agentEntityName(agentId: string): string {
  return sanitizeEntityName(`ogx-agent-${agentId}`);
}

/** Build one `AiResource` (`spec.type: agent`) from a configured agent. */
export function buildAgentEntity(agent: OgxAgentConfig): Entity {
  const entityName = agentEntityName(agent.id);

  const handoffs = (agent.handoffs ?? []).map(
    target => `airesource:default/${agentEntityName(target)}`,
  );

  const owner = mapOwner(agent.createdBy) ?? 'unknown';

  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'AiResource',
    metadata: {
      name: entityName,
      title: agent.name,
      description: agent.description ?? `OGX agent: ${agent.name}`,
      annotations: {
        ...managedBy(OGX_AGENT_PROVIDER_NAME, entityName),
        [AI_ASSET_CATEGORY_ANNOTATION]: 'agent',
        [AI_ASSET_SOURCE_ANNOTATION]: OGX_AGENT_SOURCE_REF,
        ...buildVersionAnnotations(agent.version, OGX_VERSION_SOURCE_OPTIONS),
      },
    },
    spec: {
      type: 'agent',
      lifecycle: mapLifecycleStage(agent.lifecycleStage),
      owner,
      ...(agent.model && { model: agent.model }),
      ...(agent.tools && agent.tools.length > 0 && { tools: agent.tools }),
      instructions:
        agent.instructions ?? agent.description ?? `OGX agent: ${agent.name}`,
      ...(handoffs.length > 0 && { handoffs }),
      ...(agent.handoffDescription && {
        handoffDescription: agent.handoffDescription,
      }),
      ...(agent.enableRAG !== undefined && { enableRAG: agent.enableRAG }),
    },
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Validate a page before submission and wrap each accepted entity with the
 * provider's `locationKey`. AI assets use `validateAIAssetMetadata` with the
 * builder's source options; passive Locations use `validateSourceLocation`.
 * A rejected record is logged (entity context only, no payload) and omitted,
 * and its valid peers are still submitted.
 */
export function toValidatedPage(
  entities: Entity[],
  options: { providerName: string; logger: LoggerService },
): DeferredEntity[] {
  const page: DeferredEntity[] = [];
  for (const entity of entities) {
    try {
      if (entity.kind === 'Location') {
        validateSourceLocation(entity);
      } else {
        validateAIAssetMetadata(entity, {
          sourceOptions: OGX_VERSION_SOURCE_OPTIONS,
          warn: message => options.logger.warn(message),
        });
      }
      page.push({ entity, locationKey: options.providerName });
    } catch (error) {
      options.logger.warn(
        `Omitting invalid entity from ${options.providerName}: ${errorMessage(error)}`,
      );
    }
  }
  return page;
}

/**
 * Build the complete model page: the passive source Location and the
 * aggregate model-server entity.
 *
 * If metadata validation rejects the aggregate, the completed page contains
 * only the valid Location. Normal native sweep may then remove the previous
 * aggregate; record rejection does not retain a last-good copy. Collection
 * read failures instead throw before this page is built and do not complete
 * the scan.
 */
export function buildModelPage(
  config: OgxEntityProviderConfig,
  models: OgxModelEntry[],
  logger: LoggerService,
): DeferredEntity[] {
  return toValidatedPage(
    [buildModelSourceLocation(), buildModelServerEntity(config, models)],
    { providerName: OGX_MODEL_PROVIDER_NAME, logger },
  );
}

/**
 * Build the complete agent page: the passive source Location plus one entity
 * per configured agent. Absent or empty configuration is a valid empty
 * enumeration (Location only).
 *
 * Distinct agent IDs that sanitize to the same entity name are all omitted
 * and logged; no record wins by input order and none is renamed. Repeated
 * identical IDs are treated the same way.
 */
export function buildAgentPage(
  agents: OgxAgentConfig[] | undefined,
  logger: LoggerService,
): DeferredEntity[] {
  const byName = new Map<string, OgxAgentConfig[]>();
  for (const agent of agents ?? []) {
    const name = agentEntityName(agent.id);
    byName.set(name, [...(byName.get(name) ?? []), agent]);
  }

  const entities: Entity[] = [buildAgentSourceLocation()];
  for (const [name, group] of byName) {
    if (group.length > 1) {
      const ids = group.map(agent => JSON.stringify(agent.id)).join(', ');
      logger.warn(
        `Omitting ${group.length} OGX agents whose IDs (${ids}) normalize to the same entity name '${name}'; give each agent an ID with a distinct sanitized name`,
      );
      continue;
    }
    entities.push(buildAgentEntity(group[0]));
  }

  return toValidatedPage(entities, {
    providerName: OGX_AGENT_PROVIDER_NAME,
    logger,
  });
}
