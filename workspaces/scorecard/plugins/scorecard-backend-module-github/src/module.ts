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
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import {
  scorecardCollectorsExtensionPoint,
  scorecardMetricsExtensionPoint,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubClient } from './github/GithubClient';
import { GithubDeploymentPullRequestsCollector } from './collectors/GithubDeploymentPullRequestsCollector';
import { GithubDeploymentWorkflowRunsCollector } from './collectors/GithubDeploymentWorkflowRunsCollector';
import { GithubDeploymentsCollector } from './collectors/GithubDeploymentsCollector';
import { GithubOpenPRsProvider } from './metricProviders/GithubOpenPRsProvider';
import { GithubIssuesProvider } from './metricProviders/GithubIssuesProvider';
import { GithubPullRequestsProvider } from './metricProviders/GithubPullRequestsProvider';
import { GithubActionsProvider } from './metricProviders/GithubActionsProvider';
import { GithubPRLifecycleProvider } from './metricProviders/GithubPRLifecycleProvider';
import { GithubPRPassRateProvider } from './metricProviders/GithubPRPassRateProvider';

/** @public */
export const scorecardModuleGithub = createBackendModule({
  pluginId: 'scorecard',
  moduleId: 'github',
  register(reg) {
    reg.registerInit({
      deps: {
        collectors: scorecardCollectorsExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        metrics: scorecardMetricsExtensionPoint,
      },
      async init({ collectors, config, logger, metrics }) {
        collectors.addCollector(
          GithubDeploymentsCollector.fromConfig(config, { logger }),
          GithubDeploymentWorkflowRunsCollector.fromConfig(config, { logger }),
          GithubDeploymentPullRequestsCollector.fromConfig(config, { logger }),
        );

        const githubClient = new GithubClient(config, logger);

        metrics.addMetricProvider(
          GithubOpenPRsProvider.fromConfig(config, { logger }),
          GithubIssuesProvider.create(githubClient),
          GithubPullRequestsProvider.create(githubClient),
          GithubActionsProvider.create(githubClient),
          GithubPRLifecycleProvider.create(githubClient),
          GithubPRPassRateProvider.create(githubClient),
        );
      },
    });
  },
});
