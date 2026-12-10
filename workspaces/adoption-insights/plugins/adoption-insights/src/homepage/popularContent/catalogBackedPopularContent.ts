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

import { useEffect, useMemo, useState } from 'react';

import {
  Entity,
  parseEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

import { resolvePopularContentItems } from './resolvePopularContentItems';
import { PopularContentCardConfig, PopularContentItem } from './types';

/**
 * Shared by homepage cards whose rows are catalog entities (templates, catalog
 * entities, and later TechDocs). Top Plugins does not use this: it resolves a
 * route for a plugin id instead of reading the catalog.
 */
export type CatalogAccessMetadata = {
  title?: string;
  kind?: string;
};

export type CatalogMetadataAccessResult<T> = {
  metadataByRef: ReadonlyMap<string, T>;
  loading: boolean;
  error: Error | undefined;
};

type CatalogSnapshot<T> = {
  refsKey: string;
  metadataByRef: ReadonlyMap<string, T>;
  error?: Error;
};

const emptyMetadata = new Map();

export function catalogTitleAndKind(entity: Entity): CatalogAccessMetadata {
  return {
    title: entity.metadata?.title?.trim() || undefined,
    kind: entity.kind,
  };
}

/** Normalizes pinned ids before mode resolution. Unknown ids are left unchanged. */
export function withCanonicalPopularContentIds(
  config: PopularContentCardConfig,
  canonicalize: (id: string) => string | undefined,
): PopularContentCardConfig {
  if (!config.items?.length) {
    return config;
  }
  return {
    ...config,
    items: config.items.map(item => ({
      ...item,
      id: canonicalize(item.id) ?? item.id,
    })),
  };
}

/** Auto mode checks the ranked rows. Hybrid and curated also check pins. */
export function popularContentCandidateRefs(
  config: PopularContentCardConfig,
  ranked: PopularContentItem[],
): string[] {
  const rankedIds = ranked.map(item => item.id);
  if (config.mode === 'auto') {
    return rankedIds;
  }
  return [...(config.items?.map(item => item.id) ?? []), ...rankedIds];
}

/**
 * Drops entities the user cannot read before mode resolution, so an
 * inaccessible pin does not take a display slot.
 */
export function resolveAccessiblePopularContent<T>(options: {
  config: PopularContentCardConfig;
  ranked: PopularContentItem[];
  metadataByRef: ReadonlyMap<string, T>;
  catalogReady: boolean;
  isAccessible: (id: string, metadataByRef: ReadonlyMap<string, T>) => boolean;
  applyAccess: (
    items: PopularContentItem[],
    metadataByRef: ReadonlyMap<string, T>,
  ) => PopularContentItem[];
}): PopularContentItem[] {
  const {
    config,
    ranked,
    metadataByRef,
    catalogReady,
    isAccessible,
    applyAccess,
  } = options;
  if (!catalogReady) {
    return [];
  }

  const accessibleRanked = ranked.filter(item =>
    isAccessible(item.id, metadataByRef),
  );
  const nextConfig =
    config.mode === 'auto' || !config.items
      ? config
      : {
          ...config,
          items: config.items.filter(item =>
            isAccessible(item.id, metadataByRef),
          ),
        };

  return applyAccess(
    resolvePopularContentItems({
      config: nextConfig,
      ranked: accessibleRanked,
    }),
    metadataByRef,
  );
}

/** A failed catalog call is an error. Entities the user cannot read are absent. */
export function useCatalogMetadataAccess<T>(
  entityRefs: string[],
  canonicalize: (refs: string[]) => string[],
  toMetadata: (entity: Entity) => T,
  errorMessage: string,
): CatalogMetadataAccessResult<T> {
  const catalogApi = useApi(catalogApiRef);
  const refsKey = entityRefs.join('|');
  const refs = useMemo(
    () => canonicalize(entityRefs),
    // entityRefs is a new array each render; refsKey is the stable input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refsKey, canonicalize],
  );

  const [snapshot, setSnapshot] = useState<CatalogSnapshot<T>>({
    refsKey: '',
    metadataByRef: emptyMetadata as ReadonlyMap<string, T>,
  });
  const [requestPending, setRequestPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (refs.length === 0) {
      setSnapshot({
        refsKey: '',
        metadataByRef: emptyMetadata as ReadonlyMap<string, T>,
      });
      setRequestPending(false);
      return () => {
        cancelled = true;
      };
    }

    const filters = refs.map(ref => {
      const { kind, namespace, name } = parseEntityRef(ref);
      return {
        kind,
        'metadata.name': name,
        'metadata.namespace': namespace,
      };
    });

    setRequestPending(true);

    const load = async () => {
      try {
        const response = await catalogApi.getEntities({ filter: filters });
        if (cancelled) {
          return;
        }
        const metadataByRef = new Map<string, T>();
        for (const entity of response.items ?? []) {
          metadataByRef.set(stringifyEntityRef(entity), toMetadata(entity));
        }
        setSnapshot({ refsKey, metadataByRef });
      } catch (err) {
        if (cancelled) {
          return;
        }
        setSnapshot({
          refsKey,
          metadataByRef: new Map(),
          error: err instanceof Error ? err : new Error(errorMessage),
        });
      } finally {
        if (!cancelled) {
          setRequestPending(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [catalogApi, errorMessage, refs, refsKey, toMetadata]);

  const inSync = snapshot.refsKey === refsKey;
  return {
    metadataByRef: inSync
      ? snapshot.metadataByRef
      : (emptyMetadata as ReadonlyMap<string, T>),
    loading: refs.length > 0 && (!inSync || requestPending),
    error: inSync ? snapshot.error : undefined,
  };
}
