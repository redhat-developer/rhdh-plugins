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

import { ThresholdConfig } from '@red-hat-developer-hub/backstage-plugin-scorecard-common';

export const GITHUB_METRIC = 'github';

export const GITHUB_PROVIDER_IDS = {
  /** Legacy single-metric provider id; keep for existing app-config keys. */
  OPEN_PRS: `${GITHUB_METRIC}.openPRs`,
  ISSUES: `${GITHUB_METRIC}.issues`,
  PULL_REQUESTS: `${GITHUB_METRIC}.pullRequests`,
  ACTIONS: `${GITHUB_METRIC}.actions`,
  PR_LIFECYCLE: `${GITHUB_METRIC}.prLifecycle`,
  PR_PASS_RATE: `${GITHUB_METRIC}.prPassRate`,
} as const;

export const GITHUB_ISSUES_METRIC_IDS = {
  OPEN_ISSUES: `${GITHUB_METRIC}.openIssues`,
  OPENED_ISSUES_7D: `${GITHUB_METRIC}.openedIssues7d`,
  CLOSED_ISSUES_7D: `${GITHUB_METRIC}.closedIssues7d`,
} as const;

export const GITHUB_PULL_REQUESTS_METRIC_IDS = {
  OPENED_PRS_7D: `${GITHUB_METRIC}.openedPRs7d`,
  CLOSED_PRS_7D: `${GITHUB_METRIC}.closedPRs7d`,
} as const;

export const GITHUB_ACTIONS_METRIC_IDS = {
  STARTED_7D: `${GITHUB_METRIC}.actionsStarted7d`,
  SUCCESSFUL_7D: `${GITHUB_METRIC}.actionsSuccessful7d`,
  FAILED_7D: `${GITHUB_METRIC}.actionsFailed7d`,
  SUCCESS_RATIO_7D: `${GITHUB_METRIC}.actionsSuccessRatio7d`,
  SUCCESS_RATIO_24H: `${GITHUB_METRIC}.actionsSuccessRatio24h`,
} as const;

export const GITHUB_PR_LIFECYCLE_METRIC_IDS = {
  TIME_TO_REVIEW: `${GITHUB_METRIC}.timeToReview`,
  TIME_TO_APPROVE: `${GITHUB_METRIC}.timeToApprove`,
  TIME_TO_MERGE: `${GITHUB_METRIC}.timeToMerge`,
} as const;

export const GITHUB_PR_PASS_RATE_METRIC_IDS = {
  FIRST_TIME_PASS_RATE_7D: `${GITHUB_METRIC}.prCiFirstTimePassRate7d`,
  FIRST_TIME_PASS_RATE_24H: `${GITHUB_METRIC}.prCiFirstTimePassRate24h`,
} as const;

export const GITHUB_PERCENTAGE_THRESHOLDS: ThresholdConfig = {
  rules: [
    { key: 'success', expression: '>=80' },
    { key: 'warning', expression: '>=50' },
    { key: 'error', expression: '<50' },
  ],
};

export const GITHUB_ACTIVITY_THRESHOLDS: ThresholdConfig = {
  rules: [
    { key: 'success', expression: '>0' },
    { key: 'warning', expression: '<=0' },
  ],
};

/** High closed volume indicates healthy throughput. */
export const GITHUB_THROUGHPUT_THRESHOLDS: ThresholdConfig = {
  rules: [
    { key: 'success', expression: '>50' },
    { key: 'warning', expression: '10-50' },
    { key: 'error', expression: '<10' },
  ],
};

export const GITHUB_FAILED_COUNT_THRESHOLDS: ThresholdConfig = {
  rules: [
    { key: 'success', expression: '<10' },
    { key: 'warning', expression: '10-50' },
    { key: 'error', expression: '>50' },
  ],
};

export const GITHUB_DURATION_THRESHOLDS: ThresholdConfig = {
  rules: [
    { key: 'success', expression: '<7' },
    { key: 'warning', expression: '7-14' },
    { key: 'error', expression: '>14' },
  ],
};
