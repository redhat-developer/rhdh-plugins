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

import { useApi } from '@backstage/core-plugin-api';
import { render, screen, within } from '@testing-library/react';
import type {
  SecurityRemediationCoverage,
  SecurityRemediationFinding,
  SecurityRemediationSummary,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { SecurityRemediationHomeWidget } from './SecurityRemediationHomeWidget';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

const coverage: SecurityRemediationCoverage = {
  generatedAt: '2026-10-29T00:00:00Z',
  inventory: { sbomEntries: 5, truncated: false },
  sources: [],
  sourceSummary: {
    lastSbom: {
      id: 'sbom-b',
      name: 'service-b',
      ingestedAt: '2026-10-29T09:00:00Z',
    },
    advisories: {
      total: 233,
      recent: 0,
      lastIngested: {
        identifier: 'RHLW-last',
        ingestedAt: '2026-10-29T09:00:00Z',
      },
      latestPublished: [
        {
          identifier: 'RHLW-1',
          title: 'Lightwell Security Advisory: demo',
          publishedAt: '2026-10-28T00:00:00Z',
        },
      ],
    },
  },
  totals: {
    components: 5,
    byEcosystem: { maven: 3, pypi: 1 },
    connected: 2,
    ambiguous: 0,
    unbound: 1,
    notConnected: 1,
    brokenBinding: 0,
    unknownEcosystem: 1,
    orphanSboms: 0,
    matched: 4,
    sboms: 4,
    documents: 3,
    labeledSboms: 0,
    risk: { critical: 0, high: 0, medium: 0, low: 0, none: 0, unknown: 0 },
    orphanRisk: {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      none: 0,
      unknown: 0,
    },
  },
  rows: [
    {
      entityRef: 'component:default/service-a',
      name: 'service-a',
      ecosystem: 'maven',
      state: 'connected',
      sbomId: 'sbom-a',
      sbomIngestedAt: '2026-10-28T09:00:00Z',
    },
    {
      entityRef: 'component:default/service-b',
      name: 'service-b',
      ecosystem: 'pypi',
      state: 'connected',
      sbomId: 'sbom-b',
      sbomIngestedAt: '2026-10-29T09:00:00Z',
    },
    {
      entityRef: 'component:default/unbound',
      name: 'unbound',
      ecosystem: 'maven',
      state: 'unbound',
      sbomId: 'unconfirmed-sbom',
    },
    {
      entityRef: 'component:default/missing',
      name: 'missing',
      ecosystem: 'maven',
      state: 'not-connected',
    },
    {
      entityRef: 'component:default/unknown',
      name: 'unknown',
      ecosystem: 'unknown',
      state: 'unknown-ecosystem',
    },
  ],
  orphans: [],
};

function finding(
  severity: SecurityRemediationFinding['severity'],
): SecurityRemediationFinding {
  return {
    advisoryId: 'RHLW-1',
    cve: `CVE-${severity}`,
    severity,
    status: 'Affected',
    fixedVersions: [],
    affectedPurls: [],
  };
}

function summary(
  findings: SecurityRemediationFinding[],
): SecurityRemediationSummary {
  return {
    entityRef: 'component:default/service-a',
    sbom: { id: 'sbom-a', packageCount: 1 },
    signals: {
      packages: 1,
      findings: {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        none: 0,
        unknown: 0,
      },
      remediation: { actionable: 0, unavailable: 0, coveragePct: 0 },
      freshness: { ageHours: 1 },
      runtime: { state: 'not-configured' },
    },
    findings,
    packages: [],
    remediation: { enabled: false },
  };
}

describe('SecurityRemediationHomeWidget', () => {
  it('shows confirmed connections and findings only for recent confirmed components', async () => {
    const getSummary = jest.fn(async (entityRef: string) =>
      entityRef.endsWith('service-a')
        ? summary([finding('critical'), finding('medium')])
        : summary([finding('high')]),
    );
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => coverage),
      getSummary,
    });

    render(<SecurityRemediationHomeWidget />);

    expect(await screen.findByText('4 / 5')).toBeInTheDocument();
    expect(screen.getByText('2 confirmed · 2 to confirm')).toBeInTheDocument();
    expect(screen.queryByText('Needs verification')).not.toBeInTheDocument();
    expect(screen.queryByText('Missing or broken')).not.toBeInTheDocument();
    expect(
      screen.getByText('In 2 most recent confirmed SBOMs'),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByText('High / critical findings').parentElement!,
      ).getByText('2'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'service-b' })).toHaveAttribute(
      'href',
      '/catalog/default/component/service-b/security-remediation',
    );
    expect(getSummary).toHaveBeenCalledTimes(2);
    expect(getSummary).not.toHaveBeenCalledWith(
      'component:default/unbound',
      'unconfirmed-sbom',
    );
  });

  it('does not report zero findings when one recent summary fails', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 5000, truncated: true },
      })),
      getSummary: jest.fn(async (entityRef: string) => {
        if (entityRef.endsWith('service-b')) {
          throw new Error('SBOM source unavailable');
        }
        return summary([]);
      }),
    });

    render(<SecurityRemediationHomeWidget />);

    expect(
      await screen.findByText('Some findings could not be loaded'),
    ).toBeInTheDocument();
    expect(screen.getByText('SBOM inventory incomplete')).toBeInTheDocument();
    expect(screen.getByText('Findings unavailable')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('shows a source state instead of zero metrics when TPA is unavailable', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        totals: { ...coverage.totals, sboms: 0, documents: 0 },
        sources: [
          {
            id: 'tpa',
            type: 'tpa',
            status: 'unavailable',
            error: 'connect ECONNREFUSED',
          },
        ],
      })),
      getSummary: jest.fn(),
    });

    render(<SecurityRemediationHomeWidget />);

    expect(
      await screen.findByText('SBOM source unavailable'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View coverage' })).toHaveAttribute(
      'href',
      '/security-remediation/coverage',
    );
    expect(screen.queryByText('SBOM coverage')).not.toBeInTheDocument();
  });

  it('shows an ingestion state when the source has no SBOMs', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        totals: { ...coverage.totals, sboms: 0, documents: 0 },
        sources: [{ id: 'tpa', type: 'tpa', status: 'available' }],
      })),
      getSummary: jest.fn(),
    });

    render(<SecurityRemediationHomeWidget />);

    expect(
      await screen.findByText('No SBOMs ingested yet'),
    ).toBeInTheDocument();
    expect(screen.queryByText('SBOM coverage')).not.toBeInTheDocument();
  });

  it('shows no vulnerability result when nothing is connected', async () => {
    const getSummary = jest.fn();
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({ ...coverage, rows: [] })),
      getSummary,
    });

    render(<SecurityRemediationHomeWidget />);

    expect(
      await screen.findByText('No confirmed SBOMs to inspect'),
    ).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(getSummary).not.toHaveBeenCalled();
  });
});
