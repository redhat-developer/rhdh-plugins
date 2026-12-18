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
import userEvent from '@testing-library/user-event';

import { SourceConfigHelpDialog } from './SourceConfigHelpDialog';

describe('SourceConfigHelpDialog', () => {
  it('shows the configuration, copies it and closes', async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const onClose = jest.fn();

    render(<SourceConfigHelpDialog isOpen onClose={onClose} />);

    expect(screen.getByText('Configure the SBOM source')).toBeInTheDocument();
    expect(screen.getByText(/security-remediation:/)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Read the configuration guide' }),
    ).toHaveAttribute(
      'href',
      expect.stringContaining('README.md#configuration'),
    );

    await user.click(
      screen.getByRole('button', { name: 'Copy configuration' }),
    );
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('baseUrl: ${SECURITY_REMEDIATION_TPA_URL}'),
    );
    expect(screen.getByText('Copied')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
    expect(onClose).toHaveBeenCalled();
  });

  it('reports a clipboard failure', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: jest.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });

    render(<SourceConfigHelpDialog isOpen onClose={jest.fn()} />);
    await user.click(
      screen.getByRole('button', { name: 'Copy configuration' }),
    );

    expect(screen.getByText('Could not copy')).toBeInTheDocument();
  });
});
