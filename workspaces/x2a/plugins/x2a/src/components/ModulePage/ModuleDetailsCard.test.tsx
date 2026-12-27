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

import {
  GitRepositoryRef,
  Module,
  Project,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import { mockUseTranslation } from '../../test-utils/mockTranslations';
import { ModuleDetailsCard } from './ModuleDetailsCard';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

jest.mock('react-use/lib/useAsync');
jest.mock('../../ClientService', () => ({ useClientService: () => ({}) }));

jest.mock('../../hooks/useProjectWriteAccess', () => ({
  useProjectWriteAccess: () => ({
    loading: false,
    hasAnyWriteAccess: false,
    canWriteProject: () => false,
  }),
}));

jest.mock('../ArtifactLink', () => ({ ArtifactLink: () => <div /> }));
jest.mock('../ModuleStatusCell', () => ({ ModuleStatusCell: () => <div /> }));

describe('ModuleDetailsCard', () => {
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
    modelProfileId: 'deep',
  };

  beforeEach(() => {
    mockUseAsync.mockReturnValue({
      value: [],
      loading: false,
      error: undefined,
    });
  });

  it.each(['custom', null])(
    'shows a fetch error for selection %s when profiles cannot load',
    async modelProfileId => {
      mockUseAsync.mockReturnValue({
        value: undefined,
        loading: false,
        error: new Error('Network unavailable'),
      });
      await renderInTestApp(
        <ModuleDetailsCard
          project={project}
          module={{
            id: 'module-id',
            name: 'Test module',
            sourcePath: 'src',
            projectId: project.id,
            modelProfileId,
          }}
        />,
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Failed to fetch model profiles',
      );
      expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();
    },
  );

  it.each([
    {
      modelProfileId: 'custom',
      expected: 'Unknown profile (custom)',
      captionCount: 0,
    },
    {
      modelProfileId: 'default',
      expected: 'System default',
      captionCount: 0,
    },
    {
      modelProfileId: null,
      expected: 'Unknown profile (deep)',
      captionCount: 1,
    },
  ])(
    'shows $expected after profiles load successfully',
    async ({ modelProfileId, expected, captionCount }) => {
      await renderInTestApp(
        <ModuleDetailsCard
          project={project}
          module={{
            id: 'module-id',
            name: 'Test module',
            sourcePath: 'src',
            projectId: project.id,
            modelProfileId,
          }}
        />,
      );

      expect(screen.getByText(expected)).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryAllByText('Inherited from project')).toHaveLength(
        captionCount,
      );
    },
  );

  it('shows loading without classifying an inherited profile as unknown', async () => {
    mockUseAsync.mockReturnValue({
      value: undefined,
      loading: true,
      error: undefined,
    });
    await renderInTestApp(<ModuleDetailsCard project={project} />);

    expect(screen.getByText('Loading model profiles...')).toBeInTheDocument();
    expect(screen.queryByText(/Unknown profile/)).not.toBeInTheDocument();
  });

  it('shows the inherited profile label after profiles load', async () => {
    mockUseAsync.mockReturnValue({
      value: [
        { id: 'deep', label: 'Deep analysis', displayModel: 'deep-model' },
      ],
      loading: false,
      error: undefined,
    });
    await renderInTestApp(<ModuleDetailsCard project={project} />);

    expect(screen.getByText('Deep analysis')).toBeInTheDocument();
    expect(screen.getByText('Inherited from project')).toBeInTheDocument();
  });

  it('shows the project profile inherited by default instead of an unknown value', async () => {
    await renderInTestApp(<ModuleDetailsCard />);

    expect(screen.getByText('System default')).toBeInTheDocument();
    expect(screen.getByText('Inherited from project')).toBeInTheDocument();
  });

  it('provides a keyboard-accessible artifact description', async () => {
    await renderInTestApp(
      <ModuleDetailsCard
        targetRepository={
          new GitRepositoryRef('https://github.com/org/repo', 'main')
        }
      />,
    );

    expect(
      screen.getByRole('button', {
        name: 'These artifacts are generated by the conversion process and are available for review.',
      }),
    ).toBeInTheDocument();
  });

  it('offers a Codespaces edit action beside migrated sources for GitHub', async () => {
    const module = {
      id: 'module-id',
      name: 'module',
      projectId: 'project-id',
      sourcePath: 'src',
      migrate: {
        artifacts: [
          {
            id: 'artifact-id',
            type: 'migrated_sources',
            value: 'project/ansible/roles/example',
          },
        ],
      },
    } as Module;

    await renderInTestApp(
      <ModuleDetailsCard
        module={module}
        targetRepository={
          new GitRepositoryRef(
            'https://github.com/org/repo.git',
            'feature/codespaces',
          )
        }
      />,
    );

    expect(
      screen.getByRole('link', { name: 'Edit in Codespaces' }),
    ).toHaveAttribute(
      'href',
      'https://codespaces.new/org/repo?ref=feature%2Fcodespaces&devcontainer_path=.devcontainer%2Fansible%2Fdevcontainer.json',
    );
  });

  it('does not offer a Codespaces action for non-GitHub repositories', async () => {
    const module = {
      id: 'module-id',
      name: 'module',
      projectId: 'project-id',
      sourcePath: 'src',
      migrate: {
        artifacts: [
          {
            id: 'artifact-id',
            type: 'migrated_sources',
            value: 'project/ansible/roles/example',
          },
        ],
      },
    } as Module;

    await renderInTestApp(
      <ModuleDetailsCard
        module={module}
        targetRepository={
          new GitRepositoryRef('https://gitlab.com/org/repo', 'main')
        }
      />,
    );

    expect(
      screen.queryByRole('link', { name: 'Edit in Codespaces' }),
    ).not.toBeInTheDocument();
  });
});
