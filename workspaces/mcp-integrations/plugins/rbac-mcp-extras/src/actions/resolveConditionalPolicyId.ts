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
import { ConflictError, InputError, NotFoundError } from '@backstage/errors';
import {
  NOT_FOUND_OR_NOT_VISIBLE,
  RbacRequestOptions,
  rbacRequest,
} from './rbacRequest';
import {
  ConditionalPolicyTarget,
  conditionalPolicySchema,
  parseBackendResponse,
} from './schemas';

export async function resolveConditionalPolicyId(
  { id, selector }: ConditionalPolicyTarget,
  options: Pick<
    RbacRequestOptions,
    'auth' | 'discovery' | 'fetchApi' | 'credentials'
  >,
): Promise<number> {
  if (id !== undefined && !selector) {
    return id;
  }
  if (id !== undefined || !selector) {
    throw new InputError('Provide exactly one of id or selector.');
  }

  const { action, permissionName, ...scope } = selector;
  const { body } = await rbacRequest({
    ...options,
    path: ['roles', 'conditions'],
    query: { ...scope, actions: action },
  });
  const policies = parseBackendResponse(
    z =>
      z.array(
        conditionalPolicySchema(z).pick({
          id: true,
          roleEntityRef: true,
          pluginId: true,
          resourceType: true,
          permissionMapping: true,
        }),
      ),
    body,
  );
  // Verify the selector locally in case a backend version ignores a filter.
  const matches = policies.filter(
    policy =>
      policy.roleEntityRef === scope.roleEntityRef &&
      policy.pluginId === scope.pluginId &&
      policy.resourceType === scope.resourceType &&
      policy.permissionMapping.some(permission =>
        typeof permission === 'string'
          ? permissionName === undefined && permission === action
          : permission.action === action &&
            (permissionName === undefined ||
              permission.name === permissionName),
      ),
  );
  if (matches.length === 0) {
    throw new NotFoundError(NOT_FOUND_OR_NOT_VISIBLE);
  }
  if (matches.length > 1) {
    throw new ConflictError(
      'The selector matches multiple RBAC conditional policies. Specify a permission name or use a policy ID from get-role.',
    );
  }
  return matches[0].id;
}
