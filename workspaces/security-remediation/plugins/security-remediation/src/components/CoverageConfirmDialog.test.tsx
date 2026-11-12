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
import userEvent from '@testing-library/user-event';
import type { SecurityRemediationCoverageRow } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { CoverageConfirmDialog } from './CoverageConfirmDialog';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

const row: SecurityRemediationCoverageRow = {
  entityRef: 'component:default/python-app',
  name: 'python-app',
  ecosystem: 'pypi',
  state: 'unbound',
  sbomId: 'urn:uuid:python-ingest',
  sbomDocumentId: 'urn:uuid:python-document',
  sbomName: 'python-app',
};

describe('CoverageConfirmDialog', () => {
  it('leads with a label and purl, with the pin as a fallback', async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    (useApi as jest.Mock).mockReturnValue({
      getEntityByRef: jest.fn(async () => undefined),
    });

    render(<CoverageConfirmDialog row={row} onClose={jest.fn()} />);

    expect(screen.getByText('Recommended: component purl')).toBeInTheDocument();
    expect(
      screen.getByText(
        'security-remediation.io/component-purl: pkg:pypi/python-app@<version>',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Alternative: SBOM label at ingest'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('component=component:default/python-app'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Fallback: pin this document')).toBeNull();
    expect(
      screen.queryByText(/security-remediation\.io\/sbom-document-id/),
    ).toBeNull();

    await user.click(
      screen.getByRole('button', { name: 'Copy component purl' }),
    );

    expect(writeText).toHaveBeenCalledWith(
      'security-remediation.io/component-purl: pkg:pypi/python-app@<version>',
    );
    expect(screen.getByText('Component purl copied')).toBeInTheDocument();
  });
});
