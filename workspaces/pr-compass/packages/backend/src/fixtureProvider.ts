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
  PullRequestBadges,
  PullRequestCIStates,
  ScmUserAccountTypes,
  SourceErrorCodes,
  type PullRequest,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  PullRequestProviderError,
  prCompassProvidersExtensionPoint,
  type GetPullRequestOptions,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';

const badges = [
  PullRequestBadges.NeedsReview,
  PullRequestBadges.InProgress,
  PullRequestBadges.MergeReady,
];

function fixturePullRequests(
  host: string,
  count: number,
  startedAt: number,
): PullRequest[] {
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    const isPlatform = index % 2 === 0;
    const repo = isPlatform ? 'acme/platform' : 'acme/docs';
    return {
      id: `${host}/${repo}#${number}`,
      provider: 'github',
      host,
      repo,
      number,
      title: `Fixture pull request ${number}`,
      url: `https://${host}/${repo}/pull/${number}`,
      updatedAt: new Date(startedAt - number * 60_000).toISOString(),
      badge: badges[index % badges.length],
      author: {
        id: String(index % 2),
        accountType: ScmUserAccountTypes.User,
        username: isPlatform ? 'maya' : 'alex',
        displayName: isPlatform ? 'Maya Chen' : 'Alex Smith',
      },
    };
  });
}

export default createBackendModule({
  pluginId: 'pr-compass',
  moduleId: 'development-fixtures',
  register(reg) {
    reg.registerInit({
      deps: {
        config: coreServices.rootConfig,
        providers: prCompassProvidersExtensionPoint,
      },
      async init({ config, providers }) {
        if (!config.getOptionalBoolean('prCompassFixtures.enabled')) {
          return;
        }

        const failEnterprise = config.getOptionalBoolean(
          'prCompassFixtures.failEnterprise',
        );
        const startedAt = Date.now();
        const itemsByHost = new Map([
          ['github.com', fixturePullRequests('github.com', 28, startedAt)],
          [
            'github.example.test',
            fixturePullRequests('github.example.test', 35, startedAt),
          ],
        ]);

        providers.addPullRequestProvider({
          type: 'github',
          async listPullRequests({ host, limit }) {
            if (failEnterprise && host === 'github.example.test')
              throw new Error('Fixture source unavailable');
            const pullRequests = itemsByHost.get(host) ?? [];
            return {
              items: pullRequests.slice(0, limit),
              truncated: pullRequests.length > limit,
            };
          },
          async getPullRequest({
            host,
            repo,
            number,
            commentsLimit,
          }: GetPullRequestOptions) {
            const pullRequest = (itemsByHost.get(host) ?? []).find(
              item => item.repo === repo && item.number === number,
            );
            if (!pullRequest) {
              throw new PullRequestProviderError(
                SourceErrorCodes.NOT_FOUND,
                `Pull request not found in fixtures: ${host}/${repo}#${number}`,
              );
            }
            const comments = [
              {
                id: `${pullRequest.id}/comment/1`,
                author: pullRequest.author,
                body: 'Fixture comment body',
                createdAt: pullRequest.updatedAt,
              },
            ];
            return {
              ...pullRequest,
              description: `Description of '${pullRequest.title}'`,
              ciStatus: { state: PullRequestCIStates.Success },
              comments: comments.slice(-commentsLimit),
              commentsTruncated: comments.length > commentsLimit,
            };
          },
        });
      },
    });
  },
});
