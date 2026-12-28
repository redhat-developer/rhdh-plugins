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
 * Shared UI components and extension APIs for the RHDH app shell.
 *
 * @packageDocumentation
 */

export { AppDrawerContentBlueprint } from './drawer';
export { appDrawerContentDataRef } from './drawer';
export { ApplicationDrawer } from './drawer';

export { useAppDrawer } from './drawer';
export type { AppDrawerContent, AppDrawerApi } from './drawer';
export type { ApplicationDrawerProps } from './drawer';
export type { DrawerPanelProps } from './drawer';

export { TemplateCardActionBlueprint } from './templateCard';
export { templateCardActionDataRef } from './templateCard';
export { TemplateCardBadgeBlueprint } from './templateCard';
export { templateCardBadgeDataRef } from './templateCard';
export { templateCardExtension, templateCardModule } from './templateCard';
export type {
  TemplateCardActionData,
  TemplateCardActionProps,
  TemplateCardBadgeData,
} from './templateCard';

export {
  EntityAlert,
  EntityAlertBlueprint,
  CatalogColumnBlueprint,
  catalogColumnDataRef,
  applyColumnDisplayOptions,
  createFieldPathColumn,
  resolveEntityFieldPath,
  buildCatalogTableColumnsFunc,
  isCatalogColumnWidthPercent,
  normalizeCatalogColumnWidth,
  entityMatchesCatalogColumnFilter,
  getCatalogTableEffectiveKind,
  isCatalogColumnVisibleInContext,
} from './catalog';
export type {
  EntityAlertProps,
  EntityAlertType,
  CatalogColumnContribution,
  CatalogColumnDisplayOptions,
  CatalogColumnEntityFilter,
  CatalogColumnFactory,
  ColumnFactory,
  CreateFieldPathColumnOptions,
} from './catalog';

export { appReactTranslations, appReactTranslationRef } from './translations';

export { SidebarDividerBlueprint } from './sidebar';
export { SidebarElementBlueprint } from './sidebar';
export { sidebarElementDataRef } from './sidebar';
export { SidebarItemBlueprint } from './sidebar';
export { sidebarItemDataRef } from './sidebar';
export { SidebarItemGroupBlueprint } from './sidebar';
export { sidebarItemGroupDataRef } from './sidebar';
export { SidebarSpacerBlueprint } from './sidebar';
export type {
  SidebarElementData,
  SidebarGroupVariant,
  SidebarIcon,
  SidebarItemData,
  SidebarItemGroupData,
} from './sidebar';

export { GlobalHeaderComponentBlueprint } from './globalHeader';
export { GlobalHeaderMenuItemBlueprint } from './globalHeader';
export {
  globalHeaderComponentDataRef,
  globalHeaderMenuItemDataRef,
} from './globalHeader';
export {
  GlobalHeaderProvider,
  useGlobalHeaderComponents,
  useGlobalHeaderMenuItems,
} from './globalHeader';
export type {
  GlobalHeaderComponentData,
  GlobalHeaderMenuItemData,
  GlobalHeaderMenuItemParams,
  GlobalHeaderComponentParams,
} from './globalHeader';
