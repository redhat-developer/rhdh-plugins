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
import { usePermission } from '@backstage/plugin-permission-react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  SecurityRemediationClientError,
  type SecurityRemediationCoverage,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { CoveragePage } from './CoveragePage';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

jest.mock('@backstage/plugin-permission-react', () => ({
  usePermission: jest.fn(),
}));

beforeEach(() => {
  (usePermission as jest.Mock).mockReturnValue({
    allowed: true,
    loading: false,
  });
});

const coverage: SecurityRemediationCoverage = {
  generatedAt: '2026-10-29T00:00:00Z',
  inventory: { sbomEntries: 5000, truncated: true },
  sources: [{ id: 'tpa', type: 'tpa', status: 'available' }],
  sourceSummary: {
    lastSbom: {
      id: 's1',
      name: 'hello-world-app',
      ingestedAt: '2026-10-29T00:00:00Z',
    },
    advisories: {
      total: 233,
      recent: 0,
      lastIngested: {
        identifier: 'RHLW-1',
        ingestedAt: '2026-10-29T00:00:00Z',
      },
      latestPublished: [
        {
          identifier: 'RHLW-1',
          publishedAt: '2026-10-28T00:00:00Z',
        },
      ],
    },
  },
  totals: {
    components: 8,
    byEcosystem: { maven: 2, pypi: 3 },
    connected: 2,
    ambiguous: 1,
    unbound: 1,
    notConnected: 1,
    brokenBinding: 1,
    unknownEcosystem: 2,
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
      entityRef: 'component:default/java-connected',
      name: 'java-connected',
      ecosystem: 'maven',
      state: 'connected',
      sbomId: 'confirmed-sbom',
    },
    {
      entityRef: 'component:default/java-app',
      name: 'java-app',
      ecosystem: 'maven',
      state: 'unbound',
      sbomId: 'java-sbom',
    },
    {
      entityRef: 'component:default/python-app',
      name: 'python-app',
      ecosystem: 'pypi',
      state: 'not-connected',
    },
    {
      entityRef: 'component:default/python-ambiguous',
      name: 'python-ambiguous',
      ecosystem: 'pypi',
      state: 'ambiguous',
      sbomId: 'candidate-sbom',
    },
    {
      entityRef: 'component:default/python-broken',
      name: 'python-broken',
      ecosystem: 'pypi',
      state: 'broken-binding',
    },
    {
      entityRef: 'component:default/other-app',
      name: 'other-app',
      ecosystem: 'unknown',
      state: 'connected',
      sbomId: 'other-sbom',
    },
    ...['docs-one', 'docs-two'].map(name => ({
      entityRef: `component:default/${name}`,
      name,
      ecosystem: 'unknown' as const,
      state: 'unknown-ecosystem' as const,
    })),
  ],
  orphans: [],
};

