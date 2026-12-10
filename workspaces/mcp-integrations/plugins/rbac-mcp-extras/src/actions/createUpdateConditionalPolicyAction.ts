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
import { resolveConditionalPolicyId } from './resolveConditionalPolicyId';
import {
  conditionalPolicyIdSchema,
  conditionalPolicyTargetSchema,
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
Replaces an existing RBAC conditional policy. The change takes effect immediately.
Provide either its ID or a selector for the existing policy, and supply the complete replacement.
    `,
    attributes: {
      destructive: true,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        conditionalPolicyWriteSchema(z).merge(conditionalPolicyTargetSchema(z)),
      output: z =>
        z.object({
          id: conditionalPolicyIdSchema(z).describe(
            'Identifier of the updated policy.',
          ),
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
          selector: {
            roleEntityRef: 'role:default/developers',
            pluginId: 'catalog',
            resourceType: 'catalog-entity',
            action: 'delete',
            permissionName: 'catalog.entity.delete',
          },
          roleEntityRef: 'role:default/developers',
          pluginId: 'catalog',
          resourceType: 'catalog-entity',
          permissionMapping: [
            { name: 'catalog.entity.refresh', action: 'update' },
            { name: 'catalog.entity.delete', action: 'delete' },
          ],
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
      const { id: inputId, selector, ...policy } = input;
      const id = await resolveConditionalPolicyId(
        { id: inputId, selector },
        { auth, discovery, fetchApi, credentials },
      );
      logger.info(`Updating RBAC conditional policy ${id}`);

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
