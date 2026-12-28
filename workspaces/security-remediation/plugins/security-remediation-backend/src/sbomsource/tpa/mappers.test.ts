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
import { basePurl, ecosystemFromPurl, versionFromPurl } from '../../purl';
import { buildSummary } from './mappers';
import type { TpaAdvisory, TpaPackage } from './tpaTypes';

const LOGBACK = 'pkg:maven/ch.qos.logback/logback-classic@1.2.11';
const LOGBACK_FIXED =
  'pkg:maven/ch.qos.logback/logback-classic@1.2.11.rhlw-00001';
const JACKSON = 'pkg:maven/com.fasterxml.jackson.core/jackson-databind@2.13.0';

const LOGBACK_NODE = 'SPDXRef-logback-classic';
const JACKSON_NODE = 'SPDXRef-jackson-databind';

const packages: TpaPackage[] = [
  {
    id: LOGBACK_NODE,
    name: 'logback-classic',
    version: '1.2.11',
    group: 'ch.qos.logback',
    purl: [{ purl: LOGBACK }],
    licenses: [{ license_name: 'EPL-1.0' }],
  },
  {
    id: JACKSON_NODE,
    name: 'jackson-databind',
    version: '2.13.0',
    group: 'com.fasterxml.jackson.core',
    purl: [{ purl: JACKSON }],
    licenses: [{ license_name: 'Apache-2.0' }],
  },
];

const advisories: TpaAdvisory[] = [
  {
    identifier: 'RHLW-2026-36bdda9f7ce1c5cb',
    title: 'Lightwell Security Advisory: logback-classic 1.2.11.rhlw-00001',
    status: [
      {
        identifier: 'CVE-2024-12798',
        status: 'Affected',
        scores: [{ severity: 'medium' }, { severity: 'High' }],
        fixed_versions: ['1.2.11.rhlw-00001'],
        packages: [{ id: LOGBACK_NODE }],
      },
      {
        identifier: 'CVE-2024-12801',
        status: 'Affected',
        scores: [{ severity: 'low' }],
        fixed_versions: ['1.2.11.rhlw-00001'],
        packages: [{ id: LOGBACK_NODE }],
      },
      {
        identifier: 'CVE-2026-10532',
        status: 'Affected',
        scores: [{ severity: 'critical' }],
        fixed_versions: ['1.2.11.rhlw-00001'],
        packages: [{ id: LOGBACK_NODE }],
      },
      {
        identifier: 'CVE-2026-19880',
        status: 'Affected',
        scores: [{ severity: 'high' }],
        fixed_versions: ['1.2.11.rhlw-00001'],
        packages: [{ id: LOGBACK_NODE }],
      },
    ],
  },
];

const sbom = {
  id: 'urn:uuid:demo',
  document_id: '1',
  name: 'hello-world-app',
  ingested: '2026-10-23T09:00:00.000Z',
};

function summaryWith(
  overrides: Partial<Parameters<typeof buildSummary>[0]> = {},
) {
  return buildSummary({
    entityRef: 'component:default/hello-world-app',
    sbom,
    packages,
    advisories,
    recommendations: {
      [LOGBACK]: [
        { package: LOGBACK, vulnerabilities: [] },
        { package: LOGBACK_FIXED, vulnerabilities: [] },
      ],
    },
    nodeIdToPurl: new Map([
      [LOGBACK_NODE, LOGBACK],
      [JACKSON_NODE, JACKSON],
    ]),
    now: new Date('2026-10-23T12:00:00.000Z'),
    ...overrides,
  });
}

describe('purl helpers', () => {
  it('strips the version, qualifiers and subpath', () => {
    expect(basePurl(LOGBACK)).toBe('pkg:maven/ch.qos.logback/logback-classic');
    expect(basePurl(`${LOGBACK}?type=jar#sub/path`)).toBe(
      'pkg:maven/ch.qos.logback/logback-classic',
    );
  });

  it('extracts the version and ecosystem', () => {
    expect(versionFromPurl(LOGBACK)).toBe('1.2.11');
    expect(versionFromPurl(LOGBACK_FIXED)).toBe('1.2.11.rhlw-00001');
    expect(versionFromPurl('pkg:maven/com.acme/thing')).toBeUndefined();
    expect(ecosystemFromPurl(LOGBACK)).toBe('maven');
  });
});

