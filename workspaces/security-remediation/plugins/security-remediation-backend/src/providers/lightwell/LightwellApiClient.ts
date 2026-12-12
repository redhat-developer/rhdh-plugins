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

import { trimTrailingSlashes } from '../../trimTrailingSlashes';

import type { RemediationFacts } from '../remediation';

/** Raised when the configured Lightwell token is missing, expired or invalid. */
export class LightwellAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LightwellAuthError';
  }
}

/** Raised for any other Lightwell Network API failure. */
export class LightwellApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LightwellApiError';
  }
}

interface PackageVersion {
  group?: string;
  name?: string;
  version?: string;
  release?: string;
  purl?: string;
  repository?: string;
}

const MAX_PACKAGES = 50;
const PAGE_SIZE = 100;
const MAX_VERSIONS = 200;
const PACKAGE_CONCURRENCY = 4;

/** Renders one Lightwell build as `<upstream version>.<release>`. */
function buildLabel(item: PackageVersion): string | undefined {
  const fromPurl = item.purl ? /@([^?#]+)/.exec(item.purl)?.[1] : undefined;
  const version = fromPurl ? decodeURIComponent(fromPurl) : item.version;
  if (!version) {
    return undefined;
  }
  if (!item.release || version.endsWith(item.release)) {
    return version;
  }
  return `${version}.${item.release}`;
}

/** Runs `fn` over `items` with a bounded number of in-flight calls. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  let failure: unknown;

  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        results[index] = await fn(items[index]);
      } catch (error) {
        failure ??= error;
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  if (failure) {
    throw failure;
  }
  return results;
}

interface Remediation {
  label: string;
  repository?: string;
}

/** Deduplicates every remediated build of one package, newest first. */
function collectRemediations(
  items: PackageVersion[],
  entry: { name: string; group?: string },
): Remediation[] {
  const byLabel = new Map<string, Remediation>();

  for (const item of items) {
    if (item.name && item.name !== entry.name) {
      continue;
    }
    if (entry.group && item.group && item.group !== entry.group) {
      continue;
    }
    const label = buildLabel(item);
    if (!label) {
      continue;
    }
    const existing = byLabel.get(label);
    if (!existing || (!existing.repository && item.repository)) {
      byLabel.set(label, { label, repository: item.repository });
    }
  }

  return [...byLabel.values()].sort((a, b) =>
    b.label.localeCompare(a.label, undefined, { numeric: true }),
  );
}

export interface LightwellApiClientOptions {
  enabled: boolean;
  baseUrl: string;
  token?: string;
  timeoutMs?: number;
}

/**
 * Optional enrichment against the Lightwell Network API.
 *
 * The API is v0.1 and authenticates with a short-lived bearer token, so every
 * failure here is treated as non-fatal by the router: TPA data is still served.
 */
export class LightwellApiClient {
  private readonly enabled: boolean;
  private readonly baseUrl: string;
  private readonly token?: string;
  private readonly timeoutMs: number;

  constructor(options: LightwellApiClientOptions) {
    this.enabled = options.enabled;
    this.baseUrl = trimTrailingSlashes(options.baseUrl);
    this.token = options.token;
    this.timeoutMs = options.timeoutMs ?? 2_000;
  }

  /** Whether enrichment is configured and callable. */
  get isEnabled(): boolean {
    return this.enabled && Boolean(this.token);
  }

  private async request<T>(path: string): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new LightwellApiError((error as Error).message);
    }

    if (response.status === 401 || response.status === 403) {
      throw new LightwellAuthError(
        'Lightwell token is missing, expired or invalid',
      );
    }
    if (!response.ok) {
      throw new LightwellApiError(`Lightwell API responded ${response.status}`);
    }

    return (await response.json()) as T;
  }

  /**
   * Resolves every remediated build Lightwell publishes for each package.
   *
   * Requests are deduplicated by package and capped so a large SBOM cannot
   * turn one page load into hundreds of upstream calls.
   */
  async getFacts(
    requests: Array<{ basePurl: string; version?: string }>,
  ): Promise<Record<string, RemediationFacts>> {
    if (!this.isEnabled) {
      return {};
    }

    const byPackage = new Map<
      string,
      { ecosystem: string; group?: string; name: string; versions: Set<string> }
    >();

    for (const request of requests) {
      const match = /^pkg:([^/]+)\/(.+)$/.exec(request.basePurl);
      if (!match) continue;
      const ecosystem = match[1];
      const rest = match[2];
      const slash = rest.lastIndexOf('/');
      const group = slash > 0 ? rest.slice(0, slash) : undefined;
      const name = slash > 0 ? rest.slice(slash + 1) : rest;
      const key = `${ecosystem}/${group ?? ''}/${name}`;
      const entry = byPackage.get(key) ?? {
        ecosystem,
        group,
        name,
        versions: new Set<string>(),
      };
      if (request.version) entry.versions.add(request.version);
      byPackage.set(key, entry);
    }

    type Entry = {
      ecosystem: string;
      group?: string;
      name: string;
      versions: Set<string>;
    };
    type FactEntry = readonly [string, RemediationFacts];

    const entries: Entry[] = [...byPackage.values()].slice(0, MAX_PACKAGES);
    const facts = await mapWithConcurrency<Entry, FactEntry | undefined>(
      entries,
      PACKAGE_CONCURRENCY,
      async entry => {
        let items: PackageVersion[];
        try {
          items = await this.listPackageVersions(entry);
        } catch (error) {
          // A single package failing should not hide the other remediations;
          // only authentication failures apply to the whole request.
          if (error instanceof LightwellAuthError) {
            throw error;
          }
          return undefined;
        }

        const remediations = collectRemediations(items, entry);
        if (remediations.length === 0) {
          return undefined;
        }

        const preferred =
          remediations.find(item => entry.versions.has(item.label)) ??
          remediations[0];
        const purl = `pkg:${entry.ecosystem}/${
          entry.group ? `${entry.group}/` : ''
        }${entry.name}`;

        return [
          purl,
          {
            securityLevel: 'remediated',
            repository: preferred.repository,
            builds: remediations.map(item => item.label),
          } satisfies RemediationFacts,
        ] as const;
      },
    );

    return Object.fromEntries(
      facts.filter((entry): entry is FactEntry => entry !== undefined),
    );
  }

  /** Pages through every remediated version of one package. */
  private async listPackageVersions(entry: {
    ecosystem: string;
    name: string;
  }): Promise<PackageVersion[]> {
    const items: PackageVersion[] = [];
    // Package URLs use "pypi" while the Lightwell API filters Python as
    // "python". Keep the PURL ecosystem unchanged everywhere else.
    const apiEcosystem =
      entry.ecosystem === 'pypi' ? 'python' : entry.ecosystem;

    while (items.length < MAX_VERSIONS) {
      const params = new URLSearchParams({
        ecosystem: apiEcosystem,
        name: entry.name,
        security_level: 'remediated',
        limit: String(PAGE_SIZE),
        offset: String(items.length),
      });
      const body = await this.request<{ data?: PackageVersion[] }>(
        `/package_versions?${params.toString()}`,
      );
      const batch = body.data ?? [];
      if (batch.length === 0) {
        break;
      }
      items.push(...batch);
    }

    return items.slice(0, MAX_VERSIONS);
  }
}
