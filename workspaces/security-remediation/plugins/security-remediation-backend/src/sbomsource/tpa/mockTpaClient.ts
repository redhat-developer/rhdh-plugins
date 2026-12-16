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

import type { TpaClient } from './TpaClient';
import { TpaError } from './TpaClient';
import type {
  TpaAdvisory,
  TpaAdvisorySummary,
  TpaPackage,
  TpaRecommendEntry,
  TpaSbom,
} from './tpaTypes';

const LOGBACK = 'pkg:maven/ch.qos.logback/logback-classic@1.2.11';
const LOGBACK_FIXED =
  'pkg:maven/ch.qos.logback/logback-classic@1.2.11.rhlw-00001';
const URLLIB3 = 'pkg:pypi/urllib3@2.0.7';

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

const MOCK_SBOMS: TpaSbom[] = [
  {
    id: 'urn:uuid:hello-world',
    document_id: '1',
    name: 'hello-world-app',
    ingested: daysAgo(1),
    number_of_packages: 2,
    labels: { component: 'component:default/hello-world-app' },
    advisories: { critical: 1, high: 1, low: 1 },
  },
  {
    id: 'urn:uuid:security-remediation-python-demo',
    document_id: '2',
    name: 'security-remediation-python-demo',
    ingested: daysAgo(2),
    number_of_packages: 2,
    described_by: [
      {
        name: 'security-remediation-python-demo',
        version: '0.1.0',
        purl: 'pkg:pypi/security-remediation-python-demo@0.1.0',
      },
    ],
    advisories: { medium: 1 },
  },
  {
    id: 'urn:uuid:example-website',
    document_id: '4',
    name: 'example-website',
    ingested: daysAgo(3),
    number_of_packages: 1,
    described_by: [
      {
        name: 'example-website',
        version: '1.0.0',
        purl: 'pkg:npm/example-website@1.0.0',
      },
    ],
    advisories: {},
  },
  {
    id: 'urn:uuid:orphan',
    document_id: '3',
    name: 'unclaimed-batch-worker',
    ingested: daysAgo(4),
    number_of_packages: 1,
    advisories: { critical: 1 },
  },
];

const MOCK_PACKAGES: Record<string, TpaPackage[]> = {
  'urn:uuid:hello-world': [
    {
      name: 'logback-classic',
      version: '1.2.11',
      group: 'ch.qos.logback',
      purl: [{ purl: LOGBACK }],
      licenses: [{ license_name: 'EPL-1.0' }],
    },
    {
      name: 'commons-lang3',
      version: '3.12.0',
      group: 'org.apache.commons',
      purl: [{ purl: 'pkg:maven/org.apache.commons/commons-lang3@3.12.0' }],
      licenses: [{ license_name: 'Apache-2.0' }],
    },
  ],
  'urn:uuid:security-remediation-python-demo': [
    {
      name: 'requests',
      version: '2.31.0',
      purl: [{ purl: 'pkg:pypi/requests@2.31.0' }],
      licenses: [{ license_name: 'Apache-2.0' }],
    },
    {
      name: 'urllib3',
      version: '2.0.7',
      purl: [{ purl: URLLIB3 }],
      licenses: [{ license_name: 'MIT' }],
    },
  ],
  'urn:uuid:example-website': [
    {
      name: 'flask',
      version: '2.3.0',
      purl: [{ purl: 'pkg:pypi/flask@2.3.0' }],
      licenses: [{ license_name: 'BSD-3-Clause' }],
    },
  ],
  'urn:uuid:orphan': [
    {
      name: 'openssl',
      version: '3.0.1',
      purl: [{ purl: 'pkg:generic/openssl@3.0.1' }],
      licenses: [{ license_name: 'Apache-2.0' }],
    },
  ],
};

const MOCK_ADVISORIES: Record<string, TpaAdvisory[]> = {
  'urn:uuid:hello-world': [
    {
      identifier: 'RHLW-2026-36bdda9f7ce1c5cb',
      title: 'Logback vulnerability in hello-world-app',
      published: daysAgo(2),
      status: [
        {
          identifier: 'CVE-2024-12798',
          title: 'Logback remote code execution',
          status: 'Affected',
          scores: [{ severity: 'high', value: 8.1 }],
          fixed_versions: ['1.2.11.rhlw-00001'],
          packages: [{ id: LOGBACK }],
        },
      ],
    },
    {
      identifier: 'RHLW-2026-critical-demo',
      title: 'Critical Logback issue in hello-world-app',
      published: daysAgo(1),
      status: [
        {
          identifier: 'CVE-2024-0001',
          title: 'Logback critical remote code execution',
          status: 'Affected',
          scores: [{ severity: 'critical', value: 9.8 }],
          fixed_versions: ['1.2.11.rhlw-00001'],
          packages: [{ id: LOGBACK }],
        },
      ],
    },
    {
      identifier: 'RHLW-2026-low-demo',
      title: 'Low Logback issue in hello-world-app',
      published: daysAgo(3),
      status: [
        {
          identifier: 'CVE-2024-0002',
          title: 'Logback low-severity information disclosure',
          status: 'Affected',
          scores: [{ severity: 'low', value: 2.4 }],
          fixed_versions: ['1.2.11.rhlw-00001'],
          packages: [{ id: LOGBACK }],
        },
      ],
    },
  ],
  'urn:uuid:security-remediation-python-demo': [
    {
      identifier: 'RHLW-2026-python-demo',
      title: 'urllib3 proxy handling advisory',
      published: daysAgo(4),
      status: [
        {
          identifier: 'CVE-2023-43804',
          title: 'urllib3 cookie leakage',
          status: 'Affected',
          scores: [{ severity: 'medium', value: 5.3 }],
          packages: [{ id: URLLIB3 }],
        },
      ],
    },
  ],
  'urn:uuid:example-website': [],
  'urn:uuid:orphan': [
    {
      identifier: 'RHLW-2026-orphan',
      title: 'Unclaimed worker uses an affected OpenSSL build',
      published: daysAgo(6),
      status: [
        {
          identifier: 'CVE-2024-99999',
          title: 'OpenSSL issue in an unclaimed SBOM',
          status: 'Affected',
          scores: [{ severity: 'critical', value: 9.8 }],
          packages: [{ id: 'pkg:generic/openssl@3.0.1' }],
        },
      ],
    },
  ],
};

