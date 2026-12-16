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

import { buildSummary } from '../sbomsource/tpa/mappers';
import type { TpaAdvisory, TpaPackage } from '../sbomsource/tpa/tpaTypes';
import { applyRemediationFacts, withRemediationError } from './remediation';

const LOGBACK = 'pkg:maven/ch.qos.logback/logback-classic@1.2.11';

const packages: TpaPackage[] = [
  {
    name: 'logback-classic',
    version: '1.2.11',
    group: 'ch.qos.logback',
    purl: [{ purl: LOGBACK }],
  },
];

const advisories: TpaAdvisory[] = [
  {
    identifier: 'RHLW-2026-36bdda9f7ce1c5cb',
    status: [
      {
        identifier: 'CVE-2024-12798',
        status: 'Affected',
        scores: [{ severity: 'high' }],
        fixed_versions: [],
        packages: [{ id: LOGBACK }],
      },
    ],
  },
];

function baseSummary() {
  return buildSummary({
    entityRef: 'component:default/hello-world-app',
    sbom: { id: 'urn:uuid:demo', ingested: '2026-10-23T09:00:00.000Z' },
    packages,
    advisories,
    recommendations: {},
  });
}

describe('applyRemediationFacts', () => {
  it('upgrades "no remediated build" when the provider publishes a build', () => {
    const summary = applyRemediationFacts(baseSummary(), {
      provider: 'lightwell',
      facts: {
        'pkg:maven/ch.qos.logback/logback-classic': {
          securityLevel: 'remediated',
          repository: 'https://packages.redhat.com/lightwell/java',
          builds: ['1.2.12.rhlw-00005', '1.2.11.rhlw-00001'],
        },
      },
    });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback).toMatchObject({
      verdict: 'remediated-available',
      recommendedVersion: '1.2.11.rhlw-00001',
      remediation: {
        provider: 'lightwell',
        builds: ['1.2.11.rhlw-00001', '1.2.12.rhlw-00005'],
      },
    });
    expect(summary.signals.remediation).toEqual({
      actionable: 1,
      unavailable: 0,
      coveragePct: 100,
    });
    expect(summary.remediation).toEqual({
      provider: 'lightwell',
      enabled: true,
    });
  });

  it('keeps the verdict when the provider has facts but no builds', () => {
    const summary = applyRemediationFacts(baseSummary(), {
      provider: 'lightwell',
      facts: {
        'pkg:maven/ch.qos.logback/logback-classic': {
          securityLevel: 'remediated',
          repository: 'https://repo.redhat.com/lightwell',
        },
      },
    });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.verdict).toBe('no-remediated-build');
    expect(logback?.recommendedVersion).toBeUndefined();
    expect(logback?.remediation).toEqual({
      provider: 'lightwell',
      securityLevel: 'remediated',
      repository: 'https://repo.redhat.com/lightwell',
      builds: [],
    });
    expect(summary.signals.remediation.coveragePct).toBe(0);
  });

  it('recommends an in-place swap over a newer release line', () => {
    const summary = applyRemediationFacts(baseSummary(), {
      provider: 'lightwell',
      facts: {
        'pkg:maven/ch.qos.logback/logback-classic': {
          securityLevel: 'remediated',
          repository: 'lightwell/java/remediated',
          builds: [
            '1.6.1.rhlw-00003',
            '1.5.18.rhlw-00003',
            '1.2.12.rhlw-00005',
            '1.2.11.rhlw-00001',
          ],
        },
      },
    });

    const logback = summary.packages.find(pkg => pkg.purl === LOGBACK);
    expect(logback?.recommendedVersion).toBe('1.2.11.rhlw-00001');
    expect(logback?.remediation?.builds).toEqual([
      '1.2.11.rhlw-00001',
      '1.2.12.rhlw-00005',
      '1.5.18.rhlw-00003',
      '1.6.1.rhlw-00003',
    ]);
  });
});

describe('withRemediationError', () => {
  it('records a degraded provider without touching findings', () => {
    const base = baseSummary();
    const summary = withRemediationError(base, 'lightwell', 'auth-expired');

    expect(summary.remediation).toEqual({
      provider: 'lightwell',
      enabled: true,
      error: 'auth-expired',
    });
    expect(summary.packages).toEqual(base.packages);
    expect(summary.findings).toEqual(base.findings);
  });
});
