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

import { PageBlueprint } from '@backstage/frontend-plugin-api';

import { sbomReadPredicate } from '../permissionPredicates';
import { coverageRouteRef } from '../routes';

const CoverageIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 2 3 6v6c0 5 4.2 8.6 9 10 4.8-1.4 9-5 9-10V6l-9-4Zm-1.2 13.2-3.3-3.3 1.4-1.4 1.9 1.9 4.9-4.9 1.4 1.4-6.3 6.3Z" />
  </svg>
);

/** Catalog-wide view of which components are wired to a Security remediation SBOM. */
export const securityRemediationCoveragePage = PageBlueprint.make({
  name: 'coverage',
  if: sbomReadPredicate,
  params: {
    path: '/security-remediation/coverage',
    title: 'Security remediation coverage',
    icon: <CoverageIcon />,
    routeRef: coverageRouteRef,
    loader: () =>
      import('../components/CoveragePage').then(m => <m.CoveragePage />),
  },
});
