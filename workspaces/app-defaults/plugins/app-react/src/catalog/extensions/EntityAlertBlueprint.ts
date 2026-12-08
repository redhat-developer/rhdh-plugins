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

import type { ReactElement } from 'react';
import type { Entity } from '@backstage/catalog-model';
import {
  ExtensionBoundary,
  coreExtensionData,
  createExtensionBlueprint,
} from '@backstage/frontend-plugin-api';
import { EntityCardBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { z } from 'zod';

/**
 * Blueprint for plugins to contribute entity-scoped alerts on the Catalog
 * Entity Overview tab.
 *
 * Prefer returning {@link EntityAlert} from `loader` so plugin alerts match
 * catalog system warnings. Return `null` when the alert should not show.
 *
 * Filter resolution priority (config overrides params):
 * 1. `app-config` `filter` string (`config.filter`)
 * 2. `params.filter` function
 * 3. `params.filter` string
 *
 * Alerts attach to `entity-content-layout:catalog/rhdh` `alerts` and are
 * rendered **after** built-in system warnings (orphan, relation, processing)
 * when the RHDH Overview layout from
 * `@red-hat-developer-hub/backstage-plugin-app-defaults` is installed.
 * Disabling that layout restores stock upstream Overview (alerts go with it).
 *
 * @example
 * ```tsx
 * import { EntityAlert, EntityAlertBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';
 *
 * export const failingMetricsAlert = EntityAlertBlueprint.make({
 *   name: 'failing-metrics',
 *   params: {
 *     filter: 'kind:component',
 *     loader: async () => (
 *       <EntityAlert
 *         plugin="Scorecard"
 *         type="critical"
 *         title="2 metrics failing"
 *         description="Coverage below threshold."
 *       />
 *     ),
 *   },
 * });
 * ```
 *
 * @public
 */
export const EntityAlertBlueprint = createExtensionBlueprint({
  kind: 'entity-alert',
  attachTo: { id: 'entity-content-layout:catalog/rhdh', input: 'alerts' },
  output: [
    coreExtensionData.reactElement,
    EntityCardBlueprint.dataRefs.filterFunction.optional(),
    EntityCardBlueprint.dataRefs.filterExpression.optional(),
  ],
  dataRefs: {
    filterFunction: EntityCardBlueprint.dataRefs.filterFunction,
    filterExpression: EntityCardBlueprint.dataRefs.filterExpression,
  },
  configSchema: {
    filter: z.string().optional(),
  },
  *factory(
    {
      loader,
      filter,
    }: {
      loader: () => Promise<ReactElement | null>;
      filter?: string | ((entity: Entity) => boolean);
    },
    { node, config },
  ) {
    yield coreExtensionData.reactElement(
      ExtensionBoundary.lazy(node, async () => {
        const element = await loader();
        return (element ?? null) as unknown as ReactElement;
      }),
    );

    if (typeof config.filter === 'string') {
      yield EntityCardBlueprint.dataRefs.filterExpression(config.filter);
    } else if (typeof filter === 'function') {
      yield EntityCardBlueprint.dataRefs.filterFunction(filter);
    } else if (typeof filter === 'string') {
      yield EntityCardBlueprint.dataRefs.filterExpression(filter);
    }
  },
});
