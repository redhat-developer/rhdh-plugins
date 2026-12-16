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

import { fixTargets, primaryRemediation } from './remediation';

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

  it('falls back to the in-place build when the recommendation is unpublished', () => {
    expect(primaryRemediation({ ...pkg, recommendedVersion: '1.9.0' })).toBe(
      '1.2.11.rhlw-00001',
    );
  });
});

describe('fixTargets', () => {
  it('offers only confirmed remediated builds, in-place first', () => {
    expect(fixTargets(pkg)).toEqual(['1.2.11.rhlw-00001', '1.5.18.rhlw-00003']);
  });

  it('recommends the in-place build when the payload lists the newest first', () => {
    expect(
      primaryRemediation({
        ...pkg,
        recommendedVersion: undefined,
        remediation: {
          builds: ['1.6.1.rhlw-00003', '1.2.11.rhlw-00001'],
        },
      }),
    ).toBe('1.2.11.rhlw-00001');
  });

  it('offers the recommended version when no builds are listed', () => {
    expect(fixTargets({ ...pkg, remediation: undefined })).toEqual([
      '1.2.11.rhlw-00001',
    ]);
  });

  it('offers nothing when only an advisory version is known', () => {
    expect(
      fixTargets({
        ...pkg,
        remediation: undefined,
        recommendedVersion: undefined,
        advisoryFixedVersions: ['1.2.12'],
      }),
    ).toEqual([]);
  });
});
