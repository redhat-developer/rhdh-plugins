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
import { permissionRuleSchema, roleEntityRefSchema } from './schemas';

export const createCreatePermissionsAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'create-permissions',
    title: 'Create RBAC Permission Rules',
    description: `
Assigns permission rules to RBAC roles. The change takes effect immediately.
The rules are added in one request; the backend rejects the whole request if any rule is invalid or already exists.
    `,
    attributes: {
      destructive: false,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        z.object({
          permissions: z
            .array(
              permissionRuleSchema(z).extend({
                entityReference: roleEntityRefSchema(z).describe(
                  'Full entity reference of the role to assign the rule to, e.g. role:default/developers.',
                ),
              }),
            )
            .min(1)
            .describe('Permission rules to add.'),
        }),
      output: z =>
        z.object({
          roleEntityRefs: z
            .array(z.string())
            .describe('Roles the submitted rules were assigned to.'),
          status: z
            .number()
            .describe(
              'HTTP status returned by the RBAC backend: 201 when the rules were added.',
            ),
        }),
    },
    examples: [
      {
        title: 'Allow a role to read catalog entities',
        input: {
          permissions: [
            {
              entityReference: 'role:default/developers',
              permission: 'catalog-entity',
              policy: 'read',
              effect: 'allow',
            },
          ],
        },
        output: { roleEntityRefs: ['role:default/developers'], status: 201 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { permissions } = input;
      const roleEntityRefs = [
        ...new Set(permissions.map(p => p.entityReference)),
      ];
      logger.info(
        `Creating ${
          permissions.length
        } RBAC permission rule(s) for ${roleEntityRefs.join(', ')}`,
      );

      // One POST with the whole rule list, so the backend's own batch,
      // duplicate and source checks apply. The rules are never read back.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'POST',
        path: ['policies'],
        body: permissions,
      });

      return { output: { roleEntityRefs, status } };
    },
  });
};
