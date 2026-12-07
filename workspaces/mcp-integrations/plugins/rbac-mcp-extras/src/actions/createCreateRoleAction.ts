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
  memberReferencesSchema,
  roleEntityRefSchema,
  roleWriteAcknowledgementSchema,
  roleWriteMetadataSchema,
} from './schemas';

export const createCreateRoleAction = ({
  actionsRegistry,
  auth,
  discovery,
  fetchApi,
}: RbacActionOptions) => {
  actionsRegistry.register({
    name: 'create-role',
    title: 'Create RBAC Role',
    description: `
Creates an RBAC role with the given members and metadata. The change takes effect immediately.
Does not assign permissions. Fails with a conflict if the role or a membership already exists.
    `,
    attributes: {
      destructive: false,
      readOnly: false,
      idempotent: false,
    },
    schema: {
      input: z =>
        z.object({
          name: roleEntityRefSchema(z),
          memberReferences: memberReferencesSchema(z),
          metadata: roleWriteMetadataSchema(z).optional(),
        }),
      output: z =>
        roleWriteAcknowledgementSchema(z).describe(
          'roleEntityRef is the role entity reference of the created role. status is 201 when created.',
        ),
    },
    examples: [
      {
        title: 'Create a role',
        input: {
          name: 'role:default/developers',
          memberReferences: ['group:default/dev-team'],
          metadata: {
            description: 'Developer access',
            owner: 'group:default/platform',
          },
        },
        output: { roleEntityRef: 'role:default/developers', status: 201 },
      },
    ],
    action: async ({ input, credentials, logger }) => {
      const { name, memberReferences, metadata } = input;
      logger.info(`Creating RBAC role ${name}`);

      // One POST /roles. The backend validates the role, rejects duplicates
      // and roles managed by another source, and records the audit event.
      const { status } = await rbacRequest({
        auth,
        discovery,
        fetchApi,
        credentials,
        method: 'POST',
        path: ['roles'],
        body: { name, memberReferences, ...(metadata && { metadata }) },
      });

      return { output: { roleEntityRef: name, status } };
    },
  });
};
