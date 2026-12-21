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
import type { TpaSourceConfig } from '../../config';
import { StaticTokenProvider } from '../../credentials';
import { buildCoverage } from '../../coverage';
import { TpaSbomSource } from './TpaSbomSource';
import { createMockTpaClient, isMockTpaEnabled } from './mockTpaClient';

const config: TpaSourceConfig = {
  id: 'tpa',
  type: 'tpa',
  baseUrl: 'mock://tpa',
  timeoutMs: 1_000,
  credentials: { type: 'none' },
};

function createSource() {
  const client = createMockTpaClient();
  return new TpaSbomSource({
    config,
    tokens: new StaticTokenProvider(undefined),
    createTpaClient: () => client,
  });
}

describe('isMockTpaEnabled', () => {
  it('requires the flag and a non-production process', () => {
    expect(
      isMockTpaEnabled({
        SECURITY_REMEDIATION_MOCK_TPA: 'true',
        NODE_ENV: 'development',
      } as NodeJS.ProcessEnv),
    ).toBe(true);
    expect(
      isMockTpaEnabled({
        SECURITY_REMEDIATION_MOCK_TPA: 'true',
        NODE_ENV: 'production',
      } as NodeJS.ProcessEnv),
    ).toBe(false);
    expect(isMockTpaEnabled({} as NodeJS.ProcessEnv)).toBe(false);
  });
});

describe('mock TPA data', () => {
  it('serves a confirmed, a name-only and an unclaimed SBOM', async () => {
    const client = createMockTpaClient();
    const inventory = await client.listSbomInventory();

    expect(inventory.truncated).toBe(false);
    expect(inventory.items.map(item => item.name)).toEqual([
      'hello-world-app',
      'security-remediation-python-demo',
      'example-website',
      'unclaimed-batch-worker',
    ]);
    expect(inventory.items[0].labels).toEqual({
      component: 'component:default/hello-world-app',
    });
  });

  it('builds findings and a remediation path for the Java demo', async () => {
    const source = createSource();
    const summary = await source.getSummary(
      'component:default/hello-world-app',
      'urn:uuid:hello-world',
    );

    expect(summary.findings).toHaveLength(3);
    expect(summary.findings.map(finding => finding.severity)).toEqual(
      expect.arrayContaining(['critical', 'high', 'low']),
    );
    expect(summary.signals.findings.critical).toBe(1);
    expect(summary.signals.findings.high).toBe(1);
    expect(summary.signals.findings.low).toBe(1);
    expect(summary.signals.packages).toBe(2);
    expect(summary.remediation.enabled).toBe(false);
  });

  it('accepts an uploaded SBOM and resolves it for the session', async () => {
    const source = createSource();
    const uploaded = await source.uploadSbom(
      { metadata: { component: { name: 'manual-upload' } } },
      'cyclonedx',
    );

    const summary = await source.getSummary(
      'component:default/manual-upload',
      uploaded.id,
    );
    expect(summary.sbom.name).toBe('manual-upload');
    expect(summary.findings).toEqual([]);
  });

  it('produces connected, name-only and orphan coverage rows', async () => {
    const source = createSource();
    const inventory = await source.listSbomInventory();
    const components = [
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: {
          name: 'hello-world-app',
          annotations: { 'security-remediation.io/ecosystem': 'maven' },
        },
        spec: { type: 'service' },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: {
          name: 'security-remediation-python-demo',
          annotations: {
            'security-remediation.io/ecosystem': 'pypi',
            'security-remediation.io/component-purl':
              'pkg:pypi/security-remediation-python-demo@0.1.0',
          },
        },
        spec: { type: 'service' },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: {
          name: 'example-website',
          annotations: { 'security-remediation.io/ecosystem': 'pypi' },
        },
        spec: { type: 'website' },
      },
    ] as Entity[];

    const coverage = buildCoverage({
      components,
      sboms: inventory.items,
      provider: 'tpa',
      sources: [{ id: 'tpa', type: 'tpa', status: 'available' }],
    });

    expect(
      Object.fromEntries(coverage.rows.map(row => [row.name, row.state])),
    ).toEqual({
      'hello-world-app': 'connected',
      'security-remediation-python-demo': 'connected',
      'example-website': 'unbound',
    });
    expect(
      coverage.rows.find(row => row.name === 'hello-world-app')?.risk,
    ).toMatchObject({ critical: 1, high: 1, low: 1 });
    expect(coverage.orphans.map(orphan => orphan.name)).toEqual([
      'unclaimed-batch-worker',
    ]);
    expect(coverage.orphans[0].risk?.critical).toBe(1);
  });
});
