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
import { fireEvent, render, screen } from '@testing-library/react';
import type { SecurityRemediationPackage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { PackagesTable } from './PackagesTable';

const remediated: SecurityRemediationPackage = {
  purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
  name: 'logback-classic',
  version: '1.2.11',
  ecosystem: 'maven',
  licenses: ['EPL-1.0'],
  verdict: 'remediated-available',
  recommendedVersion: '1.2.11.rhlw-00001',
  recommendedPurl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11.rhlw-00001',
};

const awaitingBuild: SecurityRemediationPackage = {
  purl: 'pkg:maven/com.acme/legacy@1.0.0',
  name: 'legacy',
  version: '1.0.0',
  ecosystem: 'maven',
  licenses: [],
  verdict: 'no-remediated-build',
};

const pythonAdvisory: SecurityRemediationPackage = {
  purl: 'pkg:pypi/pypdf2@3.0.1',
  name: 'PyPDF2',
  version: '3.0.1',
  ecosystem: 'pypi',
  licenses: [],
  verdict: 'no-remediated-build',
  advisoryFixedVersions: ['3.0.1+rhlw.1'],
};

const withRemediations: SecurityRemediationPackage = {
  ...remediated,
  remediation: {
    securityLevel: 'remediated',
    repository: 'https://packages.redhat.com/lightwell/java/remediated',
    builds: ['1.6.1.rhlw-00001', '1.2.12.rhlw-00005', '1.2.11.rhlw-00001'],
  },
};

const withStaleRecommendation: SecurityRemediationPackage = {
  ...withRemediations,
  recommendedVersion: '1.9.0',
};

const multiAdvisory: SecurityRemediationPackage = {
  purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
  name: 'logback-classic',
  version: '1.2.11',
  ecosystem: 'maven',
  licenses: [],
  verdict: 'no-remediated-build',
  advisoryFixedVersions: [
    '1.5.16.rhlw-00002',
    '1.2.11.rhlw-00001',
    '1.5.9.rhlw-00031',
    '1.2.12.rhlw-00005',
  ],
};

const cleanPackage: SecurityRemediationPackage = {
  purl: 'pkg:maven/com.acme/clean@2.0.0',
  name: 'clean',
  version: '2.0.0',
  ecosystem: 'maven',
  licenses: ['Apache-2.0'],
  verdict: 'clean',
};

describe('PackagesTable', () => {
  it('shows the remediated build next to the package', () => {
    render(<PackagesTable packages={[remediated]} />);

    expect(screen.getByText('logback-classic')).toBeInTheDocument();
    expect(screen.getByText('Fix available')).toBeInTheDocument();
    expect(screen.getByText('1.2.11.rhlw-00001')).toBeInTheDocument();
    expect(screen.getByText('EPL-1.0')).toBeInTheDocument();
  });

  it('never presents a package without a remediated build as clean', () => {
    render(<PackagesTable packages={[awaitingBuild]} />);

    expect(screen.getByText('No confirmed build')).toBeInTheDocument();
    expect(screen.queryByText('Clean')).not.toBeInTheDocument();
  });

  it('shows a TPA advisory fix without claiming a verified remediated build', () => {
    render(<PackagesTable packages={[pythonAdvisory]} />);

    expect(screen.getByText('Advisory fixed version')).toBeInTheDocument();
    expect(screen.getByText('3.0.1+rhlw.1')).toBeInTheDocument();
    expect(
      screen.getByText('Not a confirmed remediated build'),
    ).toBeInTheDocument();
    expect(screen.getByText('No confirmed build')).toBeInTheDocument();
    expect(screen.queryByText('Fix available')).not.toBeInTheDocument();
  });

  it('lists every available remediation in the Fix dialog', () => {
    render(<PackagesTable packages={[withRemediations]} />);

    expect(screen.queryByText('1.6.1.rhlw-00001')).not.toBeInTheDocument();
    expect(screen.getByText('2 more available')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Fix logback-classic' }),
    );

    expect(
      screen.getByRole('radio', { name: '1.6.1.rhlw-00001' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: '1.2.12.rhlw-00005' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: '1.2.11.rhlw-00001' }),
    ).toBeChecked();
  });

  it('ignores a recommendation that is not a published build', () => {
    render(<PackagesTable packages={[withStaleRecommendation]} />);

    expect(screen.getByText('1.2.11.rhlw-00001')).toBeInTheDocument();
    expect(screen.queryByText('1.9.0')).not.toBeInTheDocument();
  });

  it('leads with the in-place advisory version and hides the rest behind a toggle', () => {
    render(<PackagesTable packages={[multiAdvisory]} />);

    expect(screen.getByText('1.2.11.rhlw-00001')).toBeInTheDocument();
    expect(screen.queryByText('1.5.16.rhlw-00002')).not.toBeInTheDocument();
    expect(
      screen.queryByText('1.2.11.rhlw-00001, 1.5.16.rhlw-00002'),
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '3 more' }));

    expect(screen.getByText('1.5.16.rhlw-00002')).toBeInTheDocument();
    expect(screen.getByText('1.2.12.rhlw-00005')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hide versions' }),
    ).toBeInTheDocument();
  });

  it('offers Fix only for packages with a confirmed remediated build', () => {
    render(
      <PackagesTable
        packages={[remediated, pythonAdvisory, awaitingBuild, cleanPackage]}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Fix logback-classic' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fix PyPDF2' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Fix legacy' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Fix clean' })).toBeNull();
    expect(screen.queryByText('Copy Maven snippet')).toBeNull();
  });

  it('renders an empty state when the SBOM has no packages', () => {
    render(<PackagesTable packages={[]} />);

    expect(screen.getByText('Packages')).toBeInTheDocument();
    expect(
      screen.getByText('No packages match the current filter.'),
    ).toBeInTheDocument();
  });
});
