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

import { editUrl } from './editUrl';

describe('editUrl', () => {
  it('accepts http and https URLs', () => {
    expect(
      editUrl('https://github.com/acme/app/edit/main/catalog-info.yaml'),
    ).toBe('https://github.com/acme/app/edit/main/catalog-info.yaml');
    expect(editUrl('http://example.com/edit')).toBe('http://example.com/edit');
  });

  it('rejects empty, invalid and non-http URLs', () => {
    expect(editUrl()).toBeUndefined();
    expect(editUrl('not a url')).toBeUndefined();
    expect(editUrl('ftp://example.com/file')).toBeUndefined();
  });
});
