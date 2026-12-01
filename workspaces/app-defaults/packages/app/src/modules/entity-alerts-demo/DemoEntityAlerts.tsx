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

import { Alert } from '@backstage/ui';

/**
 * Demo Overview alerts use the same {@link Alert} from `@backstage/ui` as the
 * catalog system warnings (`EntityRelationWarning`, `EntityOrphanWarning`).
 */

/** Stand-in for a Scorecard failing-metrics Overview alert (danger). */
export const ScorecardDemoAlert = () => (
  <Alert
    status="danger"
    icon
    title="Scorecard: 2 metrics failing"
    description="Demo scorecard alert via entity-alert:app/demo-scorecard. GitHub open PRs and code coverage are below threshold."
  />
);

/** Stand-in for a Topology permission / workload Overview alert (warning). */
export const TopologyDemoAlert = () => (
  <Alert
    status="warning"
    icon
    title="Topology: Missing Permission"
    description="Demo topology alert via entity-alert:app/demo-topology. Grant kubernetes.clusters.read and kubernetes.resources.read to view Topology."
  />
);

/** Stand-in for a Kubernetes cluster-info Overview alert (info). */
export const KubernetesDemoAlert = () => (
  <Alert
    status="info"
    icon
    title="Kubernetes: Cluster info"
    description="Demo kubernetes alert via entity-alert:app/demo-kubernetes. Cluster status is available on the Kubernetes entity tab."
  />
);
