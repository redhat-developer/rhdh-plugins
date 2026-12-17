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
import { BackstageCredentials } from '@backstage/backend-plugin-api';
import { mockCredentials } from '@backstage/backend-test-utils';
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { createUpdateRoleAction } from './createUpdateRoleAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const ROLE_URL = '/roles/role/default/developers';

const validInput = {
  roleEntityRef: 'role:default/developers',
  oldRole: { memberReferences: ['group:default/dev-team'] },
  newRole: {
    memberReferences: ['group:default/dev-team', 'user:default/alice'],
    metadata: {
      description: 'Developer access',
      owner: 'group:default/platform',
    },
  },
};

describe('createUpdateRoleAction', () => {
  const credentials: BackstageCredentials =
    mockCredentials.user('user:default/admin');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createUpdateRoleAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (input: unknown = validInput, caller = credentials) =>
      actionsRegistry.invoke({
        id: 'test:update-role',
        input: input as any,
        credentials: caller,
      });
    return { auth, fetchApi, invoke };
  }

  const sentBody = (fetchApi: jest.Mock) =>
    JSON.parse((fetchApi.mock.calls[0][1] as { body: string }).body);

  it('updates membership with one PUT of the caller-supplied old and new values', async () => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 200 } });

    const result = await invoke();

    expect(result).toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 200 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    expect(fetchApi).toHaveBeenCalledWith(
      `http://backend.example.com/api/permission${ROLE_URL}`,
      expect.objectContaining({ method: 'PUT' }),
    );
    expect(sentBody(fetchApi)).toEqual({
      oldRole: {
        name: 'role:default/developers',
        memberReferences: ['group:default/dev-team'],
      },
      newRole: {
        name: 'role:default/developers',
        memberReferences: ['group:default/dev-team', 'user:default/alice'],
        metadata: {
          description: 'Developer access',
          owner: 'group:default/platform',
        },
      },
    });
  });

  it('calls the backend on behalf of the caller', async () => {
    const { auth, invoke } = setup({ [ROLE_URL]: { status: 200 } });

    await invoke();

    expect(auth.getPluginRequestToken).toHaveBeenCalledTimes(1);
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('renames a role and reports the new reference', async () => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 200 } });

    const result = await invoke({
      ...validInput,
      newRole: { ...validInput.newRole, name: 'role:default/engineers' },
    });

    expect(result).toEqual({
      output: { roleEntityRef: 'role:default/engineers', status: 200 },
    });
    expect(sentBody(fetchApi).newRole.name).toBe('role:default/engineers');
    expect(sentBody(fetchApi).oldRole.name).toBe('role:default/developers');
  });

  it('omits metadata when none is supplied', async () => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 200 } });

    await invoke({
      ...validInput,
      newRole: { memberReferences: ['user:default/alice'] },
    });

    expect(sentBody(fetchApi).newRole).toEqual({
      name: 'role:default/developers',
      memberReferences: ['user:default/alice'],
    });
  });

  it('does not forward metadata fields that the backend sets itself', async () => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 200 } });

    await invoke({
      ...validInput,
      newRole: {
        ...validInput.newRole,
        metadata: { ...validInput.newRole.metadata, source: 'configuration' },
      },
    });

    expect(sentBody(fetchApi).newRole.metadata).toEqual(
      validInput.newRole.metadata,
    );
  });

  it('returns the no-content acknowledgement when nothing changed', async () => {
    const { invoke } = setup({ [ROLE_URL]: { status: 204 } });

    await expect(invoke()).resolves.toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 204 },
    });
  });

  it('encodes the role reference in the request path', async () => {
    const { fetchApi, invoke } = setup({
      '/roles/role/my-ns/team.a': { status: 200 },
    });

    await invoke({ ...validInput, roleEntityRef: 'role:my-ns/team.a' });

    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an invalid role reference', { ...validInput, roleEntityRef: 'admins' }],
    ['missing old values', { ...validInput, oldRole: undefined }],
    ['empty old members', { ...validInput, oldRole: { memberReferences: [] } }],
    ['empty new members', { ...validInput, newRole: { memberReferences: [] } }],
    [
      'an invalid new name',
      {
        ...validInput,
        newRole: { ...validInput.newRole, name: 'group:default/x' },
      },
    ],
  ])('rejects %s before calling the backend', async (_, input) => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 200 } });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it('reports stale old members without reading or retrying', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: {
        status: 404,
        body: {
          error: {
            name: 'NotFoundError',
            message: 'Member reference: group:default/dev-team was not found',
          },
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({ name: 'NotFoundError' });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    expect(fetchApi.mock.calls[0][1]).toMatchObject({ method: 'PUT' });
  });

  it('reports a new member that already belongs to the role as a conflict', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: {
        status: 409,
        body: { error: { name: 'ConflictError', message: '' } },
      },
    });

    await expect(invoke()).rejects.toMatchObject({ name: 'ConflictError' });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports backend validation failures with their details', async () => {
    const { invoke } = setup({
      [ROLE_URL]: {
        status: 400,
        body: {
          error: {
            name: 'InputError',
            message: 'Invalid new role object. Cause: bad reference',
          },
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'InputError',
      message: expect.stringContaining('Invalid new role object'),
    });
  });

  it('preserves the backend rejection of a configuration-managed role', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: {
        status: 403,
        body: {
          error: {
            name: 'NotAllowedError',
            message:
              "Unable to edit role: source does not match originating role role:default/developers, consider making changes to the 'CONFIGURATION'",
          },
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message: expect.stringContaining(
        "consider making changes to the 'CONFIGURATION'",
      ),
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('preserves the backend restriction of writes to user principals', async () => {
    const { auth, invoke } = setup({
      [ROLE_URL]: {
        status: 403,
        body: { error: { name: 'NotAllowedError', message: '' } },
      },
    });
    const service = mockCredentials.service('plugin:catalog');

    await expect(invoke(validInput, service)).rejects.toMatchObject({
      name: 'NotAllowedError',
    });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: service,
      targetPluginId: 'permission',
    });
    expect(auth.getOwnServiceCredentials).not.toHaveBeenCalled();
  });

  it('reports an unknown outcome without retrying when the response is lost', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: new Error('socket hang up'),
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
      message: expect.stringContaining('may already have taken effect'),
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });
});
