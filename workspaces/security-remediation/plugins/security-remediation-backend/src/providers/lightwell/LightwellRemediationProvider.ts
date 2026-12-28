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
import type { SecurityRemediationSummary } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import type { LightwellIntegrationConfig } from '../../config';
import {
  CredentialError,
  withCredentialRetry,
  type TokenProvider,
} from '../../credentials';
import { basePurl } from '../../purl';
import { applyRemediationFacts, withRemediationError } from '../remediation';
import type { RemediationProvider } from '../types';
import {
  LightwellApiError,
  LightwellApiClient,
  LightwellAuthError,
} from './LightwellApiClient';

export interface LightwellRemediationProviderOptions {
  id: string;
  config: LightwellIntegrationConfig;
  logger: LoggerService;
  /** Service credentials for the Lightwell Network API. */
  tokens: TokenProvider;
  /** Builds a Lightwell client for one resolved token. */
  createClient: (token?: string) => LightwellApiClient;
}

/**
 * Remediation enrichment from the Lightwell Network API.
 *
 * Findings and verdicts come from the SBOM source; this provider only adds the
 * builds, repository and security level Lightwell publishes for a package.
 */
export class LightwellRemediationProvider implements RemediationProvider {
  readonly id: string;
  readonly type = 'lightwell';

  private readonly config: LightwellIntegrationConfig;
  private readonly logger: LoggerService;
  private readonly tokens: TokenProvider;
  private readonly createClient: (token?: string) => LightwellApiClient;

  constructor(options: LightwellRemediationProviderOptions) {
    this.id = options.id;
    this.config = options.config;
    this.logger = options.logger;
    this.tokens = options.tokens;
    this.createClient = options.createClient;
  }

  private withRenovate(
    summary: SecurityRemediationSummary,
  ): SecurityRemediationSummary {
    return { ...summary, renovate: this.config.renovate };
  }

  async enrich(
    summary: SecurityRemediationSummary,
  ): Promise<SecurityRemediationSummary> {
    if (!this.config.enabled) {
      return this.withRenovate(summary);
    }

    const requests = summary.packages
      .filter(pkg => pkg.purl && pkg.verdict !== 'clean')
      .map(pkg => ({
        basePurl: basePurl(pkg.purl),
        // Anchor on the installed version; the recommended one may be unset.
        version: pkg.version,
      }));

    if (requests.length === 0) {
      return this.withRenovate(summary);
    }

    try {
      const facts = await withCredentialRetry(
        this.tokens,
        async token => this.createClient(token).getFacts(requests),
        error => error instanceof LightwellAuthError,
      );
      return this.withRenovate(
        applyRemediationFacts(summary, { provider: this.id, facts }),
      );
    } catch (error) {
      const reason =
        error instanceof CredentialError
          ? error.message
          : (error as LightwellApiError).message;
      this.logger.warn(
        `Lightwell remediation unavailable for ${this.id}: ${reason}`,
      );
      const code =
        error instanceof LightwellAuthError ? 'auth-expired' : 'unavailable';
      return this.withRenovate(withRemediationError(summary, this.id, code));
    }
  }
}
