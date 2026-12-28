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
import type { SecurityRemediationFinding } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { FindingsTable } from './FindingsTable';

const finding: SecurityRemediationFinding = {
  advisoryId: 'RHLW-2026-36bdda9f7ce1c5cb',
  cve: 'CVE-2024-12798',
  title: 'Lightwell Security Advisory',
  severity: 'high',
  status: 'Affected',
  fixedVersions: ['1.2.11.rhlw-00001'],
  affectedPurls: ['pkg:maven/ch.qos.logback/logback-classic@1.2.11'],
  advisoryUrl: 'https://nvd.nist.gov/vuln/detail/CVE-2024-12798',
};

describe('FindingsTable', () => {
  it('lists the CVE and the Lightwell fix version', () => {
    render(<FindingsTable findings={[finding]} />);

    expect(screen.getByText('CVE-2024-12798')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('RHLW-2026-36bdda9f7ce1c5cb')).toBeInTheDocument();
    expect(screen.getByText('logback-classic')).toBeInTheDocument();
    expect(screen.getByText('1.2.11.rhlw-00001')).toBeInTheDocument();
  });

  it('names every affected package once when a CVE spans several', () => {
    render(
      <FindingsTable
        findings={[
          {
            ...finding,
            affectedPurls: [
              'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
              'pkg:maven/ch.qos.logback/logback-core@1.2.11',
              'pkg:maven/ch.qos.logback/logback-classic@1.2.10',
            ],
          },
        ]}
      />,
    );

    expect(
      screen.getByText('logback-classic, logback-core'),
    ).toBeInTheDocument();
  });

  it('keeps the package name visible when no fix version is known', () => {
    render(
      <FindingsTable
        findings={[{ ...finding, status: 'Affected', fixedVersions: [] }]}
      />,
    );

    expect(screen.getByText('logback-classic')).toBeInTheDocument();
    expect(screen.getByText('No fixed version')).toBeInTheDocument();
  });

  it('explains an SBOM with no advisories', () => {
    render(<FindingsTable findings={[]} />);

    expect(
      screen.getByText(
        'No known vulnerabilities affect the packages in this SBOM.',
      ),
    ).toBeInTheDocument();
  });
});
