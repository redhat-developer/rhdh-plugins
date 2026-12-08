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

import { entityDependenciesLayoutExtension } from './entityDependenciesLayoutExtension';
import { entityOverviewLayoutExtension } from './entityOverviewLayoutExtension';

/**
 * Catalog entity page layout overrides for app-defaults (RHIDP-16564).
 *
 * Overview alerts attach to `entity-content-layout:catalog/rhdh` (not a
 * stock overview content override), so disabling that layout restores
 * upstream Overview selection / stock default layout.
 *
 * @internal
 */
export const entityPageLayoutExtensions = [
  entityOverviewLayoutExtension,
  entityDependenciesLayoutExtension,
];
