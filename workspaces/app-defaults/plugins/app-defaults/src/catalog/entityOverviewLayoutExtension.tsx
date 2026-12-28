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
  coreExtensionData,
  createExtensionInput,
} from '@backstage/frontend-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import {
  EntityContentLayoutBlueprint,
  type EntityContentLayoutProps,
} from '@backstage/plugin-catalog-react/alpha';
import {
  EntityAlertBlueprint,
  entityAlertExtensionInputs,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

import { buildEntityFilterFn } from './buildEntityFilterFn';
import { setRegisteredEntityAlerts } from './entityAlertRegistry';

/**
 * RHDH overview column layout on the stock catalog Overview tab, with an
 * `alerts` input for plugin validation messages below system warnings.
 *
 * Stock `entity-content:catalog/overview` is left alone so upstream layout
 * selection / `DefaultEntityContentLayout` still apply when this extension is
 * disabled (`entity-content-layout:catalog/rhdh: false`).
 *
 * @internal
 */
export const entityOverviewLayoutExtension =
  EntityContentLayoutBlueprint.makeWithOverrides({
    name: 'rhdh',
    inputs: {
      alerts: createExtensionInput([...entityAlertExtensionInputs]),
    },
    factory(originalFactory, { inputs }) {
      const registeredAlerts = inputs.alerts.map(alert => ({
        routePath: alert.get(EntityAlertBlueprint.dataRefs.routePath),
        tabCue: alert.get(EntityAlertBlueprint.dataRefs.tabCue),
        loader: alert.get(EntityAlertBlueprint.dataRefs.loader),
        filter: buildEntityFilterFn(
          alert.get(EntityAlertBlueprint.dataRefs.filterFunction),
          alert.get(EntityAlertBlueprint.dataRefs.filterExpression),
        ),
      }));

      setRegisteredEntityAlerts(registeredAlerts);

      return originalFactory({
        loader: async () => {
          const { EntityOverviewLayoutWithAlertRegistry } = await import(
            './EntityOverviewLayoutWithAlertRegistry'
          );

          const alerts = inputs.alerts.map(alert => ({
            element: alert.get(coreExtensionData.reactElement),
            filter: buildEntityFilterFn(
              alert.get(EntityAlertBlueprint.dataRefs.filterFunction),
              alert.get(EntityAlertBlueprint.dataRefs.filterExpression),
            ),
          }));

          return (props: EntityContentLayoutProps) => {
            const { entity } = useEntity();
            return (
              <EntityOverviewLayoutWithAlertRegistry
                {...props}
                registeredAlerts={registeredAlerts}
                alerts={alerts.filter(alert => alert.filter(entity))}
              />
            );
          };
        },
      });
    },
  });
