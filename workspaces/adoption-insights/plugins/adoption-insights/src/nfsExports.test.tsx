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
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { coreExtensionData } from '@backstage/frontend-plugin-api';
import { createExtensionTester } from '@backstage/frontend-test-utils';

import plugin, { adoptionInsightsTranslationsModule } from './index';
import translationsModuleDefault from './adoptionInsightsTranslationsModuleExport';
import {
  adoptionInsightsTranslationRef,
  adoptionInsightsTranslations,
} from './alpha';
import { rootRouteRef } from './routes';

const nfsPluginSource = readFileSync(resolve(__dirname, 'index.tsx'), 'utf8');

describe('adoption-insights NFS exports', () => {
  it('should export a valid frontend plugin', () => {
    expect(plugin).toBeDefined();
    expect(plugin.$$type).toBe('@backstage/FrontendPlugin');
  });

  it('should have the correct plugin id', () => {
    expect(plugin.pluginId).toBe('adoption-insights');
  });

  it('should have routes defined', () => {
    expect(plugin.routes).toBeDefined();
    expect(plugin.routes).toHaveProperty('root');
  });

  it('should export a translations module targeting the app plugin', () => {
    expect(adoptionInsightsTranslationsModule).toBeDefined();
    expect(adoptionInsightsTranslationsModule.$$type).toBe(
      '@backstage/FrontendModule',
    );
  });

  it('should export the translations module as default for NFS discovery', () => {
    expect(translationsModuleDefault).toBe(adoptionInsightsTranslationsModule);
  });

  it('should keep translation resources on the /alpha export', () => {
    expect(adoptionInsightsTranslations).toBeDefined();
    expect(adoptionInsightsTranslationRef).toBeDefined();
    expect(adoptionInsightsTranslationRef.id).toBe('plugin.adoption-insights');
  });

  it('registers the Adoption Insights page with an events.read permission if predicate', () => {
    expect(nfsPluginSource).toMatch(
      /PageBlueprint\.make\(\{[\s\S]*?if:\s*adoptionInsightsAccess/,
    );
  });

  it('registers the homepage widgets with an events.read permission if predicate', () => {
    const homePageCardsSource = readFileSync(
      resolve(__dirname, 'extensions/homePageCards.tsx'),
      'utf8',
    );
    expect(
      homePageCardsSource.match(
        /HomePageWidgetBlueprint\.make\(\{[\s\S]*?if:\s*adoptionInsightsAccess/g,
      ),
    ).toHaveLength(4);

    const accessSource = readFileSync(
      resolve(__dirname, 'permissions/adoptionInsightsAccess.ts'),
      'utf8',
    );
    expect(accessSource).toMatch(
      /\$contains:\s*`\$\{adoptionInsightsEventsReadPermission\.name\}#read`/,
    );
  });
});

describe('adoption-insights NFS wiring', () => {
  // Everything above stays green against a plugin that contributes nothing:
  // dropping the page from `extensions` leaves `$$type`, `id` and `routes`
  // untouched, and the app then boots clean with no Adoption Insights anywhere
  // — no error, no warning. These read the values the app actually resolves.
  it('declares the path, title and route ref the app renders the page under', () => {
    const tester = createExtensionTester(
      plugin.getExtension('page:adoption-insights'),
    );

    expect(tester.get(coreExtensionData.routePath)).toBe('/adoption-insights');
    expect(tester.get(coreExtensionData.title)).toBe('Adoption Insights');
    expect(tester.get(coreExtensionData.routeRef)).toBe(rootRouteRef);
  });

  it('registers the page and the API extension on the plugin', () => {
    // The API carries no extension data to assert, so this lookup is the only
    // thing standing between it and being dropped from `extensions` — at which
    // point the page renders and every request it makes fails.
    expect(plugin.getExtension('page:adoption-insights')).toBeDefined();
    expect(plugin.getExtension('api:adoption-insights')).toBeDefined();
  });

  it('registers the Top Plugins and Top Templates homepage widgets', () => {
    expect(
      plugin.getExtension(
        'home-page-widget:adoption-insights/top-plugins-card',
      ),
    ).toBeDefined();
    expect(
      plugin.getExtension(
        'home-page-widget:adoption-insights/top-templates-card',
      ),
    ).toBeDefined();
  });

  it('registers the Top Catalog Entities homepage widget', () => {
    expect(
      plugin.getExtension(
        'home-page-widget:adoption-insights/top-catalog-entities-card',
      ),
    ).toBeDefined();
  });

  it('registers the Top TechDocs homepage widget', () => {
    expect(
      plugin.getExtension(
        'home-page-widget:adoption-insights/top-techdocs-card',
      ),
    ).toBeDefined();
  });
});
