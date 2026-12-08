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

/**
 * RHDH app module for the new frontend system.
 *
 * @packageDocumentation
 */

import { createFrontendFeatureLoader } from '@backstage/frontend-plugin-api';

import {
  appDefaultsModule,
  appDefaultsTranslationsModule,
} from './appDefaultsModule';
import { appDefaultsTranslations } from './translations';
import { apiDocsPluginOverride } from './api-docs/apiDocsPluginOverride';
import { catalogPluginOverride } from './catalog/catalogPluginOverride';
import { catalogModule } from './catalog/catalogModule';
import { catalogGraphPluginOverride } from './catalog-graph/catalogGraphPluginOverride';
import { docsPluginOverride } from './docs/docsPluginOverride';
import { scaffolderPluginOverride } from './scaffolder/scaffolderPluginOverride';
import { learningPathsModule } from './learning-paths';
import globalHeaderPlugin from './global-header/plugin';
import { globalHeaderModule } from './global-header/extensions/globalHeaderModule';
import { globalHeaderTranslationsModule } from './global-header/globalHeaderTranslationsModule';

export { appDefaultsModule };

export { appDefaultsTranslationsModule };

export { appDefaultsTranslations };

export { appDefaultsTranslationRef } from './translations';

export { autoLogoutElement } from './autoLogout/autoLogoutExtension';

export { appThemeApiExtension } from './theme/appThemeApiExtension';

export {
  appDrawerExtension,
  appDrawerModule,
  appLayoutExtension,
  appLayoutModule,
} from './layout/appLayoutModule';

export { learningPathsModule } from './learning-paths';

export { localizedPageLayoutExtension } from './pageLayout/pageLayoutExtension';

export { catalogModule } from './catalog/catalogModule';

export {
  appSidebarExtension,
  appSidebarModule,
} from './sidebar/appSidebarModule';
export { AppSidebar } from './sidebar/AppSidebar';
export type { AppSidebarProps } from './sidebar/AppSidebar';
export { sidebarDefaultPinElement } from './sidebar/sidebarDefaultPinElement';
export {
  CompanyLogo,
  useBrandingFullLogo,
  useBrandingIconLogo,
} from './sidebar/logo';
export type { CompanyLogoProps, LogoURLs } from './sidebar/logo';

export { globalHeaderModule };
export { globalHeaderTranslationsModule };
export { globalHeaderTranslations } from './global-header/translations';
export { globalHeaderTranslationRef } from './global-header/translations/ref';
export { default as globalHeaderPlugin } from './global-header/plugin';

/**
 * Full-width and compact Red Hat Developer Hub logo SVGs.
 * Sourced from `./theme/logos` so the root barrel does not pull theme side
 * effects (font injection / BUI CSS). For `rhdhThemeModule`, use
 * `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-module`.
 *
 * @public
 */
export { LogoFull, LogoIcon } from './theme/logos';

/**
 * Feature loader that registers the RHDH app defaults module, the global
 * header (wrapper module, default toolbar/menu plugin, and translations),
 * the RHDH theme module, the catalog entity header layout that localizes the
 * catalog tab titles, and all plugin overrides (catalog, catalog graph,
 * scaffolder, API docs, TechDocs) that add empty-state pages when no entities
 * are available.
 *
 * Includes `rhdhThemeModule` (loaded lazily so importing other root exports
 * does not inject fonts/BUI CSS). Do not also register
 * `@red-hat-developer-hub/backstage-plugin-theme`, or theme blueprints will
 * overlap — remove that package when adopting this loader.
 *
 * @public
 */
export default createFrontendFeatureLoader({
  loader() {
    return [
      appDefaultsModule,
      appDefaultsTranslationsModule,
      globalHeaderModule,
      globalHeaderPlugin,
      globalHeaderTranslationsModule,
      // Lazy: side-effecting fonts / BUI CSS load only when this feature runs.
      import('./theme'),
      learningPathsModule,
      catalogPluginOverride,
      catalogModule,
      catalogGraphPluginOverride,
      scaffolderPluginOverride,
      apiDocsPluginOverride,
      docsPluginOverride,
    ];
  },
});
