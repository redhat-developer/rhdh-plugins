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

import type { GraphqlError } from '../graphQL/types';
import { isArgumentNotAcceptedError } from './isArgumentNotAcceptedError';

describe('isArgumentNotAcceptedError', () => {
  it('should return true for argumentNotAccepted with a string argumentName', () => {
    expect(
      isArgumentNotAcceptedError({
        message: "Field 'mergeRequests' doesn't accept argument 'closedAfter'",
        extensions: {
          code: 'argumentNotAccepted',
          argumentName: 'closedAfter',
        },
      }),
    ).toBe(true);
  });

  it('should return false when extensions are missing', () => {
    expect(
      isArgumentNotAcceptedError({
        message: 'Internal server error',
      }),
    ).toBe(false);
  });

  it('should return false for a different extensions.code', () => {
    expect(
      isArgumentNotAcceptedError({
        message: 'Field mergeRequests is not defined',
        extensions: {
          code: 'undefinedField',
          argumentName: 'closedAfter',
        },
      }),
    ).toBe(false);
  });

  it('should return false when argumentName is missing', () => {
    expect(
      isArgumentNotAcceptedError({
        message: "Field 'mergeRequests' doesn't accept argument 'closedAfter'",
        extensions: {
          code: 'argumentNotAccepted',
        },
      }),
    ).toBe(false);
  });

  it('should return false when argumentName is not a string', () => {
    const error = {
      message: "Field 'mergeRequests' doesn't accept argument 'closedAfter'",
      extensions: {
        code: 'argumentNotAccepted',
        argumentName: 123,
      },
    } as unknown as GraphqlError;

    expect(isArgumentNotAcceptedError(error)).toBe(false);
  });
});
