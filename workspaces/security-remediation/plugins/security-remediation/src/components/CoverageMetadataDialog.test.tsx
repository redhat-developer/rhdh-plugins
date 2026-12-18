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

import { CoverageMetadataDialog } from './CoverageMetadataDialog';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

const entityRef = 'component:default/docs';

describe('CoverageMetadataDialog', () => {
  it('copies ecosystem or package URL metadata and opens an edit source link', async () => {
    const getEntityByRef = jest.fn(async () => ({
      metadata: {
        annotations: {
          'backstage.io/edit-url':
            'https://github.com/acme/docs/edit/main/catalog-info.yaml',
        },
      },
    }));
    (useApi as jest.Mock).mockReturnValue({ getEntityByRef });
    const user = userEvent.setup();
    const writeText = jest.fn(async () => {});
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(
      <CoverageMetadataDialog entityRef={entityRef} onClose={jest.fn()} />,
    );

    expect(getEntityByRef).toHaveBeenCalledWith(entityRef);
    expect(
      await screen.findByRole('link', { name: 'Edit source' }),
    ).toHaveAttribute(
      'href',
      'https://github.com/acme/docs/edit/main/catalog-info.yaml',
    );
    expect(
      screen.getByRole('button', { name: 'Copy annotation' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: 'Java / Maven' }));
    await user.click(screen.getByRole('button', { name: 'Copy annotation' }));
    expect(writeText).toHaveBeenLastCalledWith(
      'security-remediation.io/ecosystem: maven',
    );
    expect(screen.getByText('Annotation copied')).toBeInTheDocument();

    await user.click(
      screen.getByRole('radio', { name: 'I know the package URL' }),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Component package URL' }),
      'pkg:pypi/requests@2.31.0',
    );
    await user.click(screen.getByRole('button', { name: 'Copy annotation' }));
    expect(writeText).toHaveBeenLastCalledWith(
      'security-remediation.io/component-purl: pkg:pypi/requests@2.31.0',
    );
  });

  it('rejects unsupported package URLs and keeps copy available without an edit link', async () => {
    (useApi as jest.Mock).mockReturnValue({
      getEntityByRef: jest.fn(async () => {
        throw new Error('Catalog unavailable');
      }),
    });
    const user = userEvent.setup();
    const writeText = jest.fn(async () => {
      throw new Error('Clipboard unavailable');
    });
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(
      <CoverageMetadataDialog entityRef={entityRef} onClose={jest.fn()} />,
    );

    await user.click(
      screen.getByRole('radio', { name: 'I know the package URL' }),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Component package URL' }),
      'react@18.0.0',
    );
    expect(
      screen.getByText(/Enter a package URL with a type/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Copy annotation' }),
    ).toBeDisabled();
    expect(screen.queryByRole('link', { name: 'Edit source' })).toBeNull();

    await user.click(
      screen.getByRole('radio', { name: 'I know the ecosystem' }),
    );
    await user.click(screen.getByRole('radio', { name: 'Python / PyPI' }));
    await user.click(screen.getByRole('button', { name: 'Copy annotation' }));
    expect(writeText).toHaveBeenCalledWith(
      'security-remediation.io/ecosystem: pypi',
    );
    expect(
      screen.getByText('Could not copy the annotation'),
    ).toBeInTheDocument();
  });
});
