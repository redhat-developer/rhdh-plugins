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
import { parseBackendResponse, pluginPermissionsSchema } from './schemas';

export const createListPermissionsAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'list-permissions',
    title: 'List RBAC Permission Definitions',
    description: `
Lists the permission definitions exposed by each plugin, which can be used in RBAC permission rules.
These are available definitions, not the rules assigned to a role (use get-role for those).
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
          plugins: z
            .array(pluginPermissionsSchema(z))
            .describe('Permission definitions grouped by plugin.'),
        }),
    },
    examples: [
      {
        title: 'List permission definitions',
        input: {},
        output: {
          plugins: [
            {
              pluginId: 'catalog',
              policies: [
                {
                  name: 'catalog.entity.read',
                  policy: 'read',
                  resourceType: 'catalog-entity',
                },
                { name: 'catalog.entity.create', policy: 'create' },
              ],
            },
          ],
        },
      },
    ],
    action: async ({ credentials, logger }) => {
      logger.info('Listing RBAC permission definitions');

      const { body } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        path: ['plugins', 'policies'],
      });

      const plugins = parseBackendResponse(
        z => z.array(pluginPermissionsSchema(z)),
        body,
      );

      return { output: { plugins } };
    },
  });
};
