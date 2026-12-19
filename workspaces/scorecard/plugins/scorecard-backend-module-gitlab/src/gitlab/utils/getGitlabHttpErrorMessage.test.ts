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

import { getGitlabHttpErrorMessage } from './getGitlabHttpErrorMessage';

describe('getGitlabHttpErrorMessage', () => {
  it.each([
    ['GraphQL', 401, 'GitLab GraphQL request failed: Unauthorized'],
    ['GraphQL', 403, 'GitLab GraphQL request failed: Forbidden'],
    ['GraphQL', 404, 'GitLab GraphQL request failed: Not Found'],
    ['GraphQL', 429, 'GitLab GraphQL request failed: Rate Limit Exceeded'],
    ['GraphQL', 500, 'GitLab GraphQL request failed with status 500'],
    ['REST', 401, 'GitLab REST request failed: Unauthorized'],
    ['REST', 502, 'GitLab REST request failed with status 502'],
    ['REST', undefined, 'GitLab REST request failed'],
  ] as const)(
    'maps %s status %s to a safe message',
    (api, status, expected) => {
      expect(getGitlabHttpErrorMessage(api, status)).toBe(expected);
    },
  );
});
