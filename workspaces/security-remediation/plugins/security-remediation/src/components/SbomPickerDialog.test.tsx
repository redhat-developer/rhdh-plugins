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
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SbomPickerDialog } from './SbomPickerDialog';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

const item = {
  id: 'urn:uuid:hello',
  name: 'hello-world-app',
  ingestedAt: '2026-10-29T00:00:00Z',
  packageCount: 2,
};

describe('SbomPickerDialog', () => {
  it('loads SBOMs and selects one', async () => {
    const listSboms = jest.fn(async () => [item]);
    (useApi as jest.Mock).mockReturnValue({ listSboms });
    const onSelect = jest.fn();
    const user = userEvent.setup();

    render(<SbomPickerDialog open onClose={jest.fn()} onSelect={onSelect} />);

    expect(await screen.findByText('hello-world-app')).toBeInTheDocument();
    expect(screen.getByText(/2 packages/)).toBeInTheDocument();

    await user.click(screen.getByText('hello-world-app'));
    expect(onSelect).toHaveBeenCalledWith(item);
  });

  it('shows an empty state when the request fails', async () => {
    (useApi as jest.Mock).mockReturnValue({
      listSboms: jest.fn(async () => {
        throw new Error('TPA unavailable');
      }),
    });

    render(<SbomPickerDialog open onClose={jest.fn()} onSelect={jest.fn()} />);

    expect(
      await screen.findByText('No SBOMs found in TPA.'),
    ).toBeInTheDocument();
  });

  it('does not query while closed', async () => {
    const listSboms = jest.fn(async () => []);
    (useApi as jest.Mock).mockReturnValue({ listSboms });

    render(
      <SbomPickerDialog
        open={false}
        onClose={jest.fn()}
        onSelect={jest.fn()}
      />,
    );

    await waitFor(() => expect(listSboms).not.toHaveBeenCalled());
  });
});
