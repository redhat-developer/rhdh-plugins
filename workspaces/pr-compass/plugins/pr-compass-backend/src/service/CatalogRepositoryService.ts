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

import type {
  BackstageCredentials,
  LoggerService,
  UserInfoService,
} from '@backstage/backend-plugin-api';
import type { CatalogService } from '@backstage/plugin-catalog-node';
import gitUrlParse from 'git-url-parse';
import {
  MAX_OWNED_REPOSITORIES,
  SOURCE_LOCATION_ANNOTATION,
} from '../constants';

export interface CatalogRepositoryServiceOptions {
  catalog: CatalogService;
  userInfo: UserInfoService;
  logger: LoggerService;
}

/**
 * Answers catalog questions for PR Compass.
 */
export class CatalogRepositoryService {
  private readonly catalog: CatalogService;
  private readonly userInfo: UserInfoService;
  private readonly logger: LoggerService;

  constructor(options: CatalogRepositoryServiceOptions) {
    this.catalog = options.catalog;
    this.userInfo = options.userInfo;
    this.logger = options.logger;
  }

  /**
   * Maps each host to the `owner/repo` repositories the user owns on it,
   * based on the catalog entities owned by the user or their groups. An
   * empty map means review requests only. Catalog failures degrade to an
   * empty map.
   */
  async getOwnedRepositories(
    credentials: BackstageCredentials,
  ): Promise<Map<string, Set<string>>> {
    const ownedRepositories = new Map<string, Set<string>>();
    try {
      const { ownershipEntityRefs } = await this.userInfo.getUserInfo(
        credentials,
      );

      const { items, pageInfo } = await this.catalog.queryEntities(
        {
          filter: {
            kind: 'Component',
            'relations.ownedBy': ownershipEntityRefs,
          },
          fields: ['metadata.annotations'],
          limit: MAX_OWNED_REPOSITORIES,
        },
        { credentials },
      );

      if (pageInfo.nextCursor) {
        this.logger.warn(
          `The owned repositories were truncated: the maximum of ${MAX_OWNED_REPOSITORIES} catalog entities was reached`,
        );
      }

      for (const entity of items) {
        const owned = toOwnedRepository(
          entity.metadata.annotations?.[SOURCE_LOCATION_ANNOTATION],
        );
        if (!owned) {
          continue;
        }
        const slugs = ownedRepositories.get(owned.host) ?? new Set<string>();
        slugs.add(owned.slug);
        ownedRepositories.set(owned.host, slugs);
      }
    } catch (error) {
      this.logger.error('Failed to fetch owned repositories from the catalog', {
        error,
      });
    }
    return ownedRepositories;
  }
}

function toOwnedRepository(
  sourceLocation: string | undefined,
): { host: string; slug: string } | undefined {
  if (!sourceLocation?.startsWith('url:')) {
    return undefined;
  }
  try {
    const parsed = gitUrlParse(sourceLocation.slice('url:'.length));
    if (!parsed.owner || !parsed.name) {
      return undefined;
    }
    return {
      host: parsed.host.toLowerCase(),
      slug: `${parsed.owner}/${parsed.name}`,
    };
  } catch {
    return undefined;
  }
}
