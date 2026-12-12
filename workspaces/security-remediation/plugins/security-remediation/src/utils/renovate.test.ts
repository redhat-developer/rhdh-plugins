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

import {
  DEFAULT_RENOVATE_PRESET,
  DEFAULT_RENOVATE_REGISTRY_URL,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { buildRenovateConfig, mavenCoordinate } from './renovate';

const logback: SecurityRemediationPackage = {
  purl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11',
  name: 'logback-classic',
  version: '1.2.11',
  ecosystem: 'maven',
  licenses: ['EPL-1.0'],
  verdict: 'remediated-available',
  recommendedVersion: '1.2.11.rhlw-00001',
  recommendedPurl: 'pkg:maven/ch.qos.logback/logback-classic@1.2.11.rhlw-00001',
};

const clean: SecurityRemediationPackage = {
  purl: 'pkg:maven/org.apache.commons/commons-lang3@3.12.0',
  name: 'commons-lang3',
  version: '3.12.0',
  ecosystem: 'maven',
  licenses: ['Apache-2.0'],
  verdict: 'clean',
};

describe('mavenCoordinate', () => {
  it('extracts group and artifact from a maven purl', () => {
    expect(mavenCoordinate(logback.purl)).toBe(
      'ch.qos.logback:logback-classic',
    );
  });

  it('returns undefined for other ecosystems', () => {
    expect(mavenCoordinate('pkg:npm/left-pad@1.3.0')).toBeUndefined();
  });
});

describe('buildRenovateConfig', () => {
  it('emits a complete renovate.json using the defaults', () => {
    const config = JSON.parse(buildRenovateConfig([logback, clean])!);

    expect(config.$schema).toBe(
      'https://docs.renovatebot.com/renovate-schema.json',
    );
    expect(config.extends).toEqual([
      'config:recommended',
      DEFAULT_RENOVATE_PRESET,
    ]);
    expect(config.osvVulnerabilityAlerts).toBe(false);
    expect(config.packageRules).toEqual([
      {
        description:
          'Lightwell remediated build for ch.qos.logback:logback-classic',
        matchManagers: ['custom.regex'],
        matchDatasources: ['maven'],
        matchPackageNames: ['ch.qos.logback:logback-classic'],
        registryUrls: [DEFAULT_RENOVATE_REGISTRY_URL],
        allowedVersions: String.raw`/^1\.2\.11\.rhlw-\d+$/`,
        prPriority: 10,
        groupName: 'Lightwell remediated builds',
      },
    ]);
  });

  it('honours preset and registryUrl overrides', () => {
    const config = JSON.parse(
      buildRenovateConfig([logback], {
        preset: 'github>acme/renovate-config:java-remediated#v2.0.0',
        registryUrl: 'http://localhost:8082/artifactory/maven-all',
      })!,
    );

    expect(config.extends[1]).toBe(
      'github>acme/renovate-config:java-remediated#v2.0.0',
    );
    expect(config.packageRules[0].registryUrls).toEqual([
      'http://localhost:8082/artifactory/maven-all',
    ]);
  });

  it('anchors on the recommended line, not Maven Central', () => {
    const config = JSON.parse(buildRenovateConfig([logback])!);

    expect(config.packageRules[0].allowedVersions).not.toContain('1.2.13');
  });

  it('keeps normalised upstream versions such as 1.33.0', () => {
    const snakeyaml: SecurityRemediationPackage = {
      ...clean,
      purl: 'pkg:maven/org.yaml/snakeyaml@1.33',
      name: 'snakeyaml',
      version: '1.33',
      verdict: 'remediated-available',
      recommendedVersion: '1.33.0.rhlw-00001',
      recommendedPurl: 'pkg:maven/org.yaml/snakeyaml@1.33.0.rhlw-00001',
    };

    const config = JSON.parse(buildRenovateConfig([snakeyaml])!);

    expect(config.packageRules[0].allowedVersions).toBe(
      String.raw`/^1\.33\.0\.rhlw-\d+$/`,
    );
  });

  it('emits one rule per coordinate', () => {
    const config = JSON.parse(buildRenovateConfig([logback, logback])!);

    expect(config.packageRules).toHaveLength(1);
  });

  it('returns undefined when no package has a remediated build', () => {
    expect(buildRenovateConfig([clean])).toBeUndefined();
    expect(buildRenovateConfig([])).toBeUndefined();
  });
});
