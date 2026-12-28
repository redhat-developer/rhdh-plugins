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
import { affectedPackageNames, packageNameFromPurl } from './purl';

describe('packageNameFromPurl', () => {
  it('takes the artifact name from a namespaced purl', () => {
    expect(
      packageNameFromPurl('pkg:maven/ch.qos.logback/logback-classic@1.2.11'),
    ).toBe('logback-classic');
  });

  it('takes the name from an unnamespaced purl', () => {
    expect(packageNameFromPurl('pkg:pypi/pypdf2@3.0.1')).toBe('pypdf2');
  });

  it('ignores qualifiers and subpaths', () => {
    expect(
      packageNameFromPurl('pkg:npm/%40scope/name@1.0.0?arch=arm64#bin'),
    ).toBe('@scope/name');
  });

  it('returns undefined for a value that is not a purl', () => {
    expect(packageNameFromPurl('logback-classic')).toBeUndefined();
  });
});

describe('affectedPackageNames', () => {
  it('deduplicates package names', () => {
    expect(
      affectedPackageNames([
        'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
        'pkg:maven/ch.qos.logback/logback-classic@1.2.10',
        'pkg:maven/ch.qos.logback/logback-core@1.2.11',
      ]),
    ).toBe('logback-classic, logback-core');
  });

  it('returns an empty string when there are no purls', () => {
    expect(affectedPackageNames([])).toBe('');
  });
});
