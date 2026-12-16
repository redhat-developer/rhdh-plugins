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
  rankRemediationBuilds,
  selectRemediationBuild,
  type SecurityRemediationPackage,
  type SecurityRemediationSummary,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { basePurl } from '../purl';

/** Facts a remediation provider contributes for one package (keyed by base purl). */
export interface RemediationFacts {
  securityLevel?: string;
  repository?: string;
  /** Every remediated build the provider publishes for this package. */
  builds?: string[];
}

/** One provider's contribution to a summary. */
export interface RemediationEnrichment {
  /** Integration id, e.g. `lightwell`. */
  provider: string;
  facts: Record<string, RemediationFacts>;
}

function remediationSignals(packages: SecurityRemediationPackage[]) {
  const actionable = packages.filter(
    pkg => pkg.verdict === 'remediated-available',
  ).length;
  const unavailable = packages.filter(
    pkg => pkg.verdict === 'no-remediated-build',
  ).length;
  return {
    actionable,
    unavailable,
    coveragePct:
      actionable + unavailable === 0
        ? 0
        : Math.round((actionable / (actionable + unavailable)) * 100),
  };
}

/**
 * Applies a remediation provider's facts to an already-built summary.
 *
 * The source (TPA) owns findings and verdicts; a provider can upgrade a
 * package from "no remediated build" when it publishes a fix, and can supply
 * the recommended version when the source has none.
 */
export function applyRemediationFacts(
  summary: SecurityRemediationSummary,
  enrichment: RemediationEnrichment,
): SecurityRemediationSummary {
  const packages = summary.packages.map(pkg => {
    const facts = pkg.purl ? enrichment.facts[basePurl(pkg.purl)] : undefined;
    if (!facts) {
      return pkg;
    }
    // Least disruptive first: an in-place vendor build beats a newer line.
    const builds = rankRemediationBuilds(pkg.version, facts.builds ?? []);
    const verdict =
      pkg.verdict === 'no-remediated-build' && builds.length > 0
        ? 'remediated-available'
        : pkg.verdict;
    return {
      ...pkg,
      verdict,
      recommendedVersion:
        pkg.recommendedVersion ?? selectRemediationBuild(pkg.version, builds),
      remediation: { provider: enrichment.provider, ...facts, builds },
    };
  });

  return {
    ...summary,
    packages,
    signals: {
      ...summary.signals,
      remediation: remediationSignals(packages),
    },
    remediation: { provider: enrichment.provider, enabled: true },
  };
}

/** Records that a provider was configured but could not contribute. */
export function withRemediationError(
  summary: SecurityRemediationSummary,
  provider: string,
  error: 'auth-expired' | 'unavailable',
): SecurityRemediationSummary {
  return {
    ...summary,
    remediation: { provider, enabled: true, error },
  };
}
