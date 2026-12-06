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

import { type ComponentType } from 'react';
import {
  coreExtensionData,
  createExtensionInput,
  ExtensionBoundary,
} from '@backstage/frontend-plugin-api';
import {
  EntityCardBlueprint,
  EntityContentBlueprint,
  EntityContentLayoutBlueprint,
} from '@backstage/plugin-catalog-react/alpha';
import { useEntity } from '@backstage/plugin-catalog-react';
import { EntityAlertBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { buildEntityFilterFn } from './buildEntityFilterFn';
import {
  EntityOverviewLayout,
  type EntityOverviewLayoutProps,
} from './entityOverviewLayout';

/**
 * Replaces stock `entity-content:catalog/overview` (same extension id /
 * `name: 'overview'`) so plugins can contribute `entity-alert` extensions
 * into the Overview warning area after system warnings.
 *
 * Relies on matching the upstream catalog overview extension id. If Backstage
 * renames that extension, this override must be updated to keep the same ID.
 *
 * Custom layouts from `EntityContentLayoutBlueprint` should accept the
 * optional `alerts` prop (see {@link EntityOverviewLayoutProps}); unknown
 * layouts still receive it and typically ignore extra props.
 *
 * @internal
 */
export const entityOverviewContentExtension =
  EntityContentBlueprint.makeWithOverrides({
    name: 'overview',
    inputs: {
      layouts: createExtensionInput([
        EntityContentLayoutBlueprint.dataRefs.filterFunction.optional(),
        EntityContentLayoutBlueprint.dataRefs.filterExpression.optional(),
        EntityContentLayoutBlueprint.dataRefs.component,
      ]),
      cards: createExtensionInput([
        coreExtensionData.reactElement,
        EntityContentBlueprint.dataRefs.filterFunction.optional(),
        EntityContentBlueprint.dataRefs.filterExpression.optional(),
        EntityCardBlueprint.dataRefs.type.optional(),
      ]),
      alerts: createExtensionInput([
        coreExtensionData.reactElement,
        EntityAlertBlueprint.dataRefs.filterFunction.optional(),
        EntityAlertBlueprint.dataRefs.filterExpression.optional(),
      ]),
    },
    factory(originalFactory, { node, inputs }) {
      return originalFactory({
        path: '/',
        title: 'Overview',
        group: 'overview',
        loader: async () => {
          const DefaultLayoutComponent = (props: EntityOverviewLayoutProps) => (
            <ExtensionBoundary node={node}>
              <EntityOverviewLayout {...props} />
            </ExtensionBoundary>
          );

          const layouts = [
            ...inputs.layouts.map(layout => ({
              filter: buildEntityFilterFn(
                layout.get(
                  EntityContentLayoutBlueprint.dataRefs.filterFunction,
                ),
                layout.get(
                  EntityContentLayoutBlueprint.dataRefs.filterExpression,
                ),
              ),
              Component: layout.get(
                EntityContentLayoutBlueprint.dataRefs.component,
              ) as ComponentType<EntityOverviewLayoutProps>,
            })),
            {
              filter: buildEntityFilterFn(),
              Component: DefaultLayoutComponent,
            },
          ];

          const cards = inputs.cards.map(card => ({
            element: card.get(coreExtensionData.reactElement),
            type: card.get(EntityCardBlueprint.dataRefs.type),
            filter: buildEntityFilterFn(
              card.get(EntityContentBlueprint.dataRefs.filterFunction),
              card.get(EntityContentBlueprint.dataRefs.filterExpression),
            ),
          }));

          const alerts = inputs.alerts.map(alert => ({
            element: alert.get(coreExtensionData.reactElement),
            filter: buildEntityFilterFn(
              alert.get(EntityAlertBlueprint.dataRefs.filterFunction),
              alert.get(EntityAlertBlueprint.dataRefs.filterExpression),
            ),
          }));

          const Component = () => {
            const { entity } = useEntity();
            const layout = layouts.find(l => l.filter(entity));
            if (!layout) {
              throw new Error('No layout found for entity');
            }
            const matchedAlerts = alerts.filter(alert => alert.filter(entity));

            return (
              <layout.Component
                cards={cards.filter(card => card.filter(entity))}
                alerts={matchedAlerts}
              />
            );
          };

          return <Component />;
        },
      });
    },
  });
