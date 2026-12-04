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
import { RbacActionOptions, rbacRequest } from './rbacRequest';
import {
  memberReferencesSchema,
  parseRoleEntityRef,
  roleEntityRefSchema,
  roleWriteAcknowledgementSchema,
  roleWriteMetadataSchema,
} from './schemas';

export const createUpdateRoleAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'update-role',
    title: 'Update RBAC Role',
    description: `
Replaces an RBAC role's members and metadata, or renames it. The change takes effect immediately.
oldRole must list the current members (see get-role); stale values are rejected, not refreshed.
    `,
    attributes: {
      destructive: true,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        z.object({
          roleEntityRef: roleEntityRefSchema(z).describe(
            'Full entity reference of the existing role, e.g. role:default/developers.',
          ),
          oldRole: z
            .object({
              memberReferences: memberReferencesSchema(z).describe(
                'The current members of the role. Each must still be a member, otherwise the backend rejects the update.',
              ),
            })
            .describe('The current role values, as returned by get-role.'),
          newRole: z
            .object({
              name: roleEntityRefSchema(z)
                .optional()
                .describe(
                  'New role entity reference, to rename the role. Defaults to roleEntityRef.',
                ),
              memberReferences: memberReferencesSchema(z).describe(
                'The new member list, which replaces the members listed in oldRole.',
              ),
              metadata: roleWriteMetadataSchema(z, {
                description:
                  'Role description. The current description is kept when omitted.',
                owner:
                  'User or group entity reference that owns the role. The RBAC backend clears the owner when omitted, so pass the current owner to keep it.',
              }).optional(),
            })
            .describe('The new role values.'),
        }),
      output: z =>
        roleWriteAcknowledgementSchema(z, {
          roleEntityRef: 'Role entity reference after the update.',
          status:
            '200 when updated, 204 when the backend found nothing to change.',
        }),
    },
    examples: [
      {
        title: 'Add a member to a role',
        input: {
          roleEntityRef: 'role:default/developers',
          oldRole: { memberReferences: ['group:default/dev-team'] },
          newRole: {
            memberReferences: ['group:default/dev-team', 'user:default/alice'],
            metadata: { owner: 'group:default/platform' },
          },
        },
        output: { roleEntityRef: 'role:default/developers', status: 200 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { roleEntityRef, oldRole, newRole } = input;
      const { kind, namespace, name } = parseRoleEntityRef(roleEntityRef);
      const newName = newRole.name ?? roleEntityRef;
      logger.info(`Updating RBAC role ${roleEntityRef}`);

      // One PUT with the caller's old and new values. The old values are
      // never fetched here, so the backend rejects stale values instead of
      // this action overwriting intervening changes.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'PUT',
        path: ['roles', kind, namespace, name],
        body: {
          oldRole: {
            name: roleEntityRef,
            memberReferences: oldRole.memberReferences,
          },
          newRole: {
            name: newName,
            memberReferences: newRole.memberReferences,
            ...(newRole.metadata && { metadata: newRole.metadata }),
          },
        },
      });

      return { output: { roleEntityRef: newName, status } };
    },
  });
};
