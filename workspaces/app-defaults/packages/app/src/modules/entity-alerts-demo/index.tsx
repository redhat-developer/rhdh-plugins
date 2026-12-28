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

import { createFrontendModule } from '@backstage/frontend-plugin-api';
import {
  EntityAlert,
  EntityAlertBlueprint,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

/**
 * Local NFS overlays that attach Overview `entity-alert`s onto the Scorecard,
 * Topology, and Kubernetes plugins (same pattern real plugins would use).
 */

/** `entity-alert:scorecard/demo-failing-metrics` */
export const scorecardAlertsDemoModule = createFrontendModule({
  pluginId: 'scorecard',
  extensions: [
    EntityAlertBlueprint.make({
      name: 'demo-failing-metrics',
      params: {
        routePath: '/scorecard',
        filter: 'kind:component',
        loader: async () => {
          const { scorecardDemoAlertProps } = await import(
            './DemoEntityAlerts'
          );
          return <EntityAlert {...scorecardDemoAlertProps} />;
        },
      },
    }),
  ],
});

/** `entity-alert:topology/demo-workload-warning` */
export const topologyAlertsDemoModule = createFrontendModule({
  pluginId: 'topology',
  extensions: [
    EntityAlertBlueprint.make({
      name: 'demo-workload-warning',
      params: {
        routePath: '/topology',
        filter: 'kind:component',
        loader: async () => {
          const { topologyDemoAlertProps } = await import('./DemoEntityAlerts');
          return <EntityAlert {...topologyDemoAlertProps} />;
        },
      },
    }),
  ],
});

/** `entity-alert:kubernetes/demo-cluster-info` */
export const kubernetesAlertsDemoModule = createFrontendModule({
  pluginId: 'kubernetes',
  extensions: [
    EntityAlertBlueprint.make({
      name: 'demo-cluster-info',
      params: {
        routePath: '/kubernetes',
        filter: 'kind:component',
        loader: async () => {
          const { kubernetesDemoAlertProps } = await import(
            './DemoEntityAlerts'
          );
          return <EntityAlert {...kubernetesDemoAlertProps} />;
        },
      },
    }),
  ],
});
