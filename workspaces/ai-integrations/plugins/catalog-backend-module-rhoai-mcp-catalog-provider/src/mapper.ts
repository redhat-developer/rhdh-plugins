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

import type { Entity } from '@backstage/catalog-model';
import {
  deriveMetadataName,
  isAllowedUrl,
} from '@red-hat-developer-hub/backstage-plugin-catalog-mcp-registry-server-mapping';
import type { RhoaiMcpServer } from './types';

export const RHOAI_SOURCE_ID_ANNOTATION = 'rhoai.redhat.com/mcp-source-id';
export const RHOAI_PROVIDER_ANNOTATION = 'rhoai.redhat.com/mcp-provider';
export const RHOAI_DEPLOYMENT_MODE_ANNOTATION =
  'rhoai.redhat.com/mcp-deployment-mode';
export const RHOAI_ARTIFACTS_ANNOTATION = 'rhoai.redhat.com/mcp-artifacts';

/** Defaults applied while mapping RHOAI MCP Catalog records. @public */
export interface RhoaiMcpMappingDefaults {
  owner: string;
  lifecycle: string;
  placeholderRemoteUrl: string;
}

/** Maps a validated RHOAI record directly to the AI Catalog MCP entity shape. @public */
export function mapRhoaiMcpServerToEntity(
  input: unknown,
  defaults: RhoaiMcpMappingDefaults,
): Entity {
  const server = validateRhoaiMcpServer(input);
  const annotations: Record<string, string> = {
    'modelcontextprotocol.io/name': server.name,
    'modelcontextprotocol.io/version': server.version,
    [RHOAI_SOURCE_ID_ANNOTATION]: server.source_id,
  };
  if (server.provider) annotations[RHOAI_PROVIDER_ANNOTATION] = server.provider;
  if (server.deploymentMode) {
    annotations[RHOAI_DEPLOYMENT_MODE_ANNOTATION] = server.deploymentMode;
  }
  if (server.artifacts?.length) {
    annotations[RHOAI_ARTIFACTS_ANNOTATION] = JSON.stringify(
      server.artifacts.map(artifact => artifact.uri),
    );
  }

  const links = [
    link(server.documentationUrl, 'Documentation'),
    link(server.repositoryUrl, 'Repository'),
    link(server.sourceCodeUrl, 'Source'),
  ].filter((item): item is { url: string; title: string } => Boolean(item));

  const remotes = [
    remote(server.endpoints?.http, 'streamable-http'),
    remote(server.endpoints?.sse, 'sse'),
  ].filter((item): item is { url: string; type: string } => Boolean(item));
  if (remotes.length === 0 && isAllowedUrl(defaults.placeholderRemoteUrl)) {
    remotes.push({ type: 'undefined', url: defaults.placeholderRemoteUrl });
  }

  const entity: Entity = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'API',
    metadata: {
      name: deriveMetadataName(
        `${server.source_id}/${server.name}`,
        server.version,
        'rhoai.mcp',
      ),
      title: server.displayName ?? server.name,
      description: server.description,
      annotations,
      tags: server.tags,
      links: links.length ? links : undefined,
    },
    spec: {
      type: 'mcp-server',
      lifecycle: defaults.lifecycle,
      owner: defaults.owner,
      definition: JSON.stringify({
        source_id: server.source_id,
        name: server.name,
        version: server.version,
        toolCount: server.toolCount,
        license: server.license,
        transports: server.transports,
        artifacts: server.artifacts,
      }),
      remotes,
    },
  };
  return entity;
}

/** Validates the identity fields consumed by the provider. @public */
export function validateRhoaiMcpServer(input: unknown): RhoaiMcpServer {
  if (!input || typeof input !== 'object') throw new Error('invalid record');
  const value = input as Record<string, unknown>;
  const sourceId = requiredString(value.source_id);
  const name = requiredString(value.name);
  const version = requiredString(value.version);
  if (!Number.isInteger(value.toolCount) || (value.toolCount as number) < 0) {
    throw new Error('invalid toolCount');
  }
  return {
    ...(value as unknown as RhoaiMcpServer),
    source_id: sourceId,
    name,
    version,
    toolCount: value.toolCount as number,
  };
}

function requiredString(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('missing');
  return value.trim();
}

function link(
  url: string | undefined,
  title: string,
): { url: string; title: string } | undefined {
  return isAllowedUrl(url) ? { url: url!.trim(), title } : undefined;
}

function remote(
  url: string | undefined,
  type: string,
): { url: string; type: string } | undefined {
  return isAllowedUrl(url) ? { url: url!.trim(), type } : undefined;
}
