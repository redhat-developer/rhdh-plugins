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

import { RUN_WORKFLOW_SCAFFOLDER_URL } from './constants';

describe('RUN_WORKFLOW_SCAFFOLDER_URL', () => {
  const url = new URL(RUN_WORKFLOW_SCAFFOLDER_URL, 'http://localhost');

  it('targets the scaffolder templates page', () => {
    expect(url.pathname).toBe('/create/templates');
  });

  it('filters to templates tagged orchestrator', () => {
    expect(url.searchParams.get('filters[kind]')).toBe('template');
    expect(url.searchParams.get('filters[tags]')).toBe('orchestrator');
    expect(url.searchParams.get('filters[user]')).toBe('all');
  });

  it('does not rely on the fragile spec.type filter', () => {
    expect(url.searchParams.get('filters[type]')).toBeNull();
  });
});