describe('buildSummary', () => {
  it('recommends the Lightwell build for an affected package', () => {
    const summary = summaryWith();

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback).toMatchObject({
      verdict: 'remediated-available',
      recommendedVersion: '1.2.11.rhlw-00001',
      recommendedPurl: LOGBACK_FIXED,
      ecosystem: 'maven',
      licenses: ['EPL-1.0'],
    });
    expect(summary.signals.remediation).toEqual({
      actionable: 1,
      unavailable: 0,
      coveragePct: 100,
    });
  });

  it('builds one finding per CVE with the highest severity', () => {
    const summary = summaryWith();

    expect(summary.findings).toHaveLength(4);
    expect(summary.findings[0]).toMatchObject({
      cve: 'CVE-2026-10532',
      severity: 'critical',
      advisoryId: 'RHLW-2026-36bdda9f7ce1c5cb',
      fixedVersions: ['1.2.11.rhlw-00001'],
      affectedPurls: [LOGBACK],
    });
    expect(
      summary.findings.find(f => f.cve === 'CVE-2024-12798')?.severity,
    ).toBe('high');
    expect(summary.signals.findings).toEqual({
      critical: 1,
      high: 2,
      medium: 0,
      low: 1,
      none: 0,
      unknown: 0,
    });
  });

  it('reports no-remediated-build when an affected package has no recommendation', () => {
    const summary = summaryWith({ recommendations: {} });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('no-remediated-build');
    expect(logback?.verdict).not.toBe('clean');
    expect(logback?.recommendedVersion).toBeUndefined();
    expect(logback?.advisoryFixedVersions).toEqual(['1.2.11.rhlw-00001']);
    expect(summary.signals.remediation).toEqual({
      actionable: 0,
      unavailable: 1,
      coveragePct: 0,
    });
  });

  it('keeps the PyPI advisory fix visible when TPA has no recommendation', () => {
    const purl = 'pkg:pypi/pypdf2@3.0.1';
    const summary = summaryWith({
      packages: [{ name: 'PyPDF2', version: '3.0.1', purl: [{ purl }] }],
      advisories: [
        {
          identifier: 'RHLW-2026-PYTHON',
          status: [
            {
              identifier: 'CVE-2023-36464',
              status: 'Affected',
              fixed_versions: ['3.0.1+rhlw.1'],
              packages: [{ id: purl }],
            },
          ],
        },
      ],
      recommendations: { [purl]: [] },
    });

    expect(summary.packages[0]).toMatchObject({
      verdict: 'no-remediated-build',
      advisoryFixedVersions: ['3.0.1+rhlw.1'],
    });
    expect(summary.packages[0].recommendedVersion).toBeUndefined();
  });

  it('matches advisory statuses by SBOM node id, not by purl', () => {
    const summary = summaryWith();

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('remediated-available');
    expect(summary.findings[0].affectedPurls).toEqual([LOGBACK]);
  });

  it('falls back to purl-shaped advisory ids when no node id matches', () => {
    const summary = summaryWith({
      nodeIdToPurl: new Map(),
      advisories: [
        {
          identifier: 'RHLW-2026-PURL',
          status: [
            {
              identifier: 'CVE-2024-12798',
              status: 'Affected',
              packages: [{ id: LOGBACK }],
            },
          ],
        },
      ],
    });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('remediated-available');
  });

  it('leaves rows clean when a node id cannot be resolved', () => {
    const summary = summaryWith({ nodeIdToPurl: new Map() });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('clean');
    expect(summary.findings[0].affectedPurls).toEqual([]);
  });

  it('does not call a build a fix when TPA still reports it as affected', () => {
    const summary = summaryWith({
      recommendations: {
        [LOGBACK]: [
          {
            package: LOGBACK_FIXED,
            vulnerabilities: [{ id: 'CVE-2026-10532', status: 'Affected' }],
          },
        ],
      },
    });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('no-remediated-build');
    expect(logback?.recommendedVersion).toBeUndefined();
    expect(logback?.advisoryFixedVersions).toEqual(['1.2.11.rhlw-00001']);
  });

  it('skips an affected candidate and takes the next clean build', () => {
    const summary = summaryWith({
      recommendations: {
        [LOGBACK]: [
          {
            package: LOGBACK_FIXED,
            vulnerabilities: [{ id: 'CVE-2026-10532', status: 'affected' }],
          },
          {
            package: 'pkg:maven/ch.qos.logback/logback-classic@1.5.0',
            vulnerabilities: [{ id: 'CVE-2026-10532', status: 'NotAffected' }],
          },
        ],
      },
    });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('remediated-available');
    expect(logback?.recommendedVersion).toBe('1.5.0');
  });

  it('marks unaffected packages clean even when recommendations are empty', () => {
    const summary = summaryWith();

    const jackson = summary.packages.find(pkg => pkg.purl === JACKSON);
    expect(jackson?.verdict).toBe('clean');
    expect(jackson?.recommendedVersion).toBeUndefined();
  });

  it('only reaches affected packages through the advisory status', () => {
    const summary = summaryWith({ advisories: [] });

    expect(summary.findings).toEqual([]);
    expect(summary.packages.every(pkg => pkg.verdict === 'clean')).toBe(true);
    expect(summary.signals.remediation.coveragePct).toBe(0);
  });

  it('sorts actionable packages first and reports SBOM freshness', () => {
    const summary = summaryWith();

    expect(summary.packages.map(pkg => pkg.verdict)).toEqual([
      'remediated-available',
      'clean',
    ]);
    expect(summary.signals.freshness.ageHours).toBe(3);
    expect(summary.sbom).toMatchObject({
      id: 'urn:uuid:demo',
      name: 'hello-world-app',
      packageCount: 2,
    });
  });
});
