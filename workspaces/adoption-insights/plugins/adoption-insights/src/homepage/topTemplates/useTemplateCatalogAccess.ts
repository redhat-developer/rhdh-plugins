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

import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

import {
  canonicalizeTemplateRefs,
  TemplateCatalogMetadata,
} from './mapTemplates';

export type UseTemplateCatalogAccessResult = {
  metadataByRef: ReadonlyMap<string, TemplateCatalogMetadata>;
  loading: boolean;
  error: Error | undefined;
};

type CatalogSnapshot = {
  refsKey: string;
  metadataByRef: ReadonlyMap<string, TemplateCatalogMetadata>;
  error?: Error;
};

const emptySnapshot: CatalogSnapshot = {
  refsKey: '',
  metadataByRef: new Map(),
};

/** A failed catalog call is an error. Templates the user cannot read are simply absent. */
export function useTemplateCatalogAccess(
  entityRefs: string[],
): UseTemplateCatalogAccessResult {
  const catalogApi = useApi(catalogApiRef);
  const refsKey = entityRefs.join('|');
  const refs = useMemo(
    () => canonicalizeTemplateRefs(entityRefs),
    // entityRefs is a new array each render; refsKey is the stable input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refsKey],
  );

  const [snapshot, setSnapshot] = useState<CatalogSnapshot>(emptySnapshot);
  const [requestPending, setRequestPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (refs.length === 0) {
      setSnapshot(emptySnapshot);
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
        const metadataByRef = new Map<string, TemplateCatalogMetadata>();
        for (const entity of response.items ?? []) {
          metadataByRef.set(stringifyEntityRef(entity), {
            title: entity.metadata?.title?.trim() || undefined,
            kind: entity.kind,
          });
        }
        setSnapshot({ refsKey, metadataByRef });
      } catch (err) {
        if (cancelled) {
          return;
        }
        setSnapshot({
          refsKey,
          metadataByRef: new Map(),
          error:
            err instanceof Error
              ? err
              : new Error('Failed to load template catalog metadata'),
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
  }, [catalogApi, refs, refsKey]);

  const inSync = snapshot.refsKey === refsKey;
  return {
    metadataByRef: inSync
      ? snapshot.metadataByRef
      : emptySnapshot.metadataByRef,
    loading: refs.length > 0 && (!inSync || requestPending),
    error: inSync ? snapshot.error : undefined,
  };
}
