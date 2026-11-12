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

import type { SecurityRemediationRuntimeConfig } from '../config';
import { createTokenProvider } from '../credentials';
import { TpaSbomSource } from '../sbomsource/tpa/TpaSbomSource';
import { TpaClient } from '../sbomsource/tpa/TpaClient';
import {
  createMockTpaClient,
  isMockTpaEnabled,
} from '../sbomsource/tpa/mockTpaClient';
import { LightwellApiClient } from './lightwell/LightwellApiClient';
import { LightwellRemediationProvider } from './lightwell/LightwellRemediationProvider';
import type { RemediationProvider, SbomSource } from './types';

export interface SecurityRemediationServices {
  /** The required SBOM source (TPA today). */
  source: SbomSource;
  /** Optional remediation providers, in configuration order. */
  providers: RemediationProvider[];
}

/**
 * Builds the source and every enabled remediation integration.
 *
 * Adding an integration means adding a case here plus its provider module;
 * nothing outside this file has to know the integration exists.
 */
export function createSecurityRemediation(options: {
  config: SecurityRemediationRuntimeConfig;
  logger: LoggerService;
}): SecurityRemediationServices {
  const { config, logger } = options;
  const mockTpa = isMockTpaEnabled();
  const mockClient = mockTpa ? createMockTpaClient() : undefined;
  if (mockTpa) {
    logger.warn(
      'Using mock Trustify/TPA data (SECURITY_REMEDIATION_MOCK_TPA=true). Do not use this in production.',
    );
  }

  const source = new TpaSbomSource({
    config: config.tpa,
    logger,
    tokens: createTokenProvider(config.tpa.credentials),
    createTpaClient: mockClient
      ? () => mockClient
      : token =>
          new TpaClient({
            baseUrl: config.tpa.baseUrl,
            timeoutMs: config.tpa.timeoutMs,
            token,
          }),
  });

  const providers = (mockTpa ? [] : config.integrations).map(integration => {
    switch (integration.type) {
      case 'lightwell':
        return new LightwellRemediationProvider({
          id: integration.id,
          config: integration,
          logger,
          tokens: createTokenProvider(integration.credentials),
          createClient: token =>
            new LightwellApiClient({
              enabled: Boolean(token),
              baseUrl: integration.baseUrl,
              token,
            }),
        });
      default:
        throw new Error(
          `Unsupported integration type for integration "${integration.id}"`,
        );
    }
  });

  return { source, providers };
}
