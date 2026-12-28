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

import { CustomErrorBase } from '@backstage/errors';
import { RateLimitedError } from './RateLimitedError';

describe('RateLimitedError', () => {
  it('carries the 429 status used by the Backstage error handler', () => {
    const error = new RateLimitedError('try again later');

    expect(error).toBeInstanceOf(CustomErrorBase);
    expect(error.name).toBe('RateLimitedError');
    expect(error.message).toBe('try again later');
    expect(error.status).toBe(429);
  });
});
