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

import type { SecurityRemediationSeverity } from './types';

/**
 * Severity order used for sorting and the legend, most severe first.
 * @public
 */
export const SEVERITY_ORDER: SecurityRemediationSeverity[] = [
  'critical',
  'high',
  'medium',
  'low',
  'none',
  'unknown',
];

/**
 * Display labels, matching the TPA vulnerability view.
 * @public
 */
export const SEVERITY_LABEL: Record<SecurityRemediationSeverity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'None',
  unknown: 'Unknown',
};

/**
 * Severity colours used by TPA.
 *
 * These are the PatternFly 6 global severity tokens TPA resolves in its light
 * theme: critical `red-orange-60`, high `orange-50`, medium `yellow-40`, low
 * `gray-50`, none `blue-40` and unknown `gray-30`.
 * @public
 */
export const SEVERITY_COLOR: Record<SecurityRemediationSeverity, string> = {
  critical: '#b1380b',
  high: '#ca6c0f',
  medium: '#dca614',
  low: '#707070',
  none: '#4394e5',
  unknown: '#c7c7c7',
};

/**
 * Returns the TPA colour for a severity.
 * @public
 */
export function severityHex(severity: SecurityRemediationSeverity): string {
  return SEVERITY_COLOR[severity] ?? SEVERITY_COLOR.unknown;
}

/**
 * Normalizes a CVSS severity label coming from TPA.
 * @public
 */
export function normalizeSeverity(
  value?: string | null,
): SecurityRemediationSeverity {
  switch ((value ?? '').toLowerCase()) {
    case 'critical':
      return 'critical';
    case 'high':
      return 'high';
    case 'medium':
    case 'moderate':
      return 'medium';
    case 'low':
      return 'low';
    case 'none':
      return 'none';
    default:
      return 'unknown';
  }
}

/**
 * Returns the highest severity in a list.
 * @public
 */
export function highestSeverity(
  values: Array<string | null | undefined>,
): SecurityRemediationSeverity {
  let best: SecurityRemediationSeverity = 'unknown';
  for (const value of values) {
    const severity = normalizeSeverity(value);
    if (SEVERITY_ORDER.indexOf(severity) < SEVERITY_ORDER.indexOf(best)) {
      best = severity;
    }
  }
  return best;
}

/**
 * Maps a severity to a Backstage UI text color token.
 * @public
 */
export function severityColor(
  severity: SecurityRemediationSeverity,
): 'danger' | 'warning' | 'info' | 'secondary' {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'danger';
    case 'medium':
      return 'warning';
    case 'low':
    case 'none':
      return 'info';
    default:
      return 'secondary';
  }
}
