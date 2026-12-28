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
  type FilterPredicate,
  createZodV4FilterPredicateSchema,
  filterPredicateToFilterFunction,
} from '@backstage/filter-predicates';
import {
  ExtensionBoundary,
  coreExtensionData,
  createExtensionBlueprint,
  createExtensionDataRef,
  type ConfigurableExtensionDataRef,
} from '@backstage/frontend-plugin-api';
import { EntityCardBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { z } from 'zod';

const entityAlertRoutePathDataRef = createExtensionDataRef<string>().with({
  id: 'rhdh.entity-alert.route-path',
});

const entityAlertLoaderDataRef = createExtensionDataRef<
  () => Promise<ReactElement | null>
>().with({
  id: 'rhdh.entity-alert.loader',
});

const entityAlertTabCueDataRef = createExtensionDataRef<boolean>().with({
  id: 'rhdh.entity-alert.tab-cue',
});

/**
 * Shared input contract for layouts that consume `entity-alert` extensions.
 *
 * @public
 */
export const entityAlertExtensionInputs = [
  // Pin to ReactElement so api-extractor does not flap JSX_2 vs JSX_3 aliases.
  coreExtensionData.reactElement as ConfigurableExtensionDataRef<
    ReactElement,
    'core.reactElement'
  >,
  EntityCardBlueprint.dataRefs.filterFunction.optional(),
  EntityCardBlueprint.dataRefs.filterExpression.optional(),
  entityAlertRoutePathDataRef.optional(),
  entityAlertLoaderDataRef,
  entityAlertTabCueDataRef,
] as const;

/**
 * Blueprint for plugins to contribute entity-scoped alerts on the Catalog
 * Entity Overview tab.
 *
 * Prefer returning {@link EntityAlert} from `loader` so plugin alerts match
 * catalog system warnings. Return `null` when the alert should not show.
 *
 * Filter resolution priority (config overrides params), matching upstream
 * entity cards:
 * 1. `app-config` `filter` predicate object or string (`config.filter`)
 * 2. `params.filter` function
 * 3. `params.filter` predicate object or string
 *
 * String filters are deprecated; prefer predicate objects.
 *
 * Alerts attach to `entity-content-layout:catalog/rhdh` `alerts` and are
 * rendered **after** built-in system warnings (orphan, relation, processing)
 * when the RHDH Overview layout from
 * `@red-hat-developer-hub/backstage-plugin-app-defaults` is installed.
 * Disabling that layout restores stock upstream Overview (alerts go with it)
 * and drops alert-derived tab attention icons.
 *
 * Optional `routePath` (for example `/scorecard`) is the catalog entity tab
 * path. When the loader returns {@link EntityAlert}, the localized entity
 * header shows the same severity beside that tab. Set `config.tabCue` to
 * `false` to keep the Overview alert without a tab icon.
 *
 * @example
 * ```tsx
 * import { EntityAlert, EntityAlertBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';
 *
 * export const failingMetricsAlert = EntityAlertBlueprint.make({
 *   name: 'failing-metrics',
 *   params: {
 *     routePath: '/scorecard',
 *     filter: {
 *       $any: [{ 'spec.type': 'service' }, { 'spec.lifecycle': 'production' }],
 *     },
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
    entityAlertRoutePathDataRef.optional(),
    entityAlertLoaderDataRef,
    entityAlertTabCueDataRef,
  ],
  dataRefs: {
    filterFunction: EntityCardBlueprint.dataRefs.filterFunction,
    filterExpression: EntityCardBlueprint.dataRefs.filterExpression,
    routePath: entityAlertRoutePathDataRef,
    loader: entityAlertLoaderDataRef,
    tabCue: entityAlertTabCueDataRef,
  },
  configSchema: {
    filter: z
      .union([z.string(), createZodV4FilterPredicateSchema()])
      .optional(),
    tabCue: z.boolean().optional(),
  },
  *factory(
    {
      loader,
      filter,
      routePath,
    }: {
      loader: () => Promise<ReactElement | null>;
      filter?: string | FilterPredicate | ((entity: Entity) => boolean);
      /** Entity tab path (for example `/scorecard`) for header attention icons. */
      routePath?: string;
    },
    { node, config },
  ) {
    yield entityAlertLoaderDataRef(loader);
    if (routePath) {
      yield entityAlertRoutePathDataRef(routePath);
    }
    yield entityAlertTabCueDataRef(config.tabCue !== false);

    yield coreExtensionData.reactElement(
      ExtensionBoundary.lazy(node, async () => {
        const element = await loader();
        return (element ?? null) as unknown as ReactElement;
      }),
    );

    if (typeof config.filter === 'string') {
      // eslint-disable-next-line no-console -- matches upstream entity filter deprecation
      console.warn(
        `DEPRECATION WARNING: Using a string-based filter in the configuration for '${node.spec.id}' is deprecated. Use an entity predicate object instead.`,
      );
      yield EntityCardBlueprint.dataRefs.filterExpression(config.filter);
    } else if (config.filter) {
      yield EntityCardBlueprint.dataRefs.filterFunction(
        filterPredicateToFilterFunction(config.filter),
      );
    } else if (typeof filter === 'function') {
      yield EntityCardBlueprint.dataRefs.filterFunction(filter);
    } else if (typeof filter === 'string') {
      // eslint-disable-next-line no-console -- matches upstream entity filter deprecation
      console.warn(
        `DEPRECATION WARNING: Using a string as the default filter for '${node.spec.id}' is deprecated. Use an entity predicate object instead.`,
      );
      yield EntityCardBlueprint.dataRefs.filterExpression(filter);
    } else if (filter) {
      yield EntityCardBlueprint.dataRefs.filterFunction(
        filterPredicateToFilterFunction(filter),
      );
    }
  },
});
