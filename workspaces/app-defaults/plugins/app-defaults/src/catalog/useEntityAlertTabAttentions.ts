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

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { useEntity } from '@backstage/plugin-catalog-react';
import {
  extractEntityAlertSeverity,
  mergeEntityAlertSeverity,
  type EntityAlertType,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

import {
  getRegisteredEntityAlerts,
  subscribeToRegisteredEntityAlerts,
} from './entityAlertRegistry';

/**
 * Resolves alert-derived tab attention severities for the current entity.
 *
 * @internal
 */
export function useEntityAlertTabAttentions(options: {
  enabled: boolean;
}): Map<string, EntityAlertType> | undefined {
  const { entity } = useEntity();
  const alerts = useSyncExternalStore(
    subscribeToRegisteredEntityAlerts,
    getRegisteredEntityAlerts,
    getRegisteredEntityAlerts,
  );
  const entityRef = stringifyEntityRef(entity);
  const applicableAlerts = useMemo(
    () => alerts.filter(alert => alert.filter(entity)),
    // Catalog entity object identity can change every render; `entityRef` is the
    // stable key for "same entity", which is what the filters actually need.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- entity identity is entityRef
    [alerts, entityRef],
  );

  const [attentions, setAttentions] = useState<
    Map<string, EntityAlertType> | undefined
  >();

  useEffect(() => {
    if (!options.enabled) {
      setAttentions(new Map());
      return undefined;
    }

    const cueAlerts = applicableAlerts.filter(
      alert => Boolean(alert.routePath) && alert.tabCue,
    );
    if (cueAlerts.length === 0) {
      setAttentions(new Map());
      return undefined;
    }

    let cancelled = false;

    const resolve = async () => {
      const next = new Map<string, EntityAlertType>();

      await Promise.all(
        cueAlerts.map(async alert => {
          const element = await alert.loader();
          const severity = extractEntityAlertSeverity(element);
          if (!severity || !alert.routePath) {
            return;
          }
          const routePath = alert.routePath.startsWith('/')
            ? alert.routePath
            : `/${alert.routePath}`;
          next.set(
            routePath,
            mergeEntityAlertSeverity(next.get(routePath), severity),
          );
        }),
      );

      if (!cancelled) {
        setAttentions(next);
      }
    };

    void resolve();

    return () => {
      cancelled = true;
    };
  }, [applicableAlerts, entityRef, options.enabled]);

  return attentions;
}
