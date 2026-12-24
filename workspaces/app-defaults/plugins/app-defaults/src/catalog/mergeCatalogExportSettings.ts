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

import type { CatalogExportSettings } from '@backstage/plugin-catalog';

/**
 * Merges page `exportSettings` config with `exportConfig` extension inputs,
 * matching upstream `page:catalog` behavior.
 *
 * @internal
 */
export function mergeCatalogExportSettings(
  configSettings:
    | {
        enabled?: boolean;
        disableBuiltinExporters?: boolean;
      }
    | undefined,
  exportConfigInputs: Array<Partial<CatalogExportSettings> | undefined>,
): CatalogExportSettings | undefined {
  const merged: CatalogExportSettings = {
    ...configSettings,
  };

  for (const data of exportConfigInputs) {
    if (!data) {
      continue;
    }
    if (data.exporters) {
      merged.exporters = {
        ...merged.exporters,
        ...data.exporters,
      };
    }
    if (data.columns && !merged.columns) {
      merged.columns = data.columns;
    }
    if (data.onSuccess && !merged.onSuccess) {
      merged.onSuccess = data.onSuccess;
    }
    if (data.onError && !merged.onError) {
      merged.onError = data.onError;
    }
  }

  return merged.enabled ? merged : undefined;
}
