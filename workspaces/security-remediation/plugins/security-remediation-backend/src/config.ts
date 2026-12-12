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

import type { Config } from '@backstage/config';

import {
  DEFAULT_RENOVATE_PRESET,
  DEFAULT_RENOVATE_REGISTRY_URL,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import type { CredentialConfig } from './credentials/types';
import { trimTrailingSlashes } from './trimTrailingSlashes';

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_LIGHTWELL_API_BASE =
  'https://console.redhat.com/api/lightwell/v0.1';
const DEFAULT_DEVSPACES_EDITOR = 'che-incubator/che-code/latest';

/** The first-class SBOM source (Trustify / TPA). */
export interface TpaSourceConfig {
  id: 'tpa';
  type: 'tpa';
  baseUrl: string;
  uiBaseUrl?: string;
  timeoutMs: number;
  credentials: CredentialConfig;
}

/** Configuration for one Lightwell remediation integration. */
export interface LightwellIntegrationConfig {
  id: string;
  type: 'lightwell';
  enabled: boolean;
  /** Lightwell Network API base URL. */
  baseUrl: string;
  credentials: CredentialConfig;
  renovate: {
    preset: string;
    registryUrl: string;
  };
}

/** Every remediation integration type the plugin knows how to build. */
export type IntegrationConfig = LightwellIntegrationConfig;

/** Normalized runtime configuration for the Security remediation backend. */
export interface SecurityRemediationRuntimeConfig {
  /** Required: where SBOMs and advisories are stored. */
  tpa: TpaSourceConfig;
  /** Optional remediation providers, in configuration order. */
  integrations: IntegrationConfig[];
  devspaces: {
    baseUrl?: string;
    editor: string;
  };
}

function readCredentials(block: Config): CredentialConfig {
  const auth = block.getOptionalConfig('auth');
  if (!auth) {
    return { type: 'none' };
  }
  const token = auth.getOptionalString('token');
  if (token) {
    return { type: 'static', token };
  }
  const clientCredentials = auth.getOptionalConfig('clientCredentials');
  if (!clientCredentials) {
    return { type: 'none' };
  }
  const method = clientCredentials.getOptionalString('tokenEndpointAuthMethod');
  if (
    method &&
    method !== 'client_secret_basic' &&
    method !== 'client_secret_post'
  ) {
    throw new Error(
      `security-remediation: unsupported tokenEndpointAuthMethod "${method}" (use client_secret_basic or client_secret_post)`,
    );
  }
  return {
    type: 'clientCredentials',
    tokenUrl: clientCredentials.getString('tokenUrl'),
    clientId: clientCredentials.getString('clientId'),
    clientSecret: clientCredentials.getString('clientSecret'),
    scopes: clientCredentials.getOptionalStringArray('scopes'),
    tokenEndpointAuthMethod: method as
      | 'client_secret_basic'
      | 'client_secret_post'
      | undefined,
    timeoutMs:
      clientCredentials.getOptionalNumber('timeoutMs') ?? DEFAULT_TIMEOUT_MS,
  };
}

function readTpa(config: Config): TpaSourceConfig {
  const tpa = config.getOptionalConfig('security-remediation.tpa');
  if (!tpa) {
    throw new Error(
      'security-remediation.tpa is required: set security-remediation.tpa.baseUrl to the Trustify/TPA instance',
    );
  }
  const uiBaseUrl = tpa.getOptionalString('uiBaseUrl');
  return {
    id: 'tpa',
    type: 'tpa',
    baseUrl: trimTrailingSlashes(tpa.getString('baseUrl')),
    uiBaseUrl: uiBaseUrl ? trimTrailingSlashes(uiBaseUrl) : undefined,
    timeoutMs: tpa.getOptionalNumber('timeoutMs') ?? DEFAULT_TIMEOUT_MS,
    credentials: readCredentials(tpa),
  };
}

function readLightwellIntegration(
  id: string,
  block: Config,
): LightwellIntegrationConfig {
  const renovate = block.getOptionalConfig('renovate');
  const credentials = readCredentials(block);

  return {
    id,
    type: 'lightwell',
    enabled: block.getOptionalBoolean('enabled') ?? credentials.type !== 'none',
    baseUrl: trimTrailingSlashes(
      block.getOptionalString('baseUrl') ?? DEFAULT_LIGHTWELL_API_BASE,
    ),
    credentials,
    renovate: {
      preset: renovate?.getOptionalString('preset') ?? DEFAULT_RENOVATE_PRESET,
      registryUrl: trimTrailingSlashes(
        renovate?.getOptionalString('registryUrl') ??
          DEFAULT_RENOVATE_REGISTRY_URL,
      ),
    },
  };
}

/** Reads and normalizes the plugin configuration. */
export function readConfig(config: Config): SecurityRemediationRuntimeConfig {
  const integrationsConfig = config.getOptionalConfig(
    'security-remediation.integrations',
  );
  const devspacesConfig = config.getOptionalConfig(
    'security-remediation.devspaces',
  );
  const devspacesBaseUrl = devspacesConfig?.getOptionalString('baseUrl');

  const integrations: IntegrationConfig[] = [];
  for (const id of integrationsConfig?.keys() ?? []) {
    const block = integrationsConfig!.getConfig(id);
    const type = block.getOptionalString('type') ?? id;
    if (block.getOptionalBoolean('enabled') === false) {
      continue;
    }
    switch (type) {
      case 'lightwell':
        integrations.push(readLightwellIntegration(id, block));
        break;
      default:
        throw new Error(
          `Unsupported security-remediation integration type "${type}" for "${id}"`,
        );
    }
  }

  return {
    tpa: readTpa(config),
    integrations,
    devspaces: {
      baseUrl: devspacesBaseUrl
        ? trimTrailingSlashes(devspacesBaseUrl)
        : undefined,
      editor:
        devspacesConfig?.getOptionalString('editor') ??
        DEFAULT_DEVSPACES_EDITOR,
    },
  };
}
