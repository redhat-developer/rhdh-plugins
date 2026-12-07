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

export const createUpdatePermissionsAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'update-permissions',
    title: 'Update RBAC Permission Rules',
    description: `
Replaces permission rules of an RBAC role with new rules. The change takes effect immediately.
oldPolicy must list existing rules (see get-role) and may not have more rules than newPolicy.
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
          oldPolicy: z
            .array(permissionRuleSchema(z))
            .min(1)
            .describe(
              'Existing rules of the role to replace. Each must still exist, otherwise the backend rejects the update.',
            ),
          newPolicy: z
            .array(permissionRuleSchema(z))
            .min(1)
            .describe(
              'Rules that replace oldPolicy. Must have at least as many rules as oldPolicy.',
            ),
        }),
      output: z =>
        z.object({
          roleEntityRef: z.string().describe('Role whose rules were updated.'),
          status: z
            .number()
            .describe(
              'HTTP status returned by the RBAC backend: 200 when updated, 204 when oldPolicy and newPolicy are identical.',
            ),
        }),
    },
    examples: [
      {
        title: 'Change a rule from allow to deny',
        input: {
          roleEntityRef: 'role:default/developers',
          oldPolicy: [
            { permission: 'catalog-entity', policy: 'delete', effect: 'allow' },
          ],
          newPolicy: [
            { permission: 'catalog-entity', policy: 'delete', effect: 'deny' },
          ],
        },
        output: { roleEntityRef: 'role:default/developers', status: 200 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { roleEntityRef, oldPolicy, newPolicy } = input;
      const { kind, namespace, name } = parseRoleEntityRef(roleEntityRef);
      logger.info(`Updating RBAC permission rules of ${roleEntityRef}`);

      // One PUT with the caller's old and new rules. The old rules are never
      // fetched here, and batches the backend does not support are rejected
      // by it rather than split into several requests.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'PUT',
        path: ['policies', kind, namespace, name],
        body: { oldPolicy, newPolicy },
      });

      return { output: { roleEntityRef, status } };
    },
  });
};
