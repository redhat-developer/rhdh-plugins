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

import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import type { Config } from '@backstage/config';
import {
  readRhoaiMcpCatalogIngestionConfig,
  type RhoaiMcpCatalogIngestionConfig,
} from './ingestion';
import type { AccessTokenProvider } from './types';

export const RHOAI_MCP_CATALOG_INSTANCE_ID = 'default';
export const RHOAI_MCP_CATALOG_CONFIG_PATH = `catalog.providers.rhoaiMcpCatalog.${RHOAI_MCP_CATALOG_INSTANCE_ID}`;
export const DEFAULT_SERVICE_ACCOUNT_TOKEN_FILE =
  '/var/run/secrets/kubernetes.io/serviceaccount/token';

/** Resolved configuration for one RHOAI MCP Catalog provider. @public */
export interface RhoaiMcpCatalogProviderConfig {
  baseUrl: string;
  token?: string;
  tokenFile?: string;
  caData?: string;
  pageSize?: number;
  defaultOwner: string;
  defaultLifecycle: string;
  ingestion?: RhoaiMcpCatalogIngestionConfig;
}

export function readRhoaiMcpCatalogProviderConfig(
  root: Config,
): RhoaiMcpCatalogProviderConfig | undefined {
  const config = root.getOptionalConfig(RHOAI_MCP_CATALOG_CONFIG_PATH);
  if (!config) return undefined;
  if (config.getOptionalBoolean('enabled') === false) return undefined;
  const baseUrl = config.getString('baseUrl');
  const parsed = new URL(baseUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error(`${RHOAI_MCP_CATALOG_CONFIG_PATH}.baseUrl must use HTTPS`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(
      `${RHOAI_MCP_CATALOG_CONFIG_PATH}.baseUrl must not contain credentials`,
    );
  }
  const token = safeOptionalString(config, 'token');
  const tokenFile = safeOptionalString(config, 'tokenFile');
  const caData = safeOptionalString(config, 'caData');
  if (token && tokenFile) {
    throw new Error(
      `${RHOAI_MCP_CATALOG_CONFIG_PATH} cannot set both token and tokenFile`,
    );
  }
  if (tokenFile && !isAbsolute(tokenFile)) {
    throw new Error(
      `${RHOAI_MCP_CATALOG_CONFIG_PATH}.tokenFile must be an absolute path`,
    );
  }
  const pageSize = config.getOptionalNumber('pageSize');
  if (pageSize !== undefined && (!Number.isInteger(pageSize) || pageSize < 1)) {
    throw new Error(`${RHOAI_MCP_CATALOG_CONFIG_PATH}.pageSize must be >= 1`);
  }
  return {
    baseUrl,
    token,
    tokenFile: token
      ? undefined
      : tokenFile ?? DEFAULT_SERVICE_ACCOUNT_TOKEN_FILE,
    caData,
    pageSize,
    defaultOwner: safeOptionalString(config, 'defaultOwner') ?? 'unknown',
    defaultLifecycle:
      safeOptionalString(config, 'defaultLifecycle') ?? 'production',
    ingestion: readRhoaiMcpCatalogIngestionConfig(
      config.getOptionalConfig('ingestion'),
      `${RHOAI_MCP_CATALOG_CONFIG_PATH}.ingestion`,
    ),
  };
}

export function createAccessTokenProvider(
  config: RhoaiMcpCatalogProviderConfig,
): AccessTokenProvider {
  if (config.token) return async () => config.token!;
  const tokenFile = config.tokenFile ?? DEFAULT_SERVICE_ACCOUNT_TOKEN_FILE;
  return async () => readFile(tokenFile, 'utf8');
}

function safeOptionalString(config: Config, key: string): string | undefined {
  try {
    return config.getOptionalString(key) || undefined;
  } catch {
    return undefined;
  }
}
