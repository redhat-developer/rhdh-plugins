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
import { createCreatePermissionsAction } from './createCreatePermissionsAction';
import { createCreateRoleAction } from './createCreateRoleAction';
import { createDeletePermissionsAction } from './createDeletePermissionsAction';
import { createDeleteRoleAction } from './createDeleteRoleAction';
import { createGetRoleAction } from './createGetRoleAction';
import { createListConditionRulesAction } from './createListConditionRulesAction';
import { createListPermissionsAction } from './createListPermissionsAction';
import { createListRolesAction } from './createListRolesAction';
import { createUpdatePermissionsAction } from './createUpdatePermissionsAction';
import { createUpdateRoleAction } from './createUpdateRoleAction';
import { RbacActionOptions } from './rbacRequest';

export { createCreatePermissionsAction } from './createCreatePermissionsAction';
export { createCreateRoleAction } from './createCreateRoleAction';
export { createDeletePermissionsAction } from './createDeletePermissionsAction';
export { createDeleteRoleAction } from './createDeleteRoleAction';
export { createGetRoleAction } from './createGetRoleAction';
export { createListConditionRulesAction } from './createListConditionRulesAction';
export { createListPermissionsAction } from './createListPermissionsAction';
export { createListRolesAction } from './createListRolesAction';
export { createUpdatePermissionsAction } from './createUpdatePermissionsAction';
export { createUpdateRoleAction } from './createUpdateRoleAction';

export const createRbacActions = (options: RbacActionOptions) => {
  createListRolesAction(options);
  createGetRoleAction(options);
  createListPermissionsAction(options);
  createListConditionRulesAction(options);
  createCreateRoleAction(options);
  createUpdateRoleAction(options);
  createDeleteRoleAction(options);
  createCreatePermissionsAction(options);
  createUpdatePermissionsAction(options);
  createDeletePermissionsAction(options);
};
