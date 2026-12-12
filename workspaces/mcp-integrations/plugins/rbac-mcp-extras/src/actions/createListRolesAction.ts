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
import { parseBackendResponse, roleSchema } from './schemas';

export const createListRolesAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'list-roles',
    title: 'List RBAC Roles',
    description: `
Lists the RBAC roles visible to the caller, with their members and metadata such as the policy source.
An empty list means no roles are visible; a permission error means the caller cannot read roles.
    `,
    attributes: {
      destructive: false,
      readOnly: true,
      idempotent: true,
    },
    schema: {
      input: z => z.object({}),
      output: z =>
        z.object({
          roles: z
            .array(roleSchema(z))
            .describe('Roles visible to the caller.'),
        }),
    },
    examples: [
      {
        title: 'List visible roles',
        input: {},
        output: {
          roles: [
            {
              name: 'role:default/developers',
              memberReferences: ['group:default/dev-team'],
              metadata: {
                source: 'rest',
                description: 'Developer access',
              },
            },
          ],
        },
      },
    ],
    action: async ({ credentials, logger }) => {
      logger.info('Listing RBAC roles');

      const { body } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        path: ['roles'],
      });

      const roles = parseBackendResponse(z => z.array(roleSchema(z)), body);

      return { output: { roles } };
    },
  });
};
