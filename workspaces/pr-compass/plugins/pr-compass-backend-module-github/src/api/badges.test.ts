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

import { PullRequestBadges } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  githubPullRequestNode,
  viewerReview,
} from '../../__fixtures__/githubNode';
import { classifyGithubBadge } from './badges';
import {
  GithubMergeableStates,
  GithubReviewDecisions,
  GithubReviewStates,
  GithubStatusCheckStates,
} from './types';

const MERGE_READY = {
  mergeable: GithubMergeableStates.Mergeable,
  reviewDecision: GithubReviewDecisions.Approved,
  statusCheckRollup: { state: GithubStatusCheckStates.Success },
};

describe('classifyGithubBadge', () => {
  describe('when the pull request requests the user review', () => {
    it('classifies a request without a viewer review as NeedsReview', () => {
      expect(classifyGithubBadge(githubPullRequestNode(), true)).toBe(
        PullRequestBadges.NeedsReview,
      );
    });

    it('classifies a request on a stale review as NeedsReview', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(GithubReviewStates.Approved, {
              onCurrentHead: false,
            }),
          }),
          true,
        ),
      ).toBe(PullRequestBadges.NeedsReview);
    });

    it('classifies a re-request with an approval as NeedsReview', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(GithubReviewStates.Approved),
            ...MERGE_READY,
          }),
          true,
        ),
      ).toBe(PullRequestBadges.NeedsReview);
    });

    it('classifies a re-request with a change request as NeedsReview', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(
              GithubReviewStates.ChangesRequested,
            ),
          }),
          true,
        ),
      ).toBe(PullRequestBadges.NeedsReview);
    });

    it('classifies a re-request with a comment as NeedsReview', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(GithubReviewStates.Commented),
          }),
          true,
        ),
      ).toBe(PullRequestBadges.NeedsReview);
    });

    it('classifies a requested draft as InProgress', () => {
      expect(
        classifyGithubBadge(githubPullRequestNode({ isDraft: true }), true),
      ).toBe(PullRequestBadges.InProgress);
    });
  });

  describe('when no review is requested', () => {
    it('classifies an approved, green pull request as MergeReady', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(GithubReviewStates.Approved),
            ...MERGE_READY,
          }),
          false,
        ),
      ).toBe(PullRequestBadges.MergeReady);
    });

    it('classifies an approved pull request in a repository without required reviews as MergeReady', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(GithubReviewStates.Approved),
            ...MERGE_READY,
            reviewDecision: null,
          }),
          false,
        ),
      ).toBe(PullRequestBadges.MergeReady);
    });

    it('classifies an approved pull request with an outstanding change request from someone else as InProgress', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(GithubReviewStates.Approved),
            ...MERGE_READY,
            reviewDecision: GithubReviewDecisions.ChangesRequested,
          }),
          false,
        ),
      ).toBe(PullRequestBadges.InProgress);
    });

    it.each([
      ['merge conflicts', { mergeable: GithubMergeableStates.Conflicting }],
      ['an unknown merge state', { mergeable: GithubMergeableStates.Unknown }],
      [
        'required reviews missing',
        { reviewDecision: GithubReviewDecisions.ReviewRequired },
      ],
      [
        'failing checks',
        { statusCheckRollup: { state: GithubStatusCheckStates.Failure } },
      ],
      [
        'pending checks',
        { statusCheckRollup: { state: GithubStatusCheckStates.Pending } },
      ],
      ['no checks', { statusCheckRollup: null }],
    ])(
      'classifies an approved pull request with %s as InProgress',
      (_name, overrides) => {
        expect(
          classifyGithubBadge(
            githubPullRequestNode({
              viewerLatestReview: viewerReview(GithubReviewStates.Approved),
              ...MERGE_READY,
              ...overrides,
            }),
            false,
          ),
        ).toBe(PullRequestBadges.InProgress);
      },
    );

    it.each([
      ['approval', GithubReviewStates.Approved],
      ['change request', GithubReviewStates.ChangesRequested],
      ['comment', GithubReviewStates.Commented],
    ])(
      'classifies a stale %s without a re-request as InProgress',
      (_name, state) => {
        expect(
          classifyGithubBadge(
            githubPullRequestNode({
              viewerLatestReview: viewerReview(state, {
                onCurrentHead: false,
              }),
            }),
            false,
          ),
        ).toBe(PullRequestBadges.InProgress);
      },
    );

    it.each([
      ['change request', GithubReviewStates.ChangesRequested],
      ['comment', GithubReviewStates.Commented],
      ['dismissal', GithubReviewStates.Dismissed],
    ])('classifies a standing %s as InProgress', (_name, state) => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            viewerLatestReview: viewerReview(state),
          }),
          false,
        ),
      ).toBe(PullRequestBadges.InProgress);
    });

    it('classifies a pull request without a viewer review as InProgress', () => {
      expect(classifyGithubBadge(githubPullRequestNode(), false)).toBe(
        PullRequestBadges.InProgress,
      );
    });

    it('classifies a draft as InProgress', () => {
      expect(
        classifyGithubBadge(
          githubPullRequestNode({
            isDraft: true,
            viewerLatestReview: viewerReview(GithubReviewStates.Approved),
            ...MERGE_READY,
          }),
          false,
        ),
      ).toBe(PullRequestBadges.InProgress);
    });
  });
});
