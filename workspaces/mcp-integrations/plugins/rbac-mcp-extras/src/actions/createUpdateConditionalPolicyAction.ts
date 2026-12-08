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
} from './schemas';

export const createUpdateConditionalPolicyAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'update-conditional-policy',
    title: 'Update RBAC Conditional Policy',
    description: `
Replaces an existing RBAC conditional policy, identified by its ID (see get-role). The change takes effect immediately.
All policy fields must be given; a policy from get-role can be edited and passed back.
    `,
    attributes: {
      destructive: true,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        conditionalPolicyWriteSchema(z).extend({
          id: conditionalPolicyIdSchema(z).describe(
            'Identifier of the conditional policy to update, as returned by get-role.',
          ),
        }),
      output: z =>
        z.object({
          id: z.number().describe('Identifier of the updated policy.'),
          status: z
            .number()
            .describe(
              'HTTP status returned by the RBAC backend: 200 when the policy was updated.',
            ),
        }),
    },
    examples: [
      {
        title: 'Restrict a conditional policy to owned components',
        input: {
          id: 1,
          roleEntityRef: 'role:default/developers',
          pluginId: 'catalog',
          resourceType: 'catalog-entity',
          permissionMapping: ['update', 'delete'],
          conditions: {
            allOf: [
              {
                rule: 'IS_ENTITY_OWNER',
                resourceType: 'catalog-entity',
                params: { claims: ['group:default/dev-team'] },
              },
              {
                rule: 'IS_ENTITY_KIND',
                resourceType: 'catalog-entity',
                params: { kinds: ['Component'] },
              },
            ],
          },
        },
        output: { id: 1, status: 200 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { id, ...policy } = input;
      logger.info(`Updating RBAC conditional policy ${id}`);

      // One PUT that replaces the policy with the caller's values. The current
      // policy is never fetched or merged here, and a rejected update is never
      // replaced by an unconditional rule.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'PUT',
        path: ['roles', 'conditions', String(id)],
        body: { ...policy, result: 'CONDITIONAL' },
      });

      return { output: { id, status } };
    },
  });
};
