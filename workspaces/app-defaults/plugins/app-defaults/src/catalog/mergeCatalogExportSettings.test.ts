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

import { mergeCatalogExportSettings } from './mergeCatalogExportSettings';

describe('mergeCatalogExportSettings', () => {
  it('returns undefined when export is not enabled', () => {
    expect(mergeCatalogExportSettings({ enabled: false }, [])).toBeUndefined();
    expect(mergeCatalogExportSettings(undefined, [])).toBeUndefined();
  });

  it('merges config with exportConfig inputs when enabled', () => {
    const onSuccess = jest.fn();
    const result = mergeCatalogExportSettings({ enabled: true }, [
      {
        exporters: { csv: { fileName: 'a.csv' } as never },
        onSuccess,
      },
    ]);

    expect(result?.enabled).toBe(true);
    expect(result?.exporters).toEqual({ csv: { fileName: 'a.csv' } });
    expect(result?.onSuccess).toBe(onSuccess);
  });
});