const MOCK_ADVISORY_SUMMARIES: TpaAdvisorySummary[] = [
  {
    uuid: 'adv-1',
    identifier: 'RHLW-2026-36bdda9f7ce1c5cb',
    title: 'Logback vulnerability in hello-world-app',
    ingested: daysAgo(2),
    published: daysAgo(2),
  },
  {
    uuid: 'adv-critical',
    identifier: 'RHLW-2026-critical-demo',
    title: 'Critical Logback issue in hello-world-app',
    ingested: daysAgo(1),
    published: daysAgo(1),
  },
  {
    uuid: 'adv-low',
    identifier: 'RHLW-2026-low-demo',
    title: 'Low Logback issue in hello-world-app',
    ingested: daysAgo(3),
    published: daysAgo(3),
  },
  {
    uuid: 'adv-2',
    identifier: 'RHLW-2026-python-demo',
    title: 'urllib3 proxy handling advisory',
    ingested: daysAgo(4),
    published: daysAgo(4),
  },
  {
    uuid: 'adv-3',
    identifier: 'RHLW-2026-orphan',
    title: 'Unclaimed worker uses an affected OpenSSL build',
    ingested: daysAgo(6),
    published: daysAgo(6),
  },
];

const MOCK_RECOMMENDATIONS: Record<string, TpaRecommendEntry[]> = {
  [LOGBACK]: [
    {
      package: LOGBACK,
      vulnerabilities: [{ id: 'CVE-2024-12798', status: 'Affected' }],
    },
    { package: LOGBACK_FIXED, vulnerabilities: [] },
  ],
};

/** True only in a non-production process with the dev flag set. */
export function isMockTpaEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return (
    env.SECURITY_REMEDIATION_MOCK_TPA === 'true' &&
    env.NODE_ENV !== 'production'
  );
}

/**
 * In-memory TPA fixture used by local development. It returns a confirmed Java
 * SBOM, a name-only Python match and an unclaimed high-risk SBOM so coverage,
 * findings, remediation and orphan states are all visible without TPA.
 */
export function createMockTpaClient(): TpaClient {
  let nextUpload = 1;
  const sboms = [...MOCK_SBOMS];
  const packages = { ...MOCK_PACKAGES };
  const advisories = { ...MOCK_ADVISORIES };

  const client = {
    listSboms(options: { q?: string; limit?: number } = {}) {
      const q = options.q?.toLowerCase();
      const matches = q
        ? sboms.filter(sbom => sbom.name?.toLowerCase().includes(q))
        : sboms;
      return Promise.resolve(matches.slice(0, options.limit ?? 20));
    },
    listAllSboms() {
      return Promise.resolve([...sboms]);
    },
    listSbomInventory() {
      return Promise.resolve({ items: [...sboms], truncated: false });
    },
    getSbom(id: string) {
      const sbom = sboms.find(item => item.id === id);
      if (!sbom) {
        return Promise.reject(new TpaError('The SBOM was not found', 404));
      }
      return Promise.resolve(sbom);
    },
    getPackages(sbomId: string) {
      return Promise.resolve(packages[sbomId] ?? []);
    },
    getAdvisories(sbomId: string) {
      return Promise.resolve(advisories[sbomId] ?? []);
    },
    recommend(purls: string[]) {
      return Promise.resolve(
        Object.fromEntries(
          purls
            .filter(purl => MOCK_RECOMMENDATIONS[purl])
            .map(purl => [purl, MOCK_RECOMMENDATIONS[purl]]),
        ),
      );
    },
    listAdvisories(options: {
      limit: number;
      sort?: string;
      q?: string;
      total?: boolean;
    }) {
      if (options.limit === 0) {
        return Promise.resolve({
          total: MOCK_ADVISORY_SUMMARIES.length,
          items: [],
        });
      }
      if (options.q?.includes('7 days')) {
        return Promise.resolve({ total: 1, items: [] });
      }
      return Promise.resolve({
        total: MOCK_ADVISORY_SUMMARIES.length,
        items: MOCK_ADVISORY_SUMMARIES.slice(0, options.limit),
      });
    },
    uploadSbom(document: unknown) {
      const id = `urn:uuid:upload-${nextUpload++}`;
      const name =
        (document as { metadata?: { component?: { name?: string } } })?.metadata
          ?.component?.name ?? `uploaded-sbom-${nextUpload}`;
      sboms.unshift({
        id,
        document_id: id,
        name,
        ingested: new Date().toISOString(),
        number_of_packages: 0,
        advisories: {},
      });
      packages[id] = [];
      advisories[id] = [];
      return Promise.resolve({ id, document_id: id });
    },
  };

  return client as unknown as TpaClient;
}
