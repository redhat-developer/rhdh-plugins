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

import { FixDialog } from './FixDialog';

const mavenPackage: SecurityRemediationPackage = {
  purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
  name: 'logback-classic',
  version: '1.2.11',
  ecosystem: 'maven',
  licenses: ['EPL-1.0'],
  verdict: 'remediated-available',
  recommendedVersion: '1.2.11.rhlw-00001',
  remediation: {
    builds: ['1.6.1.rhlw-00001', '1.2.11.rhlw-00001'],
  },
};

function withPurl(purl: string, version: string): SecurityRemediationPackage {
  return {
    ...mavenPackage,
    purl,
    name: purl.split('/').pop()?.split('@')[0] ?? purl,
    version,
    recommendedVersion: '2.0.0',
    remediation: { builds: ['2.0.0'] },
  };
}

function setClipboard() {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(window.navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
  return writeText;
}

describe('FixDialog', () => {
  it('shows a Maven diff against the current version', () => {
    render(<FixDialog pkg={mavenPackage} onClose={jest.fn()} />);

    expect(screen.getByText('Fix logback-classic')).toBeInTheDocument();
    expect(
      screen.getByText(
        '1.2.11 → 1.2.11.rhlw-00001 · Suggested change in pom.xml',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^- <version>1\.2\.11<\/version>$/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^\+ <version>1\.2\.11\.rhlw-00001<\/version>$/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/dependencyManagement or a parent BOM/),
    ).toBeInTheDocument();
  });

  it('copies the new dependency block, not the diff', async () => {
    const writeText = setClipboard();
    render(<FixDialog pkg={mavenPackage} onClose={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy new snippet' }));

    expect(writeText).toHaveBeenCalledWith(
      [
        '<dependency>',
        '  <groupId>ch.qos.logback</groupId>',
        '  <artifactId>logback-classic</artifactId>',
        '  <version>1.2.11.rhlw-00001</version>',
        '</dependency>',
      ].join('\n'),
    );
    expect(
      await screen.findByRole('button', { name: 'Copied' }),
    ).toBeInTheDocument();
  });

  it('renders an npm dependency suggestion', () => {
    render(
      <FixDialog
        pkg={withPurl('pkg:npm/%40backstage/core@1.2.3', '1.2.3')}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.getByText(/Suggested change in package.json/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^\+ "@backstage\/core": "2\.0\.0"$/),
    ).toBeInTheDocument();
  });

  it('renders a PyPI requirement suggestion', () => {
    render(
      <FixDialog
        pkg={withPurl('pkg:pypi/PyPDF2@3.0.1', '3.0.1')}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.getByText(/Suggested change in requirements.txt/),
    ).toBeInTheDocument();
    expect(screen.getByText('+ pypdf2==2.0.0')).toBeInTheDocument();
  });

  it('renders a Go module requirement suggestion', () => {
    render(
      <FixDialog
        pkg={withPurl('pkg:golang/github.com/gin-gonic/gin@1.9.0', '1.9.0')}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText(/Suggested change in go.mod/)).toBeInTheDocument();
    expect(
      screen.getByText('+ require github.com/gin-gonic/gin v2.0.0'),
    ).toBeInTheDocument();
  });

  it('renders a NuGet package reference suggestion', () => {
    render(
      <FixDialog
        pkg={withPurl('pkg:nuget/Newtonsoft.Json@13.0.1', '13.0.1')}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.getByText(/Suggested change in \*\.csproj/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /^\+ <PackageReference Include="Newtonsoft\.Json" Version="2\.0\.0" \/>$/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Directory\.Packages\.props instead/),
    ).toBeInTheDocument();
  });

  it('renders a Cargo dependency suggestion', () => {
    render(
      <FixDialog
        pkg={withPurl('pkg:cargo/serde@1.0.190', '1.0.190')}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.getByText(/Suggested change in Cargo.toml/),
    ).toBeInTheDocument();
    expect(screen.getByText('+ serde = "2.0.0"')).toBeInTheDocument();
  });

  it('falls back to a version transition for unknown ecosystems', () => {
    const writeText = setClipboard();
    render(
      <FixDialog
        pkg={withPurl('pkg:swift/github.com/apple/swift-nio@2.1.0', '2.1.0')}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByText(/Suggested change in/)).toBeNull();
    expect(screen.getByText('2.1.0 → 2.0.0')).toBeInTheDocument();
    expect(
      screen.getByText(/No manifest template is known for this ecosystem/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copy package URL' }));
    expect(writeText).toHaveBeenCalledWith(
      'pkg:swift/github.com/apple/swift-nio@2.0.0',
    );
  });

  it('defaults to the in-place swap when the payload is newest-first', () => {
    render(
      <FixDialog
        pkg={{
          ...mavenPackage,
          recommendedVersion: undefined,
          remediation: {
            builds: ['1.6.1.rhlw-00001', '1.2.11.rhlw-00001'],
          },
        }}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.getByText(
        '1.2.11 → 1.2.11.rhlw-00001 · Suggested change in pom.xml',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: '1.2.11.rhlw-00001' }),
    ).toBeChecked();
  });

  it('switches the suggestion when another build is selected', () => {
    render(<FixDialog pkg={mavenPackage} onClose={jest.fn()} />);

    fireEvent.click(screen.getByRole('radio', { name: '1.6.1.rhlw-00001' }));

    expect(
      screen.getByText(
        '1.2.11 → 1.6.1.rhlw-00001 · Suggested change in pom.xml',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^\+ <version>1\.6\.1\.rhlw-00001<\/version>$/),
    ).toBeInTheDocument();
  });
});
