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

import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import type { CatalogApi } from '@backstage/catalog-client';
import { CatalogRepositoryService } from './CatalogRepositoryService';
import {
  MAX_OWNED_REPOSITORIES,
  SOURCE_LOCATION_ANNOTATION,
} from '../constants';

function catalogEntity(sourceLocation?: string) {
  const annotations: Record<string, string> = {};
  if (sourceLocation) {
    annotations[SOURCE_LOCATION_ANNOTATION] = sourceLocation;
  }
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'entity', namespace: 'default', annotations },
  };
}

describe('CatalogRepositoryService', () => {
  let service: CatalogRepositoryService;
  let catalogApi: jest.Mocked<CatalogApi>;
  let auth: ReturnType<typeof mockServices.auth.mock>;
  let userInfo: ReturnType<typeof mockServices.userInfo.mock>;
  let logger: ReturnType<typeof mockServices.logger.mock>;

  beforeEach(() => {
    catalogApi = {
      queryEntities: jest
        .fn()
        .mockResolvedValue({ items: [], totalItems: 0, pageInfo: {} }),
    } as unknown as jest.Mocked<CatalogApi>;
    auth = mockServices.auth.mock();
    auth.getPluginRequestToken.mockResolvedValue({ token: 'catalog-token' });
    userInfo = mockServices.userInfo.mock();
    userInfo.getUserInfo.mockResolvedValue({
      userEntityRef: 'user:default/jdoe',
      ownershipEntityRefs: ['user:default/jdoe'],
    });
    logger = mockServices.logger.mock();
    service = new CatalogRepositoryService({
      catalogApi,
      auth,
      userInfo,
      logger,
    });
  });

  it('maps owned entities to repositories per host', async () => {
    userInfo.getUserInfo.mockResolvedValue({
      userEntityRef: 'user:default/jdoe',
      ownershipEntityRefs: ['user:default/jdoe', 'group:default/team'],
    });
    catalogApi.queryEntities.mockResolvedValue({
      items: [
        catalogEntity('url:https://github.com/acme/repo/tree/main'),
        catalogEntity('url:https://github.com/acme/other'),
        catalogEntity('url:https://gitlab.com/acme/repo'),
        catalogEntity('url:https://unsupported.example/acme/repo'),
        catalogEntity(),
        catalogEntity('not-a-url'),
      ],
      totalItems: 6,
      pageInfo: {},
    });

    const result = await service.getOwnedRepositories(mockCredentials.user());

    expect(catalogApi.queryEntities).toHaveBeenCalledWith(
      {
        filter: {
          kind: 'Component',
          'relations.ownedBy': ['user:default/jdoe', 'group:default/team'],
        },
        fields: ['metadata.annotations'],
        limit: MAX_OWNED_REPOSITORIES,
      },
      { token: 'catalog-token' },
    );
    expect(result.get('github.com')).toEqual(
      new Set(['acme/repo', 'acme/other']),
    );
    expect(result.get('gitlab.com')).toEqual(new Set(['acme/repo']));
    expect(result.has('unsupported.example')).toBe(false);
  });

  it('degrades to an empty map when the catalog fails', async () => {
    catalogApi.queryEntities.mockRejectedValue(new Error('catalog down'));

    const result = await service.getOwnedRepositories(mockCredentials.user());

    expect(result.size).toBe(0);
    expect(logger.error).toHaveBeenCalledWith(
      'Failed to fetch owned repositories from the catalog',
      { error: expect.any(Error) },
    );
  });

  it('warns when the owned repositories were truncated', async () => {
    catalogApi.queryEntities.mockResolvedValue({
      items: [catalogEntity('url:https://github.com/acme/repo')],
      totalItems: MAX_OWNED_REPOSITORIES + 1,
      pageInfo: { nextCursor: 'next' },
    });

    const result = await service.getOwnedRepositories(mockCredentials.user());

    expect(result.get('github.com')).toEqual(new Set(['acme/repo']));
    expect(logger.warn).toHaveBeenCalledWith(
      `The owned repositories were truncated: the maximum of ${MAX_OWNED_REPOSITORIES} catalog entities was reached`,
    );
  });
});
