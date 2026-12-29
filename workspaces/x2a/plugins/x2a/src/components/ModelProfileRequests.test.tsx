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

import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { identityApiRef } from '@backstage/core-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import type { Project } from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import { mockUseTranslation } from '../test-utils/mockTranslations';
import { ModuleDetailsCard } from './ModulePage/ModuleDetailsCard';
import { ProjectDetailsCard } from './ProjectPage/ProjectDetailsCard';
import { EditProjectDialog } from './ProjectPage/EditProjectDialog';

const mockClientService = {
  modelProfilesGet: jest.fn(),
  projectsProjectIdPatch: jest.fn(),
};

jest.mock('../ClientService', () => ({
  useClientService: () => mockClientService,
}));
jest.mock('../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));
jest.mock('../hooks/useScmHostMap', () => ({
  useScmHostMap: () => new Map(),
}));
jest.mock('../hooks/useProjectWriteAccess', () => ({
  useProjectWriteAccess: () => ({ canWriteProject: () => true }),
}));
jest.mock('@backstage/plugin-permission-react', () => ({
  usePermission: () => ({ allowed: true, loading: false }),
}));
jest.mock('./ProjectStatusCell', () => ({ ProjectStatusCell: () => null }));
jest.mock('./ModuleStatusCell', () => ({ ModuleStatusCell: () => null }));

const identityApi = {
  getBackstageIdentity: async () => ({
    type: 'user' as const,
    userEntityRef: 'user:default/test',
    ownershipEntityRefs: ['user:default/test'],
  }),
};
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

describe('project profile updates', () => {
  const modelProfiles = {
    profiles: [
      { id: 'default', label: 'System default', displayModel: 'default-model' },
      { id: 'custom', label: 'Custom profile', displayModel: 'custom-model' },
    ],
    loading: false,
    error: undefined,
    getProfileLabel: (id: string) =>
      id === 'default' ? 'System default' : 'Custom profile',
  };

  beforeEach(() => {
    mockClientService.projectsProjectIdPatch.mockReset();
    mockClientService.projectsProjectIdPatch.mockResolvedValue({ ok: true });
  });

  it('leaves an implicit default unchanged when editing another field', async () => {
    await renderInTestApp(
      <TestApiProvider apis={[[identityApiRef, identityApi]]}>
        <EditProjectDialog
          open
          project={{ ...project, modelProfileId: undefined }}
          modelProfiles={modelProfiles}
          onClose={jest.fn()}
          onUpdated={jest.fn()}
        />
      </TestApiProvider>,
    );

    fireEvent.change(screen.getByDisplayValue(project.name), {
      target: { value: 'Renamed project' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));

    await waitFor(() =>
      expect(mockClientService.projectsProjectIdPatch).toHaveBeenCalledWith({
        path: { projectId: project.id },
        body: { name: 'Renamed project' },
      }),
    );
  });

  it('sends null when switching a custom profile back to the system default', async () => {
    await renderInTestApp(
      <TestApiProvider apis={[[identityApiRef, identityApi]]}>
        <EditProjectDialog
          open
          project={project}
          modelProfiles={modelProfiles}
          onClose={jest.fn()}
          onUpdated={jest.fn()}
        />
      </TestApiProvider>,
    );

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Custom profile' }));
    fireEvent.click(screen.getByRole('option', { name: 'System default' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));

    await waitFor(() =>
      expect(mockClientService.projectsProjectIdPatch).toHaveBeenCalledWith({
        path: { projectId: project.id },
        body: { modelProfileId: null },
      }),
    );
  });
});

describe.each(['project', 'module'] as const)(
  '%s model profile requests',
  kind => {
    beforeEach(() => {
      mockClientService.modelProfilesGet.mockReset();
      mockClientService.modelProfilesGet.mockResolvedValue({
        status: 200,
        json: async () => ({
          items: [
            {
              id: 'custom',
              label: 'Custom profile',
              displayModel: 'custom-model',
            },
          ],
        }),
      });
    });

    it('shares one fetch between the card and its editor across reopenings', async () => {
      await renderInTestApp(
        <TestApiProvider apis={[[identityApiRef, identityApi]]}>
          {kind === 'project' ? (
            <ProjectDetailsCard project={project} onUpdated={jest.fn()} />
          ) : (
            <ModuleDetailsCard
              project={project}
              module={{
                id: 'module-id',
                projectId: project.id,
                name: 'Test module',
                sourcePath: 'src',
                modelProfileId: 'custom',
              }}
            />
          )}
        </TestApiProvider>,
      );

      expect(await screen.findByText('Custom profile')).toBeInTheDocument();
      expect(mockClientService.modelProfilesGet).toHaveBeenCalledTimes(1);

      const editLabel = kind === 'project' ? 'Edit' : 'Edit model profile';
      fireEvent.click(screen.getByRole('button', { name: editLabel }));
      let dialog = await screen.findByRole('dialog');
      expect(
        within(dialog).getByText('Model: custom-model'),
      ).toBeInTheDocument();
      expect(mockClientService.modelProfilesGet).toHaveBeenCalledTimes(1);

      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      fireEvent.click(screen.getByRole('button', { name: editLabel }));
      dialog = await screen.findByRole('dialog');
      expect(
        within(dialog).getByText('Model: custom-model'),
      ).toBeInTheDocument();
      expect(mockClientService.modelProfilesGet).toHaveBeenCalledTimes(1);
    });
  },
);
