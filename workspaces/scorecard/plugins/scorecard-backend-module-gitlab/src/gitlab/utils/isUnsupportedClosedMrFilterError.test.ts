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

import { GitlabGraphqlError } from '../graphQL/GitlabGraphqlError';
import { isUnsupportedClosedMrFilterError } from './isUnsupportedClosedMrFilterError';

describe('isUnsupportedClosedMrFilterError', () => {
  it('should match argumentNotAccepted for closedAfter', () => {
    expect(
      isUnsupportedClosedMrFilterError(
        new GitlabGraphqlError([
          {
            message:
              "Field 'mergeRequests' doesn't accept argument 'closedAfter'",
            extensions: {
              code: 'argumentNotAccepted',
              argumentName: 'closedAfter',
              name: 'mergeRequests',
              typeName: 'Field',
            },
          },
        ]),
      ),
    ).toBe(true);
  });

  it('should match argumentNotAccepted for closedBefore', () => {
    expect(
      isUnsupportedClosedMrFilterError(
        new GitlabGraphqlError([
          {
            message:
              "Field 'mergeRequests' doesn't accept argument 'closedBefore'",
            extensions: {
              code: 'argumentNotAccepted',
              argumentName: 'closedBefore',
            },
          },
        ]),
      ),
    ).toBe(true);
  });

  it('should not match argumentNotAccepted for unrelated arguments', () => {
    expect(
      isUnsupportedClosedMrFilterError(
        new GitlabGraphqlError([
          {
            message:
              "Field 'mergeRequests' doesn't accept argument 'mergedAfter'",
            extensions: {
              code: 'argumentNotAccepted',
              argumentName: 'mergedAfter',
            },
          },
        ]),
      ),
    ).toBe(false);
  });

  it('should not match auth or generic GraphQL failures', () => {
    expect(
      isUnsupportedClosedMrFilterError(
        new Error('GitLab GraphQL request failed with status 401 Unauthorized'),
      ),
    ).toBe(false);
    expect(isUnsupportedClosedMrFilterError(new Error('timeout'))).toBe(false);
    expect(
      isUnsupportedClosedMrFilterError(
        new GitlabGraphqlError([{ message: 'Internal server error' }]),
      ),
    ).toBe(false);
  });
});
