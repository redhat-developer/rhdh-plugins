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

import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import useAsync from 'react-use/lib/useAsync';
import type { Project } from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import { mockUseTranslation } from '../../test-utils/mockTranslations';
import { ProjectDetailsCard } from './ProjectDetailsCard';

jest.mock('react-use/lib/useAsync');
jest.mock('../../ClientService', () => ({ useClientService: () => ({}) }));
jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));
jest.mock('../../hooks/useProjectWriteAccess', () => ({
  useProjectWriteAccess: () => ({ canWriteProject: () => false }),
}));
jest.mock('./EditProjectDialog', () => ({ EditProjectDialog: () => null }));
jest.mock('../ProjectStatusCell', () => ({ ProjectStatusCell: () => null }));

describe('ProjectDetailsCard model profile', () => {
  const mockUseAsync = jest.mocked(useAsync);
  const project: Project = {
    id: 'project-id',
    name: 'Test project',
    sourceRepoUrl: 'https://github.com/org/source',
    targetRepoUrl: 'https://github.com/org/target',
    sourceRepoBranch: 'main',
    targetRepoBranch: 'main',
    createdAt: new Date('2026-01-01'),
    ownedBy: 'user:default/test',
    modelProfileId: 'custom',
  };

  beforeEach(() => {
    mockUseAsync.mockReturnValue({
      value: [],
      loading: false,
      error: undefined,
    });
  });

  it.each(['custom', 'default'])(
    'shows a fetch error for %s when profiles cannot load',
    async modelProfileId => {
      mockUseAsync.mockReturnValue({
        value: undefined,
        loading: false,
        error: new Error('Network unavailable'),
      });
      await renderInTestApp(
        <ProjectDetailsCard
          project={{ ...project, modelProfileId }}
          onUpdated={jest.fn()}
        />,
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Failed to fetch model profiles',
      );
      expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();
    },
  );

  it('shows an unknown profile after a successful fetch finds no matching ID', async () => {
    await renderInTestApp(
      <ProjectDetailsCard project={project} onUpdated={jest.fn()} />,
    );

    expect(screen.getByText('Unknown profile (custom)')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows loading without classifying the profile as unknown', async () => {
    mockUseAsync.mockReturnValue({
      value: undefined,
      loading: true,
      error: undefined,
    });
    await renderInTestApp(
      <ProjectDetailsCard project={project} onUpdated={jest.fn()} />,
    );

    expect(screen.getByText('Loading model profiles...')).toBeInTheDocument();
    expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the configured label after profiles load', async () => {
    mockUseAsync.mockReturnValue({
      value: [
        {
          id: 'custom',
          label: 'Custom profile',
          displayModel: 'custom-model',
        },
      ],
      loading: false,
      error: undefined,
    });
    await renderInTestApp(
      <ProjectDetailsCard project={project} onUpdated={jest.fn()} />,
    );

    expect(screen.getByText('Custom profile')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
