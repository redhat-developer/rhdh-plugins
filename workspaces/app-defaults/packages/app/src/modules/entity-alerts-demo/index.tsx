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
import { EntityAlertBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

/**
 * Demo Overview entity alerts for the local app-defaults app. Exercises the
 * `EntityAlertBlueprint` / `alerts` mount next to built-in system warnings —
 * same pattern as drawer / sidebar / template-card demos.
 */
const scorecardAlert = EntityAlertBlueprint.make({
  name: 'demo-scorecard',
  params: {
    filter: 'kind:component',
    loader: async () => {
      const { ScorecardDemoAlert } = await import('./DemoEntityAlerts');
      return <ScorecardDemoAlert />;
    },
  },
});

const topologyAlert = EntityAlertBlueprint.make({
  name: 'demo-topology',
  params: {
    filter: 'kind:component',
    loader: async () => {
      const { TopologyDemoAlert } = await import('./DemoEntityAlerts');
      return <TopologyDemoAlert />;
    },
  },
});

const kubernetesAlert = EntityAlertBlueprint.make({
  name: 'demo-kubernetes',
  params: {
    filter: 'kind:component',
    loader: async () => {
      const { KubernetesDemoAlert } = await import('./DemoEntityAlerts');
      return <KubernetesDemoAlert />;
    },
  },
});

export const entityAlertsDemoModule = createFrontendModule({
  pluginId: 'app',
  extensions: [scorecardAlert, topologyAlert, kubernetesAlert],
});
