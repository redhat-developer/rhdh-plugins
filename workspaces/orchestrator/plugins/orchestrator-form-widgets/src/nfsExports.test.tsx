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
import plugin from './index';

describe('orchestrator-form-widgets NFS', () => {
  it('should export a valid frontend plugin', () => {
    expect(plugin).toBeDefined();
    expect(plugin.$$type).toBe('@backstage/FrontendPlugin');
  });

  it('should have the correct plugin id', () => {
    expect(plugin.pluginId).toBe('orchestrator-form-widgets');
  });

  it('registers the default form API at api:orchestrator-form-widgets', () => {
    const extensionIds = (
      plugin as { extensions?: ReadonlyArray<{ id: string }> }
    ).extensions?.map(extension => extension.id);
    expect(extensionIds).toEqual(['api:orchestrator-form-widgets']);
  });
});
