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

import {
  DEFAULT_RENOVATE_PRESET,
  DEFAULT_RENOVATE_REGISTRY_URL,
  type SecurityRemediationPackage,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/** Inputs that point the generated config at the right preset and registry. */
export interface RenovateConfigOptions {
  preset?: string;
  registryUrl?: string;
}

interface RemediationRule {
  description: string;
  matchManagers: string[];
  matchDatasources: string[];
  matchPackageNames: string[];
  registryUrls: string[];
  allowedVersions: string;
  prPriority: number;
  groupName: string;
}

const RHLW_SUFFIX = /[.-]rhlw-\d+$/;

/** Splits `pkg:maven/group/name@version` into a Maven coordinate. */
export function mavenCoordinate(purl: string): string | undefined {
  const match = /^pkg:maven\/([^/]+)\/([^@?]+)/.exec(purl);
  if (!match) {
    return undefined;
  }
  return `${decodeURIComponent(match[1])}:${decodeURIComponent(match[2])}`;
}

/**
 * Builds a complete `renovate.json` that keeps Renovate on the release line
 * TPA recommends instead of Maven Central's newest version.
 *
 * The Lightwell preset supplies the `pom.xml` regex manager and the versioning
 * scheme; the per-package `allowedVersions` anchor is what makes the result
 * exact. Without it Renovate picks 1.2.13 over 1.2.11.rhlw-00001, because the
 * maven datasource merges every registry and then sorts by version.
 */
export function buildRenovateConfig(
  packages: SecurityRemediationPackage[],
  options: RenovateConfigOptions = {},
): string | undefined {
  const preset = options.preset ?? DEFAULT_RENOVATE_PRESET;
  const registryUrl = options.registryUrl ?? DEFAULT_RENOVATE_REGISTRY_URL;
  const rules = new Map<string, RemediationRule>();

  for (const pkg of packages) {
    if (!pkg.recommendedVersion || !pkg.purl) {
      continue;
    }
    const coordinate = mavenCoordinate(pkg.purl);
    if (!coordinate) {
      continue;
    }

    const upstream = pkg.recommendedVersion.replace(RHLW_SUFFIX, '');
    if (!upstream || upstream === pkg.recommendedVersion) {
      continue;
    }
    const escaped = upstream.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    rules.set(coordinate, {
      description: `Lightwell remediated build for ${coordinate}`,
      matchManagers: ['custom.regex'],
      matchDatasources: ['maven'],
      matchPackageNames: [coordinate],
      registryUrls: [registryUrl],
      allowedVersions: `/^${escaped}\\.rhlw-\\d+$/`,
      prPriority: 10,
      groupName: 'Lightwell remediated builds',
    });
  }

  if (rules.size === 0) {
    return undefined;
  }

  return JSON.stringify(
    {
      $schema: 'https://docs.renovatebot.com/renovate-schema.json',
      extends: ['config:recommended', preset],
      osvVulnerabilityAlerts: false,
      packageRules: [...rules.values()],
    },
    null,
    2,
  );
}
