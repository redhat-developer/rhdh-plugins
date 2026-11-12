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
import { render, screen } from '@testing-library/react';
import type { SecurityRemediationSignals } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { SignalCards } from './SignalCards';

const signals: SecurityRemediationSignals = {
  packages: 6,
  findings: { critical: 1, high: 2, medium: 0, low: 1, none: 0, unknown: 0 },
  remediation: { actionable: 1, unavailable: 1, coveragePct: 50 },
  freshness: { ageHours: 3 },
  runtime: { state: 'not-configured' },
};

describe('SignalCards', () => {
  it('summarizes vulnerabilities and remediation coverage', () => {
    render(<SignalCards signals={signals} />);

    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Vulnerabilities')).toBeInTheDocument();
    expect(screen.getByText('Critical: 1')).toBeInTheDocument();
    expect(screen.getByText('High: 2')).toBeInTheDocument();
    expect(screen.getByText('Low: 1')).toBeInTheDocument();
    expect(screen.getByText('None: 0')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(
      screen.getByText('1 available · 1 without a confirmed build'),
    ).toBeInTheDocument();
  });

  it('does not claim coverage when nothing is actionable', () => {
    render(
      <SignalCards
        signals={{
          ...signals,
          remediation: { actionable: 0, unavailable: 2, coveragePct: 0 },
        }}
      />,
    );

    expect(screen.getByText('0%')).toBeInTheDocument();
  });
});
