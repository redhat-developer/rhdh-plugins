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

import { parseClientQueryParams } from './secureProxy';

describe('parseClientQueryParams', () => {
  it('decodes + as spaces in search values (URLSearchParams encoding)', () => {
    expect(
      parseClientQueryParams(
        '/proxy/resource-types/openshift-clusters/?search=Openshift+on+AWS',
        new Set(),
      ),
    ).toEqual([{ key: 'search', value: 'Openshift on AWS' }]);
  });

  it('still decodes percent-encoded spaces', () => {
    expect(
      parseClientQueryParams(
        '/proxy/resource-types/openshift-clusters/?search=Openshift%20on%20AWS',
        new Set(),
      ),
    ).toEqual([{ key: 'search', value: 'Openshift on AWS' }]);
  });

  it('strips RBAC-controlled keys', () => {
    expect(
      parseClientQueryParams(
        '/proxy/reports/?search=foo&filter%5Bexact%3Acluster%5D=demolab',
        new Set(['filter[exact:cluster]']),
      ),
    ).toEqual([{ key: 'search', value: 'foo' }]);
  });
});
