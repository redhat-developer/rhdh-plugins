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
import { parseBackendResponse, pluginConditionRulesSchema } from './schemas';

export const createListConditionRulesAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'list-condition-rules',
    title: 'List RBAC Condition Rules',
    description: `
Lists the conditional rules exposed by each plugin, with their resource type and parameter schema.
Use these to build conditional policies.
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
            .array(pluginConditionRulesSchema(z))
            .describe('Condition rules grouped by plugin.'),
        }),
    },
    examples: [
      {
        title: 'List condition rules',
        input: {},
        output: {
          plugins: [
            {
              pluginId: 'catalog',
              rules: [
                {
                  name: 'IS_ENTITY_OWNER',
                  description: 'Allow entities owned by a specified claim',
                  resourceType: 'catalog-entity',
                  paramsSchema: {
                    type: 'object',
                    properties: {
                      claims: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['claims'],
                  },
                },
              ],
            },
          ],
        },
      },
    ],
    action: async ({ credentials, logger }) => {
      logger.info('Listing RBAC condition rules');

      const { body } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        path: ['plugins', 'condition-rules'],
      });

      const plugins = parseBackendResponse(
        z => z.array(pluginConditionRulesSchema(z)),
        body,
      );

      return { output: { plugins } };
    },
  });
};
