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

/**
 * Pull request fields shared by the list and single pull request queries.
 *
 * @internal
 */
const PULL_REQUEST_FIELDS = `
  fragment pullRequestFields on PullRequest {
    number
    url
    title
    updatedAt
    isDraft
    headRefOid
    mergeable
    reviewDecision
    viewerLatestReview {
      state
      commit {
        oid
      }
    }
    statusCheckRollup {
      state
    }
    repository {
      nameWithOwner
    }
    author {
      __typename
      login
      avatarUrl
      ... on User {
        name
      }
    }
  }
`;

/**
 * Resolves the login of the caller.
 *
 * @internal
 */
export const VIEWER_LOGIN_QUERY = `
  query viewerLogin {
    viewer {
      login
    }
  }
`;

/**
 * Searches the open pull requests matching a search query.
 *
 * @internal
 */
export const PULL_REQUESTS_SEARCH_QUERY = `
  query searchPullRequests(
    $searchQuery: String!
    $first: Int!
    $after: String
  ) {
    search(query: $searchQuery, type: ISSUE, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        ... on PullRequest {
          ...pullRequestFields
        }
      }
    }
  }
  ${PULL_REQUEST_FIELDS}
`;

/**
 * Fetches a single pull request with its recent comments.
 *
 * @internal
 */
export const PULL_REQUEST_QUERY = `
  query pullRequest(
    $owner: String!
    $name: String!
    $number: Int!
    $commentsFirst: Int!
  ) {
    viewer {
      login
    }
    repository(owner: $owner, name: $name) {
      pullRequest(number: $number) {
        ...pullRequestFields
        body
        reviewRequests(first: 50) {
          nodes {
            requestedReviewer {
              __typename
              ... on User {
                login
              }
              ... on Team {
                combinedSlug
              }
              ... on EnterpriseTeam {
                combinedSlug
                isViewerMember
              }
            }
          }
        }
        comments(last: $commentsFirst) {
          totalCount
          nodes {
            databaseId
            body
            createdAt
            updatedAt
            author {
              __typename
              login
              avatarUrl
              ... on User {
                name
              }
            }
          }
        }
      }
    }
  }
  ${PULL_REQUEST_FIELDS}
`;

/**
 * Builds the search query for the pull requests requesting the user's
 * review, directly or from a team they belong to.
 *
 * @internal
 */
export function buildReviewRequestsSearchQuery(login: string): string {
  return `is:pr is:open archived:false sort:updated-desc review-requested:${login}`;
}

/**
 * Builds the search query for the pull requests the user has reviewed where
 * their review is no longer requested, most recently updated first. Own pull
 * requests are excluded (`reviewed-by:` also matches pull requests the user
 * commented on).
 *
 * @internal
 */
export function buildReviewedSearchQuery(login: string): string {
  return `is:pr is:open archived:false sort:updated-desc reviewed-by:${login} -review-requested:${login} -author:${login}`;
}

/**
 * Builds one batched query for the repositories: each repository is fetched
 * under an `r<i>` alias, with its most recently updated open pull requests.
 *
 * @internal
 */
export function buildOwnedRepositoriesQuery(
  repositories: Array<{ owner: string; name: string }>,
  first: number,
): { query: string; variables: Record<string, string | number> } {
  const variables: Record<string, string | number> = { first };
  const declarations: string[] = ['$first: Int!'];
  const fields: string[] = [];

  repositories.forEach(({ owner, name }, index) => {
    declarations.push(`$owner${index}: String!`, `$name${index}: String!`);
    variables[`owner${index}`] = owner;
    variables[`name${index}`] = name;
    fields.push(
      `r${index}: repository(owner: $owner${index}, name: $name${index}) {
         pullRequests(
           states: OPEN
           first: $first
           orderBy: { field: UPDATED_AT, direction: DESC }
         ) {
           totalCount
           nodes {
             ...pullRequestFields
           }
         }
       }`,
    );
  });

  return {
    query: `query ownedRepositories(${declarations.join(', ')}) {
      ${fields.join('\n')}
    }
    ${PULL_REQUEST_FIELDS}`,
    variables,
  };
}
