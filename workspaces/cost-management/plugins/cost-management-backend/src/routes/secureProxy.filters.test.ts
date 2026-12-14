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
  filterResourceTypesResponse,
  resolveExactFilterValues,
} from './secureProxy';

describe('resolveExactFilterValues', () => {
  it('full-access: passes client exact values through when ceiling is empty', () => {
    expect(resolveExactFilterValues(['news-site'], [])).toEqual(['news-site']);
  });

  it('no exact param: uses the full RBAC ceiling', () => {
    expect(
      resolveExactFilterValues([], ['kube-system', 'weather', 'news-site']),
    ).toEqual(['kube-system', 'weather', 'news-site']);
  });

  it('in-ceiling exact: keeps only the matching value', () => {
    expect(
      resolveExactFilterValues(
        ['news-site'],
        ['kube-system', 'weather', 'news-site'],
      ),
    ).toEqual(['news-site']);
  });

  it('out-of-ceiling exact: returns empty (does not fall back to full list)', () => {
    expect(
      resolveExactFilterValues(
        ['evil'],
        ['kube-system', 'weather', 'news-site'],
      ),
    ).toEqual([]);
  });

  it('cluster-scoped with empty project ceiling: keeps client project exact', () => {
    expect(resolveExactFilterValues(['news-site'], [])).toEqual(['news-site']);
  });
});

describe('filterResourceTypesResponse', () => {
  it('keeps only authorized projects for openshift-projects', () => {
    const body = {
      data: [{ value: 'weather' }, { value: 'other' }, { value: 'news-site' }],
    };

    expect(
      filterResourceTypesResponse('resource-types/openshift-projects/', body, {
        clusterFilters: ['Openshift on Azure'],
        projectFilters: ['weather', 'news-site'],
      }),
    ).toEqual({
      data: [{ value: 'weather' }, { value: 'news-site' }],
    });
  });

  it('keeps only authorized clusters for openshift-clusters', () => {
    const body = {
      data: [
        { value: 'uuid-1', cluster_alias: 'Openshift on Azure' },
        { value: 'uuid-2', cluster_alias: 'demolab' },
      ],
    };

    expect(
      filterResourceTypesResponse('resource-types/openshift-clusters/', body, {
        clusterFilters: ['Openshift on Azure'],
        projectFilters: [],
      }),
    ).toEqual({
      data: [{ value: 'uuid-1', cluster_alias: 'Openshift on Azure' }],
    });
  });

  it('does not filter projects when project ceiling is empty', () => {
    const body = { data: [{ value: 'weather' }, { value: 'other' }] };

    expect(
      filterResourceTypesResponse('resource-types/openshift-projects/', body, {
        clusterFilters: ['Openshift on Azure'],
        projectFilters: [],
      }),
    ).toEqual(body);
  });
});
