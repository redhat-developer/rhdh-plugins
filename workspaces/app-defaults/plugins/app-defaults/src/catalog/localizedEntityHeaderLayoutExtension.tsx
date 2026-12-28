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

import { EntityHeaderLayoutBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { z } from 'zod';

/**
 * Localized catalog entity header that can show alert-derived tab attention
 * icons. Extension ID: `entity-header-layout:catalog/localized`.
 *
 * Tab cues come from Overview `entity-alert`s registered by
 * `entity-content-layout:catalog/rhdh`. Disabling that layout also drops
 * alert-derived tab icons.
 *
 * @internal
 */
export const localizedEntityHeaderLayoutExtension =
  EntityHeaderLayoutBlueprint.makeWithOverrides({
    name: 'localized',
    configSchema: {
      tabAttentionFromAlerts: z.boolean().optional().default(true),
    },
    factory(originalFactory, { config }) {
      return originalFactory({
        loader: async () => {
          const { LocalizedEntityHeaderLayout } = await import(
            './LocalizedEntityHeaderLayout'
          );
          return props => (
            <LocalizedEntityHeaderLayout
              {...props}
              tabAttentionFromAlerts={config.tabAttentionFromAlerts !== false}
            />
          );
        },
      });
    },
  });