describe('CoveragePage', () => {
  it('withholds the percentage and warns when the SBOM inventory is incomplete', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => coverage),
    });

    render(<CoveragePage />);

    expect(await screen.findByText('Incomplete')).toBeInTheDocument();
    expect(
      screen.getByText('4 of 8 components have an SBOM'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        '2 confirmed · 2 need confirmation · 4 not covered · inventory incomplete',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('50%')).not.toBeInTheDocument();
    expect(screen.getByText('Last SBOM')).toBeInTheDocument();
    expect(screen.getByText('hello-world-app')).toBeInTheDocument();
    expect(screen.getByText('· 233 advisories')).toBeInTheDocument();
    expect(screen.getByText('Coverage may be incomplete')).toBeInTheDocument();
    expect(
      screen.getByText(/Only 5000 SBOM entries were checked/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'No SBOM carries a component label; name-only matches stay unconfirmed.',
      ),
    ).toBeInTheDocument();
  });

  it('shows confirmed coverage and filters each actionable metric', async () => {
    const getCoverage = jest.fn(async () => ({
      ...coverage,
      inventory: { sbomEntries: 8, truncated: false },
    }));
    (useApi as jest.Mock).mockReturnValue({ getCoverage });
    const user = userEvent.setup();
    render(<CoveragePage />);

    expect(await screen.findByText('50%')).toBeInTheDocument();
    expect(getCoverage).toHaveBeenCalledWith(true);
    expect(
      screen.getByText('4 of 8 components have an SBOM'),
    ).toBeInTheDocument();
    expect(screen.getByText('1 name-only · 1 ambiguous')).toBeInTheDocument();
    expect(
      screen.getByText('1 missing · 1 broken · 2 no ecosystem'),
    ).toBeInTheDocument();
    expect(screen.getByText('Unclassified components')).toBeInTheDocument();
    expect(screen.getByText('2 not covered')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Not covered 4' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Each component counts once, using its newest resolved SBOM. Unclaimed SBOMs are excluded.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('2 of 2')).toBeInTheDocument();
    expect(screen.getByText('1 of 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirmed 2' }));
    expect(screen.getByText('java-connected')).toBeInTheDocument();
    expect(screen.queryByText('java-app')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Show all components' }),
    );

    await user.click(screen.getByRole('button', { name: 'Review matches' }));
    expect(screen.getByText('java-app')).toBeInTheDocument();
    expect(screen.getByText('python-ambiguous')).toBeInTheDocument();
    expect(screen.queryByText('java-connected')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Show all components' }),
    );

    await user.click(screen.getByRole('button', { name: 'Review gaps' }));
    expect(screen.getByText('python-app')).toBeInTheDocument();
    expect(screen.getByText('python-broken')).toBeInTheDocument();
    expect(screen.queryByText('python-ambiguous')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Show all components' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Review unclassified' }),
    );
    expect(screen.getByText('other-app')).toBeInTheDocument();
    expect(screen.getByText('docs-one')).toBeInTheDocument();
    expect(screen.queryByText('java-app')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add metadata for other-app' }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Review unclassified' }),
    );
    expect(screen.getByText('java-app')).toBeInTheDocument();
  });

  it('keeps the headline, legend and not-covered breakdown in agreement', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 8, truncated: false },
      })),
    });
    const user = userEvent.setup();
    render(<CoveragePage />);

    expect(
      await screen.findByText('4 of 8 components have an SBOM'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('1 missing · 1 broken · 2 no ecosystem'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Not covered 4' }));

    expect(screen.getByText('python-app')).toBeInTheDocument();
    expect(screen.getByText('python-broken')).toBeInTheDocument();
    expect(screen.getByText('docs-one')).toBeInTheDocument();
    expect(screen.getByText('docs-two')).toBeInTheDocument();
    expect(screen.queryByText('java-connected')).not.toBeInTheDocument();
  });

  it('reports unclaimed SBOM risk in the evidence strip', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 8, truncated: false },
        totals: {
          ...coverage.totals,
          orphanSboms: 1,
          orphanRisk: {
            critical: 6,
            high: 16,
            medium: 15,
            low: 4,
            none: 0,
            unknown: 0,
          },
        },
        orphans: [
          {
            id: 'orphan-1',
            name: 'unclaimed-app',
            ingestedAt: '2026-10-29T00:00:00Z',
            packageCount: 12,
          },
        ],
      })),
    });
    render(<CoveragePage />);

    expect(await screen.findByText('unclaimed')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '6 critical' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '16 high' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '15 medium' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '4 low' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'View unclaimed' }),
    ).toBeInTheDocument();
  });

  it('paginates a large ecosystem list instead of growing the card', async () => {
    const byEcosystem = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [
        `eco${String(i).padStart(2, '0')}`,
        1,
      ]),
    );
    const rows = Object.keys(byEcosystem).map((ecosystem, i) => ({
      entityRef: `component:default/app-${i}`,
      name: `app-${i}`,
      ecosystem,
      state: 'connected' as const,
    }));
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 20, truncated: false },
        totals: {
          ...coverage.totals,
          components: 20,
          byEcosystem,
          connected: 20,
          matched: 20,
          unbound: 0,
          ambiguous: 0,
          notConnected: 0,
          brokenBinding: 0,
          unknownEcosystem: 0,
        },
        rows,
      })),
    });
    const user = userEvent.setup();
    render(<CoveragePage />);

    expect(await screen.findByText('20 ecosystems')).toBeInTheDocument();
    expect(screen.getByText('1 - 10 of 20')).toBeInTheDocument();
    await user.click(
      screen.getAllByRole('button', { name: 'Next table page' })[0],
    );
    expect(screen.getByText('11 - 20 of 20')).toBeInTheDocument();
  });

  it('shows a configuration state instead of 0% when the source is unavailable', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 0, truncated: false },
        sources: [
          {
            id: 'tpa',
            type: 'tpa',
            status: 'unavailable',
            error: 'TPA request failed: fetch failed',
          },
        ],
        totals: {
          ...coverage.totals,
          sboms: 0,
          documents: 0,
          matched: 0,
          connected: 0,
          unbound: 0,
          ambiguous: 0,
        },
        rows: [],
      })),
    });
    const user = userEvent.setup();
    render(<CoveragePage />);

    expect(await screen.findByText('Coverage unavailable')).toBeInTheDocument();
    expect(screen.getByText(/unknown — not 0%/)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Trustify/TPA — The connection could not be established. Check the base URL and that the service is running.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('0%')).not.toBeInTheDocument();
    expect(
      screen.queryByText(/components have an SBOM/),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'How to configure' }));
    expect(screen.getByText('Configure the SBOM source')).toBeInTheDocument();
    expect(
      screen.getByText(/baseUrl: \$\{SECURITY_REMEDIATION_TPA_URL\}/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Read the configuration guide' }),
    ).toHaveAttribute(
      'href',
      'https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/security-remediation/README.md#configuration',
    );
  });

  it('shows an ingestion state when the source has no SBOMs', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 0, truncated: false },
        totals: {
          ...coverage.totals,
          sboms: 0,
          documents: 0,
          labeledSboms: 0,
        },
      })),
    });
    render(<CoveragePage />);

    expect(
      await screen.findByText('No SBOMs have been ingested yet'),
    ).toBeInTheDocument();
    expect(screen.getByText(/8 catalog components/)).toBeInTheDocument();
    expect(
      screen.queryByText(/components have an SBOM/),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'How SBOMs reach coverage' }),
    ).toBeInTheDocument();
  });

  it('shows a backend state when coverage cannot be loaded', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => {
        throw new Error('503 Service Unavailable');
      }),
    });
    render(<CoveragePage />);

    expect(
      await screen.findByText('Security remediation backend unavailable'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/security-remediation.tpa may not be configured/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'How to configure' }),
    ).toBeInTheDocument();
  });

  it('asks for sign-in when the request requires a user token', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => {
        throw new SecurityRemediationClientError(
          'Sign-in required',
          'AUTH_REQUIRED',
          401,
        );
      }),
    });
    render(<CoveragePage />);

    expect(
      (await screen.findAllByText('Sign-in required')).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole('button', { name: 'How to configure' }),
    ).toBeNull();
  });

  it('keeps the last report when a refresh fails', async () => {
    const getCoverage = jest
      .fn()
      .mockResolvedValueOnce({
        ...coverage,
        inventory: { sbomEntries: 5000, truncated: false },
      })
      .mockRejectedValueOnce(new Error('network down'));
    (useApi as jest.Mock).mockReturnValue({ getCoverage });
    const user = userEvent.setup();
    render(<CoveragePage />);

    expect(
      await screen.findByText('4 of 8 components have an SBOM'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Refresh' }));

    expect(
      await screen.findByText('Could not refresh coverage'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('4 of 8 components have an SBOM'),
    ).toBeInTheDocument();
  });

  it('scrolls to and focuses the component table when a banner filter is applied', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 8, truncated: false },
      })),
    });
    const scrollIntoView = jest.fn();
    const original = (Element.prototype as { scrollIntoView?: () => void })
      .scrollIntoView;
    (Element.prototype as { scrollIntoView?: () => void }).scrollIntoView =
      scrollIntoView;
    const user = userEvent.setup();

    try {
      render(<CoveragePage />);
      expect(
        await screen.findByText('4 of 8 components have an SBOM'),
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Not covered 4' }));

      expect(scrollIntoView).toHaveBeenCalled();
      expect(document.activeElement).toHaveAttribute(
        'aria-label',
        'Components',
      );
    } finally {
      if (original) {
        (Element.prototype as { scrollIntoView?: () => void }).scrollIntoView =
          original;
      } else {
        delete (Element.prototype as { scrollIntoView?: () => void })
          .scrollIntoView;
      }
    }
  });

  it('shows N/A when the catalog has no components', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => ({
        ...coverage,
        inventory: { sbomEntries: 1, truncated: false },
        totals: {
          ...coverage.totals,
          components: 0,
          byEcosystem: {},
          connected: 0,
          ambiguous: 0,
          unbound: 0,
          notConnected: 0,
          brokenBinding: 0,
          unknownEcosystem: 0,
          orphanSboms: 0,
        },
        rows: [],
      })),
    });
    render(<CoveragePage />);

    expect(await screen.findByText('N/A')).toBeInTheDocument();
    expect(
      screen.getByText('No components in the catalog'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmed 0' })).toBeNull();
  });

  it('shows a no-access state when the read permission is denied', async () => {
    const getCoverage = jest.fn();
    (useApi as jest.Mock).mockReturnValue({ getCoverage });
    (usePermission as jest.Mock).mockReturnValue({
      allowed: false,
      loading: false,
    });

    render(<CoveragePage />);

    expect(
      await screen.findByText('No access to SBOM data'),
    ).toBeInTheDocument();
    expect(getCoverage).not.toHaveBeenCalled();
  });

  it('offers a reset in the component table when a metric filter is active', async () => {
    const getCoverage = jest.fn(async () => ({
      ...coverage,
      inventory: { sbomEntries: 8, truncated: false },
    }));
    (useApi as jest.Mock).mockReturnValue({ getCoverage });
    const user = userEvent.setup();
    render(<CoveragePage />);

    await user.click(
      await screen.findByRole('button', { name: 'Not covered 4' }),
    );

    expect(screen.getByText('Showing not covered')).toBeInTheDocument();
    expect(screen.queryByText('java-connected')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear filter' }));

    expect(screen.queryByText('Showing not covered')).not.toBeInTheDocument();
    expect(screen.getByText('java-connected')).toBeInTheDocument();
  });
});
