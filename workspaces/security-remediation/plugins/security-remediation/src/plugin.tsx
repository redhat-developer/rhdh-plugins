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

import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

import { securityRemediationApi } from './api';
import { securityRemediationCoveragePage } from './extensions/coveragePage';
import { securityRemediationEntityContent } from './extensions/entityContent';
import {
  securityRemediationAdvisoriesWidget,
  securityRemediationHomeWidget,
  securityRemediationRhdhAdvisoriesWidget,
  securityRemediationRhdhHomeWidget,
} from './extensions/homeWidget';
import { coverageRouteRef, rootRouteRef } from './routes';

/**
 * Security remediation frontend plugin.
 *
 * @public
 */
export const securityRemediationPlugin = createFrontendPlugin({
  pluginId: 'security-remediation',
  extensions: [
    securityRemediationApi,
    securityRemediationEntityContent,
    securityRemediationCoveragePage,
    securityRemediationHomeWidget,
    securityRemediationRhdhHomeWidget,
    securityRemediationAdvisoriesWidget,
    securityRemediationRhdhAdvisoriesWidget,
  ],
  routes: {
    root: rootRouteRef,
    coverage: coverageRouteRef,
  },
});
