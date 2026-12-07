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
  PullRequestCIStates,
  SourceErrorCodes,
  type PullRequest,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  PullRequestProviderError,
  type GetPullRequestOptions,
  type ListPullRequestsOptions,
  type PullRequestProvider,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';

// The development backend runs outside Jest, so this provider must not use Jest mocks.
export function createFixturePullRequestProvider(
  type: string,
  pullRequests: PullRequest[] = [],
  ownedRepositoryPullRequests: PullRequest[] = [],
): PullRequestProvider {
  return {
    type,
    async listPullRequests({
      host,
      limit,
      ownedRepositories,
    }: ListPullRequestsOptions) {
      const items = [
        ...pullRequests,
        ...ownedRepositoryPullRequests.filter(
          pullRequest =>
            pullRequest.host === host &&
            ownedRepositories.includes(pullRequest.repo),
        ),
      ];
      return {
        items: items.slice(0, limit),
        truncated: items.length > limit,
      };
    },
    async getPullRequest({
      host,
      repo,
      number,
      commentsLimit,
    }: GetPullRequestOptions) {
      const pullRequest = [
        ...pullRequests,
        ...ownedRepositoryPullRequests,
      ].find(
        item =>
          item.host === host && item.repo === repo && item.number === number,
      );
      if (!pullRequest) {
        throw new PullRequestProviderError(
          SourceErrorCodes.NOT_FOUND,
          `Pull request not found in provider: ${host}/${repo}#${number}`,
        );
      }
      const comments = [
        {
          id: `${pullRequest.id}/comment/1`,
          author: pullRequest.author,
          body: 'Comment body',
          createdAt: pullRequest.updatedAt,
        },
      ];
      return {
        ...pullRequest,
        description: `Description of '${pullRequest.title}'`,
        ciStatus: { state: PullRequestCIStates.Success },
        comments: comments.slice(0, commentsLimit),
        commentsTruncated: comments.length > commentsLimit,
      };
    },
  };
}
