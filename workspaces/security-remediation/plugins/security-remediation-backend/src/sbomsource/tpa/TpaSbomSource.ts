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
import type {
  SbomListItem,
  SecurityRemediationSourceSummary,
  SecurityRemediationSummary,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import type { TpaSourceConfig } from '../../config';
import {
  CredentialError,
  withCredentialRetry,
  type TokenProvider,
} from '../../credentials';
import {
  ProviderError,
  type ProviderInventory,
  type ProviderUploadResult,
  type SbomRecord,
  type SbomSource,
} from '../../providers/types';
import { buildSummary } from './mappers';
import { TpaClient, TpaError } from './TpaClient';
import type { TpaRecommendEntry, TpaSbom } from './tpaTypes';

export interface TpaSbomSourceOptions {
  config: TpaSourceConfig;
  logger?: LoggerService;
  /** Service credentials; a forwarded user token overrides them per request. */
  tokens: TokenProvider;
  /** Builds a TPA client for one resolved token. */
  createTpaClient: (token?: string) => TpaClient;
}

function toProviderError(error: unknown): unknown {
  if (error instanceof CredentialError) {
    return new ProviderError(
      `Could not obtain credentials for the SBOM source: ${error.message}`,
      502,
      'SOURCE_AUTH_FAILED',
    );
  }
  if (error instanceof TpaError) {
    if (error.status === 404) {
      return new ProviderError('The SBOM was not found', 404, 'SBOM_NOT_FOUND');
    }
    return new ProviderError(
      error.message || 'The SBOM source could not be reached',
      502,
      'SOURCE_UNAVAILABLE',
    );
  }
  return error;
}

function toSbomRecord(sbom: TpaSbom): SbomRecord {
  return {
    id: sbom.id,
    documentId: sbom.document_id,
    name: sbom.name,
    ingestedAt: sbom.ingested,
    packageCount: sbom.number_of_packages,
    labels: sbom.labels,
    advisories: sbom.advisories,
    describedBy: (sbom.described_by ?? []).map(root => ({
      name: root.name,
      group: root.group ?? undefined,
      version: root.version ?? undefined,
      purl: root.purl ?? undefined,
    })),
  };
}

/**
 * First-class SBOM source backed by Trustify / TPA.
 *
 * Owns the catalog-to-SBOM inventory, advisories, packages, SBOM uploads and
 * the base summary. Remediation facts are added later by optional providers.
 */
export class TpaSbomSource implements SbomSource {
  readonly id = 'tpa';
  readonly type = 'tpa';

  private readonly config: TpaSourceConfig;
  private readonly logger?: LoggerService;
  private readonly tokens: TokenProvider;
  private readonly createTpaClient: (token?: string) => TpaClient;

  constructor(options: TpaSbomSourceOptions) {
    this.config = options.config;
    this.logger = options.logger;
    this.tokens = options.tokens;
    this.createTpaClient = options.createTpaClient;
  }

  private async withTpa<T>(
    fn: (tpa: TpaClient) => Promise<T>,
    mapError: (error: unknown) => unknown = toProviderError,
  ): Promise<T> {
    try {
      return await withCredentialRetry(
        this.tokens,
        token => fn(this.createTpaClient(token)),
        error =>
          error instanceof TpaError &&
          (error.status === 401 || error.status === 403),
      );
    } catch (error) {
      throw mapError(error);
    }
  }

  async listSbomInventory(): Promise<ProviderInventory> {
    return this.withTpa(async tpa => {
      const inventory = await tpa.listSbomInventory();
      return {
        items: inventory.items.map(toSbomRecord),
        truncated: inventory.truncated,
      };
    });
  }

  async getSourceSummary(): Promise<SecurityRemediationSourceSummary> {
    const uiBaseUrl = this.config.uiBaseUrl;
    const advisoryUrl = (uuid?: string) =>
      uiBaseUrl && uuid
        ? `${uiBaseUrl}/advisories/${encodeURIComponent(uuid)}`
        : undefined;
    return this.withTpa(async tpa => {
      const [lastIngest, latest, recent] = await Promise.all([
        tpa.listAdvisories({ limit: 1, sort: 'ingested:desc', total: true }),
        tpa.listAdvisories({ limit: 5, sort: 'published:desc' }),
        tpa.listAdvisories({
          limit: 0,
          total: true,
          q: 'published>7 days ago',
        }),
      ]);
      const last = lastIngest.items[0];
      return {
        advisories: {
          total: lastIngest.total ?? lastIngest.items.length,
          recent: recent.total ?? 0,
          lastIngested: last
            ? {
                identifier: last.identifier,
                title: last.title ?? undefined,
                ingestedAt: last.ingested,
                url: advisoryUrl(last.uuid),
              }
            : undefined,
          latestPublished: latest.items.map(item => ({
            identifier: item.identifier,
            title: item.title ?? undefined,
            publishedAt: item.published ?? undefined,
            url: advisoryUrl(item.uuid),
          })),
        },
      };
    });
  }

  async listAllSboms(): Promise<SbomRecord[]> {
    return this.withTpa(async tpa =>
      (await tpa.listAllSboms()).map(toSbomRecord),
    );
  }

  async listSboms(options: {
    q?: string;
    limit: number;
  }): Promise<SbomListItem[]> {
    return this.withTpa(async tpa => {
      const items = await tpa.listSboms(options);
      return items.map(item => ({
        id: item.id,
        documentId: item.document_id,
        name: item.name,
        ingestedAt: item.ingested,
        packageCount: item.number_of_packages,
      }));
    });
  }

  async getSummary(
    entityRef: string,
    sbomId: string,
  ): Promise<SecurityRemediationSummary> {
    return this.withTpa(async tpa => {
      const [sbom, packages, advisories] = await Promise.all([
        tpa.getSbom(sbomId),
        tpa.getPackages(sbomId),
        tpa.getAdvisories(sbomId),
      ]);

      const nodeIdToPurl = new Map<string, string>();
      for (const pkg of packages) {
        const purl = pkg.purl?.[0]?.purl;
        if (pkg.id && purl) {
          nodeIdToPurl.set(pkg.id, purl);
        }
      }

      // Advisories point at SBOM node ids; recommendations take package URLs.
      const affectedPurls = new Set<string>();
      for (const advisory of advisories) {
        for (const status of advisory.status ?? []) {
          if ((status.status ?? '').toLowerCase() !== 'affected') {
            continue;
          }
          for (const pkg of status.packages ?? []) {
            const purl =
              nodeIdToPurl.get(pkg.id) ??
              (pkg.id.startsWith('pkg:') ? pkg.id : undefined);
            if (purl) {
              affectedPurls.add(purl);
            }
          }
        }
      }

      let recommendations: Record<string, TpaRecommendEntry[]> = {};
      if (affectedPurls.size) {
        try {
          recommendations = await tpa.recommend([...affectedPurls]);
        } catch (error) {
          // TPA disables /purl/recommend until recommend patterns are
          // configured. Findings are still usable without recommendations.
          if (
            error instanceof TpaError &&
            error.status === 503 &&
            /FEATURE_UNCONFIGURED/.test(error.message)
          ) {
            this.logger?.warn(
              'TPA recommendations are disabled (TRUSTD_RECOMMEND_PATTERNS not configured); continuing without them',
            );
          } else {
            throw error;
          }
        }
      }

      return buildSummary({
        entityRef,
        sbom,
        packages,
        advisories,
        recommendations,
        nodeIdToPurl,
        sourceUrl: this.config.uiBaseUrl,
      });
    });
  }

  async uploadSbom(
    document: Record<string, unknown>,
    format: 'cyclonedx' | 'spdx',
  ): Promise<ProviderUploadResult> {
    return this.withTpa(
      async tpa => {
        const result = await tpa.uploadSbom(document, format);
        return { id: result.id, documentId: result.document_id };
      },
      error => {
        if (error instanceof TpaError && error.status && error.status < 500) {
          return new ProviderError(error.message, 400, 'SBOM_REJECTED');
        }
        return toProviderError(error);
      },
    );
  }
}
