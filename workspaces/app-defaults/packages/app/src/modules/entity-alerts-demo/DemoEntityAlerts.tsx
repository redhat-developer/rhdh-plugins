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
  EntityAlert,
  type EntityAlertProps,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

/**
 * Stand-ins for alerts Scorecard / Topology / Kubernetes would contribute
 * via {@link EntityAlert} + `EntityAlertBlueprint`.
 */

export const scorecardDemoAlertProps: EntityAlertProps = {
  plugin: 'Scorecard',
  type: 'warning',
  title: '2 metrics failing',
  description:
    'Demo scorecard alert via entity-alert:scorecard/demo-failing-metrics. GitHub open PRs and code coverage are below threshold.',
};

/** Stand-in for a Scorecard failing-metrics Overview alert (critical). */
export const ScorecardDemoAlert = () => (
  <EntityAlert {...scorecardDemoAlertProps} />
);

export const topologyDemoAlertProps: EntityAlertProps = {
  plugin: 'Topology',
  type: 'warning',
  title: 'Missing Permission',
  description:
    'Demo topology alert via entity-alert:topology/demo-workload-warning. Grant kubernetes.clusters.read and kubernetes.resources.read to view Topology.',
};

/** Stand-in for a Topology permission / workload Overview alert (warning). */
export const TopologyDemoAlert = () => (
  <EntityAlert {...topologyDemoAlertProps} />
);

export const kubernetesDemoAlertProps: EntityAlertProps = {
  plugin: 'Kubernetes',
  type: 'info',
  title: 'Cluster info',
  description:
    'Demo kubernetes alert via entity-alert:kubernetes/demo-cluster-info. Cluster status is available on the Kubernetes entity tab.',
};

/** Stand-in for a Kubernetes cluster-info Overview alert (info). */
export const KubernetesDemoAlert = () => (
  <EntityAlert {...kubernetesDemoAlertProps} />
);
