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

import { buildCoverage, detectEcosystem, purlParts } from './coverage';
import type { SbomRecord } from './providers/types';

function component(
  name: string,
  options: {
    tags?: string[];
    annotations?: Record<string, string>;
    title?: string;
    type?: string;
  } = {},
): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name,
      title: options.title,
      tags: options.tags ?? [],
      annotations: options.annotations ?? {},
    },
    spec: {
      type: options.type ?? 'service',
      lifecycle: 'production',
      owner: 'guests',
    },
  } as Entity;
}

function sbom(id: string, overrides: Partial<SbomRecord> = {}): SbomRecord {
  return {
    id,
    name: 'app',
    documentId: `urn:uuid:${id}`,
    ingestedAt: '2026-10-01T00:00:00Z',
    packageCount: 3,
    ...overrides,
  };
}

describe('cross-ecosystem roots', () => {
  const componentPurl = 'security-remediation.io/component-purl';

  it('does not bind an npm SBOM to a PyPI component with the same name', () => {
    const entity = component('requests', {
      annotations: { [componentPurl]: 'pkg:pypi/requests@2.31.0' },
    });

    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('npm-requests', {
          describedBy: [
            {
              name: 'requests',
              purl: 'pkg:npm/requests@2.88.2',
            },
          ],
        }),
      ],
    });

    expect(coverage.rows[0].state).toBe('not-connected');
    expect(coverage.orphans).toHaveLength(1);
  });

  it('binds the SBOM whose root purl matches ecosystem, namespace and name', () => {
    const entity = component('requests', {
      annotations: { [componentPurl]: 'pkg:pypi/requests@2.31.0' },
    });

    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('npm-requests', {
          describedBy: [{ name: 'requests', purl: 'pkg:npm/requests@2.88.2' }],
        }),
        sbom('pypi-requests', {
          describedBy: [
            {
              name: 'requests',
              purl: 'pkg:pypi/requests@2.31.0',
            },
          ],
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      sbomId: 'pypi-requests',
    });
  });

  it('keeps scoped npm packages distinct by namespace', () => {
    const entity = component('core', {
      annotations: {
        [componentPurl]: 'pkg:npm/%40backstage/core@1.2.3',
      },
    });

    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('scoped', {
          describedBy: [
            {
              name: 'core',
              purl: 'pkg:npm/%40backstage/core@1.2.3',
            },
          ],
        }),
        sbom('unscoped', {
          describedBy: [{ name: 'core', purl: 'pkg:npm/core@1.0.0' }],
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      sbomId: 'scoped',
    });
  });
});

describe('detectEcosystem', () => {
  it('reads an explicit annotation first', () => {
    const entity = component('svc', {
      tags: ['python'],
      annotations: { 'security-remediation.io/ecosystem': 'maven' },
    });
    expect(detectEcosystem(entity)).toBe('maven');
  });

  it('falls back to a component purl', () => {
    expect(
      detectEcosystem(
        component('svc', {
          annotations: {
            'security-remediation.io/component-purl':
              'pkg:pypi/requests@2.31.0',
          },
        }),
      ),
    ).toBe('pypi');
  });

  it('falls back to tags', () => {
    expect(detectEcosystem(component('svc', { tags: ['Java'] }))).toBe('maven');
    expect(detectEcosystem(component('svc', { tags: ['poetry'] }))).toBe(
      'pypi',
    );
  });

  it('maps common language tags to their purl type', () => {
    expect(detectEcosystem(component('svc', { tags: ['nodejs'] }))).toBe('npm');
  });

  it('recognizes any ecosystem from a component purl', () => {
    expect(
      detectEcosystem(
        component('svc', {
          annotations: {
            'security-remediation.io/component-purl':
              'pkg:npm/%40acme/app@1.0.0',
          },
        }),
      ),
    ).toBe('npm');
  });

  it('returns unknown without a signal', () => {
    expect(detectEcosystem(component('svc', { tags: ['backend'] }))).toBe(
      'unknown',
    );
  });
});

