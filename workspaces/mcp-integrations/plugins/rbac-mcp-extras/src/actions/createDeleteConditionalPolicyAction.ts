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
import { conditionalPolicyIdSchema } from './schemas';

export const createDeleteConditionalPolicyAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'delete-conditional-policy',
    title: 'Delete RBAC Conditional Policy',
    description: `
Deletes an RBAC conditional policy, identified by its ID (see get-role). The change takes effect immediately.
    `,
    attributes: {
      destructive: true,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        z.object({
          id: conditionalPolicyIdSchema(z).describe(
            'Identifier of the conditional policy to delete, as returned by get-role.',
          ),
        }),
      output: z =>
        z.object({
          id: z.number().describe('Identifier of the deleted policy.'),
          status: z
            .number()
            .describe(
              'HTTP status returned by the RBAC backend: 204 when the policy was deleted.',
            ),
        }),
    },
    examples: [
      {
        title: 'Delete a conditional policy',
        input: { id: 1 },
        output: { id: 1, status: 204 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { id } = input;
      logger.info(`Deleting RBAC conditional policy ${id}`);

      // One DELETE for the selected policy. Other policies and permission
      // rules of the role are untouched.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'DELETE',
        path: ['roles', 'conditions', String(id)],
      });

      return { output: { id, status } };
    },
  });
};
