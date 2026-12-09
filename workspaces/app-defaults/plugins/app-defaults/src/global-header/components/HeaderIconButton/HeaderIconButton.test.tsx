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

import { iconsApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';

import {
  MockTrans,
  mockUseTranslation,
} from '../../test-utils/mockTranslations';
import { HeaderIconButton } from './HeaderIconButton';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

jest.mock('../../components/Trans', () => ({
  Trans: MockTrans,
}));

const mockIconsApi = {
  icon: () => <span data-testid="mock-header-icon" />,
  getIcon: () => undefined,
  listIconKeys: () => [] as string[],
};

const renderWithApis = (ui: ReactNode) =>
  renderInTestApp(
    <TestApiProvider apis={[[iconsApiRef, mockIconsApi]]}>
      {ui}
    </TestApiProvider>,
  );

describe('HeaderIconButton', () => {
  it('renders a link when to is provided', async () => {
    const { getByRole } = await renderWithApis(
      <HeaderIconButton title="Search" icon="search" to="/search" />,
    );

    const button = getByRole('link', { name: 'Search' });
    expect(button).toHaveAttribute('href', '/search');
  });

  it('renders a plain button and fires onClick when to is omitted', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();

    const { getByRole } = await renderWithApis(
      <HeaderIconButton title="Open menu" icon="search" onClick={onClick} />,
    );

    const button = getByRole('button', { name: 'Open menu' });
    expect(button).not.toHaveAttribute('href');

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('falls back to the icon id for aria-label when title is empty', async () => {
    const { getByRole } = await renderWithApis(
      <HeaderIconButton title="" icon="notifications" />,
    );

    expect(getByRole('button', { name: 'notifications' })).toBeInTheDocument();
  });
});
