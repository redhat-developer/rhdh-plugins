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
import { render, screen } from '@testing-library/react';
import type { SecurityRemediationCoverage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { SecurityRemediationAdvisoriesWidget } from './SecurityRemediationAdvisoriesWidget';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

const risk = { critical: 0, high: 0, medium: 0, low: 0, none: 0, unknown: 0 };

const coverage: SecurityRemediationCoverage = {
  generatedAt: '2026-10-29T00:00:00Z',
  sources: [{ id: 'tpa', type: 'tpa', status: 'available' }],
  sourceSummary: {
    advisories: {
      total: 233,
      recent: 3,
      latestPublished: [
        {
          identifier: 'RHLW-1',
          title: 'Advisory one',
          publishedAt: '2026-10-28T00:00:00Z',
          url: 'http://tpa/advisories/abc',
        },
      ],
    },
  },
  totals: {
    components: 0,
    byEcosystem: {},
    matched: 0,
    connected: 0,
    ambiguous: 0,
    unbound: 0,
    notConnected: 0,
    brokenBinding: 0,
    unknownEcosystem: 0,
    orphanSboms: 0,
    sboms: 0,
    documents: 0,
    labeledSboms: 0,
    risk,
    orphanRisk: risk,
  },
  rows: [],
  orphans: [],
};

describe('SecurityRemediationAdvisoriesWidget', () => {
  it('shows new advisories and links the latest ones', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getCoverage: jest.fn(async () => coverage),
    });

    render(<SecurityRemediationAdvisoriesWidget />);

    expect(await screen.findByText('New advisories (7d)')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('233 advisories in source')).toBeInTheDocument();
    expect(
      screen.getByText('3 advisories published in the last 7 days.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'RHLW-1' })).toHaveAttribute(
      'href',
      'http://tpa/advisories/abc',
    );
    expect(screen.getByRole('link', { name: 'RHLW-1' })).toHaveAttribute(
      'target',
      '_blank',
    );
  });
});
