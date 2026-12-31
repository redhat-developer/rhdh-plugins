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

import { GitbeakerRequestError } from '@gitbeaker/rest';
import { getGitbeakerErrorStatus } from './getGitbeakerErrorStatus';

describe('getGitbeakerErrorStatus', () => {
  it('should return status from GitbeakerRequestError cause', () => {
    const error = new GitbeakerRequestError('Request failed', {
      cause: {
        description: 'Unauthorized',
        request: {} as Request,
        response: { status: 401 } as Response,
      },
    });

    expect(getGitbeakerErrorStatus(error)).toBe(401);
  });

  it('should return undefined for non-gitbeaker errors', () => {
    expect(getGitbeakerErrorStatus(new Error('boom'))).toBeUndefined();
    expect(getGitbeakerErrorStatus('boom')).toBeUndefined();
  });

  it('should return undefined when response status is missing', () => {
    const error = new GitbeakerRequestError('Request failed');
    expect(getGitbeakerErrorStatus(error)).toBeUndefined();
  });
});
