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

import type {
  SecurityRemediationFinding,
  SecurityRemediationPackage,
  SecurityRemediationSeverity,
  SecurityRemediationSummary,
  PackageVerdict,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';
import {
  highestSeverity,
  normalizeSeverity,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import type {
  TpaAdvisory,
  TpaPackage,
  TpaRecommendEntry,
  TpaSbom,
} from './tpaTypes';

import { ecosystemFromPurl, versionFromPurl } from '../../purl';

export interface BuildSummaryOptions {
  entityRef: string;
  sbom: TpaSbom;
  packages: TpaPackage[];
  advisories: TpaAdvisory[];
  recommendations: Record<string, TpaRecommendEntry[]>;
  /** SBOM node id to package URL, used to resolve advisory statuses. */
  nodeIdToPurl?: ReadonlyMap<string, string>;
  sourceUrl?: string;
  now?: Date;
}

const SEVERITY_ORDER: SecurityRemediationSeverity[] = [
  'critical',
  'high',
  'medium',
  'low',
  'unknown',
];

const VERDICT_ORDER: PackageVerdict[] = [
  'remediated-available',
  'no-remediated-build',
  'affected',
  'unknown',
  'clean',
];

function packagePurl(pkg: TpaPackage): string | undefined {
  return pkg.purl?.[0]?.purl;
}

/**
 * Advisory statuses reference packages by SBOM node id, while package rows are
 * keyed by package URL. Resolve the id first, and only fall back to treating it
 * as a purl when the node is not part of the loaded inventory.
 */
function purlForNodeId(
  nodeId: string,
  nodeIdToPurl?: ReadonlyMap<string, string>,
): string | undefined {
  return (
    nodeIdToPurl?.get(nodeId) ??
    (nodeId.startsWith('pkg:') ? nodeId : undefined)
  );
}

/**
 * A recommended build is only a fix when TPA does not report it as affected.
 * The same advisory can list a build that still carries the finding.
 */
function isStillAffected(entry: TpaRecommendEntry): boolean {
  return (entry.vulnerabilities ?? []).some(
    vulnerability => (vulnerability.status ?? '').toLowerCase() === 'affected',
  );
}

/** Picks the suggested replacement for a purl, if TPA returned a clean one. */
function suggestedFor(
  purl: string,
  recommendations: Record<string, TpaRecommendEntry[]>,
): string | undefined {
  const entries = recommendations[purl] ?? [];
  const replacement = entries.find(
    entry => entry.package !== purl && !isStillAffected(entry),
  );
  return replacement?.package;
}

/**
 * Builds the aggregated entity payload from the four TPA responses.
 *
 * The recommendation lookup is only performed for purls that appear in an
 * affected advisory status, so a package with no findings is never presented
 * as "no remediated build".
 */
export function buildSummary(
  options: BuildSummaryOptions,
): SecurityRemediationSummary {
  const now = options.now ?? new Date();
  const findingsByCve = new Map<string, SecurityRemediationFinding>();
  const affected = new Set<string>();
  const advisoryFixedVersions = new Map<string, Set<string>>();

  for (const advisory of options.advisories) {
    for (const status of advisory.status ?? []) {
      if ((status.status ?? '').toLowerCase() !== 'affected') {
        continue;
      }

      const severity = highestSeverity(
        (status.scores ?? []).map(score => score.severity),
      );
      const affectedPurls = (status.packages ?? [])
        .map(pkg => purlForNodeId(pkg.id, options.nodeIdToPurl))
        .filter((purl): purl is string => Boolean(purl));
      affectedPurls.forEach(purl => {
        affected.add(purl);
        const versions = advisoryFixedVersions.get(purl) ?? new Set<string>();
        for (const version of status.fixed_versions ?? []) {
          if (version) versions.add(version);
        }
        advisoryFixedVersions.set(purl, versions);
      });

      const existing = findingsByCve.get(status.identifier);
      const finding: SecurityRemediationFinding = {
        advisoryId: advisory.identifier,
        cve: status.identifier,
        title: status.title ?? advisory.title ?? undefined,
        severity,
        status: status.status,
        fixedVersions: status.fixed_versions ?? [],
        affectedPurls,
        advisoryUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(
          status.identifier,
        )}`,
      };

      if (
        !existing ||
        SEVERITY_ORDER.indexOf(finding.severity) <
          SEVERITY_ORDER.indexOf(existing.severity)
      ) {
        findingsByCve.set(status.identifier, finding);
      }
    }
  }

  const findings = [...findingsByCve.values()].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
      a.cve.localeCompare(b.cve),
  );

  const packages: SecurityRemediationPackage[] = options.packages.map(pkg => {
    const purl = packagePurl(pkg) ?? '';
    const isAffected = affected.has(purl);
    const suggestedPurl = isAffected
      ? suggestedFor(purl, options.recommendations)
      : undefined;

    let verdict: PackageVerdict;
    if (!purl) {
      verdict = 'unknown';
    } else if (!isAffected) {
      verdict = 'clean';
    } else {
      verdict = suggestedPurl ? 'remediated-available' : 'no-remediated-build';
    }

    return {
      purl,
      name: pkg.name,
      version: pkg.version ?? undefined,
      ecosystem: purl ? ecosystemFromPurl(purl) : undefined,
      licenses: (pkg.licenses ?? []).map(license => license.license_name),
      verdict,
      recommendedVersion: suggestedPurl
        ? versionFromPurl(suggestedPurl)
        : undefined,
      recommendedPurl: suggestedPurl,
      advisoryFixedVersions: [...(advisoryFixedVersions.get(purl) ?? [])],
    };
  });

  packages.sort(
    (a, b) =>
      VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) ||
      a.name.localeCompare(b.name),
  );

  const counts = findings.reduce<Record<SecurityRemediationSeverity, number>>(
    (acc, finding) => {
      acc[finding.severity] += 1;
      return acc;
    },
    { critical: 0, high: 0, medium: 0, low: 0, none: 0, unknown: 0 },
  );

  const actionable = packages.filter(
    pkg => pkg.verdict === 'remediated-available',
  ).length;
  const unavailable = packages.filter(
    pkg => pkg.verdict === 'no-remediated-build',
  ).length;

  const ingested = options.sbom.ingested
    ? Date.parse(options.sbom.ingested)
    : Number.NaN;
  const ageHours = Number.isFinite(ingested)
    ? Math.max(0, Math.round((now.getTime() - ingested) / 3_600_000))
    : null;

  return {
    entityRef: options.entityRef,
    sbom: {
      id: options.sbom.id,
      documentId: options.sbom.document_id,
      name: options.sbom.name,
      ingestedAt: options.sbom.ingested,
      packageCount: options.packages.length,
    },
    signals: {
      packages: options.packages.length,
      findings: counts,
      remediation: {
        actionable,
        unavailable,
        coveragePct:
          actionable + unavailable === 0
            ? 0
            : Math.round((actionable / (actionable + unavailable)) * 100),
      },
      freshness: { ageHours },
      runtime: { state: 'not-configured' },
    },
    findings,
    packages,
    remediation: { enabled: false },
    sourceUrl: options.sourceUrl,
  };
}

/** Re-exported for callers that only need the normalization helper. */
export { normalizeSeverity };
