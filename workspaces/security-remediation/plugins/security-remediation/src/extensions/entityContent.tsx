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

import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';

import { sbomReadPredicate } from '../permissionPredicates';
import { rootRouteRef } from '../routes';

/** Security remediation tab shown on catalog entity pages. */
export const securityRemediationEntityContent = EntityContentBlueprint.make({
  name: 'entity-content-security-remediation',
  if: sbomReadPredicate,
  params: {
    path: '/security-remediation',
    title: 'Security remediation',
    routeRef: rootRouteRef,
    filter: entity => entity.kind.toLowerCase() === 'component',
    loader: () =>
      import('../components/SecurityRemediationEntityContent').then(m => (
        <m.SecurityRemediationEntityContent />
      )),
  },
});
