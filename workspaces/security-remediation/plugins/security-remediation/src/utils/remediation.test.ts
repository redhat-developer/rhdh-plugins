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

import type { SecurityRemediationPackage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { mavenDependencySnippet, primaryRemediation } from './remediation';

const pkg: SecurityRemediationPackage = {
  purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
  name: 'logback-classic',
  version: '1.2.11',
  ecosystem: 'maven',
  licenses: ['EPL-1.0'],
  verdict: 'remediated-available',
  recommendedVersion: '1.2.11.rhlw-00001',
  remediation: {
    builds: ['1.5.18.rhlw-00003', '1.2.11.rhlw-00001'],
  },
};

describe('primaryRemediation', () => {
  it('prefers the recommended build when Lightwell publishes it', () => {
    expect(primaryRemediation(pkg)).toBe('1.2.11.rhlw-00001');
  });

  it('falls back to the newest build', () => {
    expect(primaryRemediation({ ...pkg, recommendedVersion: '1.9.0' })).toBe(
      '1.5.18.rhlw-00003',
    );
  });
});

describe('mavenDependencySnippet', () => {
  it('builds a copyable dependency block', () => {
    expect(mavenDependencySnippet(pkg)).toBe(
      [
        '<dependency>',
        '  <groupId>ch.qos.logback</groupId>',
        '  <artifactId>logback-classic</artifactId>',
        '  <version>1.2.11.rhlw-00001</version>',
        '</dependency>',
      ].join('\n'),
    );
  });

  it('ignores non-Maven packages', () => {
    expect(
      mavenDependencySnippet({ ...pkg, purl: 'pkg:pypi/requests@2.31.0' }),
    ).toBeUndefined();
  });
});
