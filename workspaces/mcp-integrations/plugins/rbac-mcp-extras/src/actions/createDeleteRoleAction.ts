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
  parseRoleEntityRef,
  roleEntityRefSchema,
  roleWriteAcknowledgementSchema,
} from './schemas';

export const createDeleteRoleAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'delete-role',
    title: 'Delete RBAC Role',
    description: `
Deletes an RBAC role and all of its memberships. The change takes effect immediately.
Only the backend's role deletion is performed; assigned permissions are not removed separately.
    `,
    attributes: {
      destructive: true,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        z.object({
          roleEntityRef: roleEntityRefSchema(z),
        }),
      output: z =>
        roleWriteAcknowledgementSchema(z).describe(
          'roleEntityRef is the role entity reference of the deleted role. status is 204 when deleted.',
        ),
    },
    examples: [
      {
        title: 'Delete a role',
        input: { roleEntityRef: 'role:default/developers' },
        output: { roleEntityRef: 'role:default/developers', status: 204 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { roleEntityRef } = input;
      const { kind, namespace, name } = parseRoleEntityRef(roleEntityRef);
      logger.info(`Deleting RBAC role ${roleEntityRef}`);

      // One DELETE without the memberReferences query, which the backend
      // treats as deleting the whole role rather than a single member.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'DELETE',
        path: ['roles', kind, namespace, name],
      });

      return { output: { roleEntityRef, status } };
    },
  });
};
