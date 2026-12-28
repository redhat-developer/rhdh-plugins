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

import {
  HomePageWidgetBlueprint,
  type HomePageWidgetBlueprintParams,
} from '@backstage/plugin-home-react/alpha';

import { sbomReadPredicate } from '../permissionPredicates';

const params: HomePageWidgetBlueprintParams = {
  name: 'security-remediation-component-health',
  title: 'Security remediation component health',
  description:
    'Catalog-to-SBOM connection status and findings in recently ingested components',
  layout: {
    width: { minColumns: 4, maxColumns: 12, defaultColumns: 4 },
    height: { minRows: 4, maxRows: 10, defaultRows: 5 },
  },
  components: () =>
    import('../components/SecurityRemediationHomeWidget').then(m => ({
      Content: m.SecurityRemediationHomeWidget,
    })),
};

/** Widget for the upstream Backstage Home page used by the demo app. */
export const securityRemediationHomeWidget = HomePageWidgetBlueprint.make({
  name: 'component-health',
  if: sbomReadPredicate,
  params,
});

/** Widget for new and latest advisories on the upstream Home page. */
export const securityRemediationAdvisoriesWidget = HomePageWidgetBlueprint.make(
  {
    name: 'advisories',
    if: sbomReadPredicate,
    params: {
      name: 'security-remediation-advisories',
      title: 'Security advisories',
      description:
        'New advisories published in the last seven days and the latest advisories from the source',
      layout: {
        width: { minColumns: 3, maxColumns: 12, defaultColumns: 4 },
        height: { minRows: 3, maxRows: 10, defaultRows: 5 },
      },
      components: () =>
        import('../components/SecurityRemediationAdvisoriesWidget').then(m => ({
          Content: m.SecurityRemediationAdvisoriesWidget,
        })),
    },
  },
);

/** Advisories widget for the Red Hat Developer Hub homepage extension point. */
export const securityRemediationRhdhAdvisoriesWidget =
  HomePageWidgetBlueprint.make({
    name: 'advisories-rhdh',
    attachTo: { id: 'page:homepage', input: 'widgets' },
    if: sbomReadPredicate,
    params: {
      name: 'security-remediation-advisories',
      title: 'Security advisories',
      description:
        'New advisories published in the last seven days and the latest advisories from the source',
      layout: {
        width: { minColumns: 3, maxColumns: 12, defaultColumns: 4 },
        height: { minRows: 3, maxRows: 10, defaultRows: 5 },
      },
      components: () =>
        import('../components/SecurityRemediationAdvisoriesWidget').then(m => ({
          Content: m.SecurityRemediationAdvisoriesWidget,
        })),
    },
  });

/** Widget for the Red Hat Developer Hub homepage extension point. */
export const securityRemediationRhdhHomeWidget = HomePageWidgetBlueprint.make({
  name: 'component-health-rhdh',
  attachTo: { id: 'page:homepage', input: 'widgets' },
  if: sbomReadPredicate,
  params,
});
