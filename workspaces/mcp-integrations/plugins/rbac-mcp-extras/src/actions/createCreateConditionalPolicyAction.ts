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
  conditionalPolicyIdSchema,
  conditionalPolicyWriteSchema,
  parseBackendResponse,
} from './schemas';

export const createCreateConditionalPolicyAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'create-conditional-policy',
    title: 'Create RBAC Conditional Policy',
    description: `
Creates a conditional policy for an RBAC role and returns its ID. The change takes effect immediately.
Use list-condition-rules to find rule names and parameter schemas.
    `,
    attributes: {
      destructive: false,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z => conditionalPolicyWriteSchema(z),
      output: z =>
        z.object({
          id: conditionalPolicyIdSchema(z).describe(
            'Identifier of the created conditional policy, used to update or delete it.',
          ),
          roleEntityRef: z
            .string()
            .describe('Role entity reference the policy was created for.'),
          status: z
            .number()
            .describe(
              'HTTP status returned by the RBAC backend: 201 when the policy was created.',
            ),
        }),
    },
    examples: [
      {
        title: 'Allow a role to delete catalog entities it owns',
        input: {
          roleEntityRef: 'role:default/developers',
          pluginId: 'catalog',
          resourceType: 'catalog-entity',
          permissionMapping: [
            { name: 'catalog.entity.delete', action: 'delete' },
          ],
          conditions: {
            rule: 'IS_ENTITY_OWNER',
            resourceType: 'catalog-entity',
            params: { claims: ['group:default/dev-team'] },
          },
        },
        output: {
          id: 1,
          roleEntityRef: 'role:default/developers',
          status: 201,
        },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { roleEntityRef } = input;
      logger.info(`Creating RBAC conditional policy for ${roleEntityRef}`);

      // One POST with the caller's policy, always as a conditional decision.
      // A rejected policy is never replaced by an unconditional rule, and the
      // policy is never read back.
      const { status, body } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'POST',
        path: ['roles', 'conditions'],
        body: { ...input, result: 'CONDITIONAL' },
      });

      const { id } = parseBackendResponse(
        z => z.object({ id: conditionalPolicyIdSchema(z) }),
        body,
        'POST',
      );

      return { output: { id, roleEntityRef, status } };
    },
  });
};
