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

import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import useAsync from 'react-use/lib/useAsync';

import { mockUseTranslation } from '../test-utils/mockTranslations';
import { useModelProfiles } from '../hooks/useModelProfiles';
import {
  INHERIT_PROJECT_PROFILE,
  ModelProfileSelect,
} from './ModelProfileSelect';

jest.mock('react-use/lib/useAsync');
jest.mock('../ClientService', () => ({ useClientService: () => ({}) }));
jest.mock('../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

const TestModelProfileSelect = (
  props: Omit<ComponentProps<typeof ModelProfileSelect>, 'modelProfiles'>,
) => {
  const modelProfiles = useModelProfiles();
  return <ModelProfileSelect {...props} modelProfiles={modelProfiles} />;
};

describe('ModelProfileSelect', () => {
  const mockUseAsync = jest.mocked(useAsync);
  const props = {
    value: 'custom',
    label: 'Model profile',
    onChange: jest.fn(),
  };

  beforeEach(() => {
    mockUseAsync.mockReturnValue({
      value: [],
      loading: false,
      error: undefined,
    });
  });

  it.each([
    { value: 'default', expected: 'System default', helperCount: 0 },
    {
      value: INHERIT_PROJECT_PROFILE,
      expected: 'Use project profile',
      helperCount: 1,
    },
  ])(
    'shows $expected for selection $value',
    ({ value, expected, helperCount }) => {
      mockUseAsync.mockReturnValue({
        value: [
          { id: 'default', label: 'Default', displayModel: 'default-model' },
        ],
        loading: false,
        error: undefined,
      });
      render(
        <TestModelProfileSelect
          {...props}
          value={value}
          includeInheritOption
          projectProfileLabel="Custom profile"
        />,
      );

      expect(screen.getByRole('button')).toHaveTextContent(expected);
      expect(
        screen.queryAllByText('Current project profile: Custom profile'),
      ).toHaveLength(helperCount);
    },
  );

  it.each(['custom', INHERIT_PROJECT_PROFILE])(
    'shows a fetch error and disables selection %s when profiles cannot load',
    value => {
      mockUseAsync.mockReturnValue({
        value: undefined,
        loading: false,
        error: new Error('Network unavailable'),
      });
      render(
        <TestModelProfileSelect
          {...props}
          value={value}
          includeInheritOption
        />,
      );

      expect(screen.getByRole('button')).toHaveTextContent(
        'Failed to fetch model profiles',
      );
      expect(screen.getByRole('button')).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Network unavailable',
      );
      expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();
    },
  );

  it('only labels a missing profile unknown after loading finishes successfully', () => {
    mockUseAsync.mockReturnValue({
      value: undefined,
      loading: true,
      error: undefined,
    });
    const { rerender } = render(<TestModelProfileSelect {...props} />);

    expect(screen.getByRole('button')).toHaveTextContent(
      'Loading model profiles',
    );
    expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();

    mockUseAsync.mockReturnValue({
      value: [],
      loading: false,
      error: undefined,
    });
    rerender(<TestModelProfileSelect {...props} />);

    expect(screen.getByRole('button')).toHaveTextContent(
      'Unknown profile (custom)',
    );
    expect(screen.getByRole('button')).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the profile metadata after recovering from a fetch failure', () => {
    mockUseAsync.mockReturnValue({
      value: undefined,
      loading: false,
      error: new Error('Network unavailable'),
    });
    const { rerender } = render(<TestModelProfileSelect {...props} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();

    mockUseAsync.mockReturnValue({
      value: [
        {
          id: 'custom',
          label: 'Custom profile',
          description: 'For complex modules',
          displayModel: 'custom-model',
        },
      ],
      loading: false,
      error: undefined,
    });
    rerender(<TestModelProfileSelect {...props} />);

    expect(screen.getByRole('button')).toHaveTextContent('Custom profile');
    expect(screen.getByRole('button')).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      screen.getByText('For complex modules • Model: custom-model'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();
  });
});
