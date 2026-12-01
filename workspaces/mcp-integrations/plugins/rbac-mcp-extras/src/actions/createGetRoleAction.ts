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
import { NotFoundError } from '@backstage/errors';
import { RbacActionOptions, rbacRequest } from './rbacRequest';
import {
  conditionalPolicySchema,
  parseBackendResponse,
  parseRoleEntityRef,
  roleEntityRefSchema,
  rolePermissionSchema,
  roleSchema,
} from './schemas';

export const createGetRoleAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'get-role',
    title: 'Get RBAC Role',
    description: `
Returns an RBAC role's members, metadata, assigned permission rules and conditional policies (with their IDs).
Fails if the role is not visible or any of the underlying reads fails. The result is not an atomic snapshot.
    `,
    attributes: {
      destructive: false,
      readOnly: true,
      idempotent: true,
    },
    schema: {
      input: z =>
        z.object({
          roleEntityRef: roleEntityRefSchema(z),
        }),
      output: z =>
        z.object({
          role: roleSchema(z),
          permissions: z
            .array(rolePermissionSchema(z))
            .describe('Permission rules assigned to the role.'),
          conditionalPolicies: z
            .array(conditionalPolicySchema(z))
            .describe('Conditional policies assigned to the role.'),
        }),
    },
    examples: [
      {
        title: 'Inspect a role',
        input: { roleEntityRef: 'role:default/developers' },
        output: {
          role: {
            name: 'role:default/developers',
            memberReferences: ['group:default/dev-team'],
            metadata: { source: 'rest' },
          },
          permissions: [
            {
              entityReference: 'role:default/developers',
              permission: 'catalog-entity',
              policy: 'read',
              effect: 'allow',
              metadata: { source: 'rest' },
            },
          ],
          conditionalPolicies: [
            {
              id: 1,
              roleEntityRef: 'role:default/developers',
              result: 'CONDITIONAL',
              pluginId: 'catalog',
              resourceType: 'catalog-entity',
              permissionMapping: ['delete'],
              conditions: {
                rule: 'IS_ENTITY_OWNER',
                resourceType: 'catalog-entity',
                params: { claims: ['group:default/dev-team'] },
              },
            },
          ],
        },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { roleEntityRef } = input;
      const { kind, namespace, name } = parseRoleEntityRef(roleEntityRef);
      logger.info(`Fetching RBAC role ${roleEntityRef}`);

      const request = (
        path: string[],
        query?: Record<string, string>,
      ): Promise<unknown> =>
        rbacRequest({
          auth,
          discovery,
          fetchApi,
          credentials,
          path,
          query,
        }).then(response => response.body);

      // The role read establishes that the role exists and is visible to the
      // caller. A hidden or missing role fails the whole action.
      const roleBody = await request(['roles', kind, namespace, name]);
      const role = parseBackendResponse(
        z => z.array(roleSchema(z)),
        roleBody,
      ).find(r => r.name === roleEntityRef);
      if (!role) {
        throw new NotFoundError(
          'The requested RBAC resource was not found or is not visible to the caller.',
        );
      }

      // The role-specific policies endpoint responds 404 both for a role
      // without rules and for a hidden role, so the authorized collection
      // filtered to this role is used instead. An empty result is
      // authoritative only because the role read above succeeded.
      const [policiesBody, conditionsBody] = await Promise.all([
        request(['policies'], { entityRef: roleEntityRef }),
        request(['roles', 'conditions'], { roleEntityRef }),
      ]);

      // Only assignments that belong to the requested role are returned.
      const permissions = parseBackendResponse(
        z => z.array(rolePermissionSchema(z)),
        policiesBody,
      ).filter(p => p.entityReference === roleEntityRef);
      const conditionalPolicies = parseBackendResponse(
        z => z.array(conditionalPolicySchema(z)),
        conditionsBody,
      ).filter(c => c.roleEntityRef === roleEntityRef);

      return { output: { role, permissions, conditionalPolicies } };
    },
  });
};
