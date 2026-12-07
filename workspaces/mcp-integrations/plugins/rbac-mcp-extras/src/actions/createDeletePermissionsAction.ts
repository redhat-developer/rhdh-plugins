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
  permissionRuleSchema,
  roleEntityRefSchema,
} from './schemas';

export const createDeletePermissionsAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'delete-permissions',
    title: 'Delete RBAC Permission Rules',
    description: `
Removes the listed permission rules from an RBAC role. The change takes effect immediately.
Other rules of the role are kept. The backend rejects the whole request if any listed rule does not exist.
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
            'Full entity reference of the role, e.g. role:default/developers.',
          ),
          permissions: z
            .array(permissionRuleSchema(z))
            .min(1)
            .describe('Existing rules of the role to remove.'),
        }),
      output: z =>
        z.object({
          roleEntityRef: z
            .string()
            .describe('Role the rules were removed from.'),
          status: z
            .number()
            .describe(
              'HTTP status returned by the RBAC backend: 204 when the rules were removed.',
            ),
        }),
    },
    examples: [
      {
        title: 'Remove a rule from a role',
        input: {
          roleEntityRef: 'role:default/developers',
          permissions: [
            { permission: 'catalog-entity', policy: 'delete', effect: 'allow' },
          ],
        },
        output: { roleEntityRef: 'role:default/developers', status: 204 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { roleEntityRef, permissions } = input;
      const { kind, namespace, name } = parseRoleEntityRef(roleEntityRef);
      logger.info(
        `Deleting ${permissions.length} RBAC permission rule(s) from ${roleEntityRef}`,
      );

      // One DELETE with exactly the selected rules. Which rules to remove is
      // never inferred here, so unrelated rules of the role are untouched.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'DELETE',
        path: ['policies', kind, namespace, name],
        body: permissions,
      });

      return { output: { roleEntityRef, status } };
    },
  });
};