describe('purlParts', () => {
  it('splits a maven purl', () => {
    expect(
      purlParts('pkg:maven/ch.qos.logback/logback-classic@1.2.11'),
    ).toEqual({ group: 'ch.qos.logback', name: 'logback-classic' });
  });

  it('splits a pypi purl', () => {
    expect(purlParts('pkg:pypi/requests@2.31.0')).toEqual({
      group: undefined,
      name: 'requests',
    });
  });
});

describe('buildCoverage', () => {
  it('marks an annotated component connected', () => {
    const entity = component('hello-world-app', {
      tags: ['java'],
      annotations: {
        'security-remediation.io/sbom-document-id': 'urn:uuid:s1',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [sbom('s1')],
    });

    expect(coverage.rows[0]).toMatchObject({
      name: 'hello-world-app',
      ecosystem: 'maven',
      state: 'connected',
      binding: 'annotation',
      sbomId: 's1',
    });
    expect(coverage.orphans).toEqual([]);
  });

  it('ignores the removed ingest id annotation', () => {
    const entity = component('hello-world-app', {
      tags: ['java'],
      annotations: { 'security-remediation.io/sbom-id': 's1' },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [sbom('s1')],
    });

    expect(coverage.rows[0].state).toBe('not-connected');
  });

  it('prefers an SBOM label over a pin', () => {
    const entity = component('hello-world-app', {
      tags: ['java'],
      annotations: {
        'security-remediation.io/sbom-document-id': 'urn:uuid:pin',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('label-sbom', {
          documentId: 'urn:uuid:label',
          labels: { 'labels.component': 'component:default/hello-world-app' },
        }),
        sbom('pin-sbom', { documentId: 'urn:uuid:pin', name: 'other' }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      binding: 'label',
      sbomId: 'label-sbom',
    });
  });

  it('prefers a component purl over a pin', () => {
    const entity = component('hello-world-app', {
      annotations: {
        'security-remediation.io/component-purl':
          'pkg:maven/com.redhat.lightwell.demo/hello-world-app@1.0.0',
        'security-remediation.io/sbom-document-id': 'urn:uuid:pin',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('purl-sbom', {
          documentId: 'urn:uuid:purl',
          describedBy: [
            {
              name: 'hello-world-app',
              group: 'com.redhat.lightwell.demo',
              version: '1.0.0',
            },
          ],
        }),
        sbom('pin-sbom', { documentId: 'urn:uuid:pin', name: 'other' }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      binding: 'purl',
      sbomId: 'purl-sbom',
    });
  });

  it('uses a pin before a name-only match', () => {
    const entity = component('hello-world-app', {
      tags: ['java'],
      annotations: {
        'security-remediation.io/sbom-document-id': 'urn:uuid:pin',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('name-sbom', {
          documentId: 'urn:uuid:name',
          name: 'hello-world-app',
        }),
        sbom('pin-sbom', { documentId: 'urn:uuid:pin', name: 'other' }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      binding: 'annotation',
      sbomId: 'pin-sbom',
    });
  });

  it('reports a broken binding when the annotated SBOM is missing', () => {
    const entity = component('hello-world-app', {
      tags: ['java'],
      annotations: {
        'security-remediation.io/sbom-document-id': 'urn:uuid:missing',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [sbom('s1')],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'broken-binding',
      binding: 'annotation',
    });
    expect(coverage.rows[0].reason).toContain('urn:uuid:missing');
    expect(coverage.totals.orphanSboms).toBe(1);
  });

  it('resolves a label match to the newest build', () => {
    const entity = component('hello-world-app', { tags: ['java'] });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('old', {
          labels: { 'labels.component': 'component:default/hello-world-app' },
          ingestedAt: '2026-10-01T00:00:00Z',
        }),
        sbom('new', {
          labels: { 'labels.component': 'component:default/hello-world-app' },
          ingestedAt: '2026-10-20T00:00:00Z',
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      binding: 'label',
      confidence: 'high',
      sbomId: 'new',
      sbomCount: 2,
    });
    expect(coverage.orphans).toEqual([]);
  });

  it('matches a component purl against the SBOM root', () => {
    const entity = component('hello-world-app', {
      annotations: {
        'security-remediation.io/component-purl':
          'pkg:maven/com.redhat.lightwell.demo/hello-world-app@1.0.0',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('s1', {
          describedBy: [
            {
              name: 'hello-world-app',
              group: 'com.redhat.lightwell.demo',
              version: '1.0.0',
            },
          ],
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      ecosystem: 'maven',
      state: 'connected',
      binding: 'purl',
      confidence: 'high',
    });
  });

  it('treats a root-name match as unconfirmed', () => {
    const coverage = buildCoverage({
      components: [component('hello-world-app', { tags: ['java'] })],
      sboms: [
        sbom('s1', {
          name: 'scan-output',
          describedBy: [{ name: 'hello-world-app' }],
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'unbound',
      binding: 'root-name',
      confidence: 'low',
    });
    expect(coverage.rows[0].reason).toContain(
      'security-remediation.io/component-purl',
    );
  });

  it('reports ambiguous bindings when several roots match', () => {
    const coverage = buildCoverage({
      components: [component('monorepo', { tags: ['java'] })],
      sboms: [
        sbom('a', {
          labels: { 'labels.component': 'component:default/monorepo' },
          describedBy: [{ name: 'service-a', group: 'com.acme' }],
        }),
        sbom('b', {
          labels: { 'labels.component': 'component:default/monorepo' },
          describedBy: [{ name: 'service-b', group: 'com.acme' }],
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'ambiguous',
      binding: 'label',
      sbomCount: 2,
    });
    expect(coverage.rows[0].reason).toContain('2 different root components');
    expect(coverage.totals.ambiguous).toBe(1);
  });

  it('prefers the root that matches the component name', () => {
    const coverage = buildCoverage({
      components: [component('service-a', { tags: ['java'] })],
      sboms: [
        sbom('matching', {
          labels: { 'labels.component': 'component:default/service-a' },
          describedBy: [{ name: 'service-a', group: 'com.acme' }],
          ingestedAt: '2026-10-01T00:00:00Z',
        }),
        sbom('other', {
          labels: { 'labels.component': 'component:default/service-a' },
          describedBy: [{ name: 'service-b', group: 'com.acme' }],
          ingestedAt: '2026-10-20T00:00:00Z',
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      sbomId: 'matching',
    });
  });

  it('does not orphan older ingests of a pinned document', () => {
    const coverage = buildCoverage({
      components: [
        component('hello-world-app', {
          tags: ['java'],
          annotations: {
            'security-remediation.io/sbom-document-id': 'urn:uuid:s1',
          },
        }),
      ],
      sboms: [sbom('s1'), sbom('s1-reupload', { documentId: 'urn:uuid:s1' })],
    });

    expect(coverage.rows[0].state).toBe('connected');
    expect(coverage.orphans).toEqual([]);
  });

  it('pins the newest ingest of an annotated document', () => {
    const coverage = buildCoverage({
      components: [
        component('hello-world-app', {
          tags: ['java'],
          annotations: {
            'security-remediation.io/sbom-document-id': 'urn:uuid:shared',
          },
        }),
      ],
      sboms: [
        sbom('newer', {
          documentId: 'urn:uuid:shared',
          ingestedAt: '2026-10-20T00:00:00Z',
        }),
        sbom('older', {
          documentId: 'urn:uuid:shared',
          ingestedAt: '2026-10-01T00:00:00Z',
        }),
      ],
    });

    expect(coverage.rows[0]).toMatchObject({
      state: 'connected',
      binding: 'annotation',
      sbomId: 'newer',
    });
    expect(coverage.orphans).toEqual([]);
  });

  it('reports not connected when nothing matches', () => {
    const coverage = buildCoverage({
      components: [component('hello-world-app', { tags: ['java'] })],
      sboms: [sbom('s1', { name: 'something-else' })],
    });

    expect(coverage.rows[0].state).toBe('not-connected');
    expect(coverage.totals.notConnected).toBe(1);
  });

  it('reports unknown ecosystem when the component has no signal', () => {
    const coverage = buildCoverage({
      components: [component('docs-site', { tags: ['docs'] })],
      sboms: [],
    });

    expect(coverage.rows[0].state).toBe('unknown-ecosystem');
    expect(coverage.totals.unknownEcosystem).toBe(1);
  });

  it('counts any ecosystem in the per-ecosystem totals', () => {
    const coverage = buildCoverage({
      components: [
        component('web-app', {
          tags: ['nodejs'],
          annotations: {
            'security-remediation.io/sbom-document-id': 'urn:uuid:s1',
          },
        }),
        component('go-api', { tags: ['go'] }),
      ],
      sboms: [sbom('s1')],
    });

    expect(
      coverage.rows
        .map(row => row.ecosystem)
        .sort((a, b) => a.localeCompare(b)),
    ).toEqual(['go', 'npm']);
    expect(coverage.totals.byEcosystem).toEqual({ npm: 1, go: 1 });
    expect(coverage.totals.connected).toBe(1);
  });

  it('carries SBOM risk and package count onto matched rows', () => {
    const entity = component('hello-world-app', {
      tags: ['java'],
      annotations: {
        'security-remediation.io/sbom-document-id': 'urn:uuid:s1',
      },
    });
    const coverage = buildCoverage({
      components: [entity],
      sboms: [
        sbom('s1', {
          packageCount: 5,
          advisories: { critical: 2, high: 1, medium: 3 },
        }),
      ],
    });

    expect(coverage.rows[0].risk).toEqual({
      critical: 2,
      high: 1,
      medium: 3,
      low: 0,
      none: 0,
      unknown: 0,
    });
    expect(coverage.rows[0].sbomPackageCount).toBe(5);
    expect(coverage.totals.matched).toBe(1);
    expect(coverage.totals.risk).toMatchObject({ critical: 2, high: 1 });
  });

  it('collapses orphan re-ingests and ranks them by risk', () => {
    const coverage = buildCoverage({
      components: [],
      sboms: [
        sbom('orphan-a', {
          name: 'orphan-a',
          documentId: 'urn:uuid:orphan-a',
          advisories: { high: 1 },
        }),
        sbom('orphan-a', {
          name: 'orphan-a',
          documentId: 'urn:uuid:orphan-a',
          ingestedAt: '2026-10-20T00:00:00Z',
          advisories: { high: 2 },
        }),
        sbom('orphan-b', {
          name: 'orphan-b',
          documentId: 'urn:uuid:orphan-b',
          advisories: { critical: 4 },
        }),
      ],
    });

    expect(coverage.orphans).toHaveLength(2);
    expect(coverage.orphans[0]).toMatchObject({
      name: 'orphan-b',
      risk: expect.objectContaining({ critical: 4 }),
    });
    expect(coverage.orphans[1]).toMatchObject({
      name: 'orphan-a',
      builds: 2,
      ingestedAt: '2026-10-20T00:00:00Z',
    });
    expect(coverage.totals.orphanRisk).toMatchObject({
      critical: 4,
      high: 2,
    });
  });

  it('reports label health from the inventory', () => {
    const coverage = buildCoverage({
      components: [],
      sboms: [
        sbom('s1', {
          labels: { component: 'component:default/hello-world-app' },
        }),
        sbom('s2', { labels: { type: 'cyclonedx' } }),
      ],
    });

    expect(coverage.labelKeys).toEqual(['component', 'type']);
    expect(coverage.totals.labeledSboms).toBe(1);
    expect(coverage.totals.sboms).toBe(2);
    expect(coverage.totals.documents).toBe(2);
  });

  it('surfaces orphan SBOMs and totals', () => {
    const coverage = buildCoverage({
      components: [
        component('java-app', {
          tags: ['java'],
          annotations: {
            'security-remediation.io/sbom-document-id': 'urn:uuid:s1',
          },
        }),
        component('python-app', { tags: ['python'] }),
      ],
      sboms: [sbom('s1'), sbom('orphan', { name: 'unclaimed' })],
    });

    expect(coverage.totals).toMatchObject({
      components: 2,
      byEcosystem: { maven: 1, pypi: 1 },
      connected: 1,
      notConnected: 1,
      orphanSboms: 1,
    });
    expect(coverage.orphans.map(item => item.id)).toEqual(['orphan']);
  });
});
