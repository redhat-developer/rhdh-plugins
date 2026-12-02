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

import { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';
import { ThresholdConfig } from '@red-hat-developer-hub/backstage-plugin-scorecard-common';

export interface Config {
  /** Configuration for scorecard plugin */
  scorecard?: {
    /** Metric providers calculate one or more metrics on a schedule. */
    metricProviders?: {
      /** Github datasource configuration */
      github?: {
        /** Shipped open PRs provider (`github.openPRs`) — keep config path stable */
        openPRs?: {
          /** How often github.openPRs metrics will be calculated */
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          /** How github.openPRs metric values are categorized */
          thresholds?: ThresholdConfig;
        };
        /** Issues metrics provider (`github.issues`) */
        issues?: {
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          thresholds?: ThresholdConfig;
          /** Per-metric configuration. Keys are local metric names (no datasource prefix). */
          metrics?: {
            [metricName: string]: {
              thresholds?: ThresholdConfig;
            };
          };
        };
        /** Windowed pull request count provider (`github.pullRequests`) */
        pullRequests?: {
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          thresholds?: ThresholdConfig;
          metrics?: {
            [metricName: string]: {
              thresholds?: ThresholdConfig;
            };
          };
        };
        /** GitHub Actions metrics provider (`github.actions`) */
        actions?: {
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          thresholds?: ThresholdConfig;
          metrics?: {
            [metricName: string]: {
              thresholds?: ThresholdConfig;
            };
          };
        };
        /** PR lifecycle timing provider (`github.prLifecycle`) */
        prLifecycle?: {
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          thresholds?: ThresholdConfig;
          metrics?: {
            [metricName: string]: {
              thresholds?: ThresholdConfig;
            };
          };
        };
        /** PR CI first-time pass rate provider (`github.prPassRate`) */
        prPassRate?: {
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          thresholds?: ThresholdConfig;
          metrics?: {
            [metricName: string]: {
              thresholds?: ThresholdConfig;
            };
          };
        };
      };
    };
  };
}
