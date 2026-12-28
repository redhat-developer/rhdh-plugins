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
  RiArrowDownDoubleFill,
  RiArrowUpDoubleLine,
  RiBookmarkFill,
  RiCheckboxBlankCircleFill,
  RiSkipUpFill,
} from '@remixicon/react';
import {
  SEVERITY_COLOR,
  type SecurityRemediationSeverity,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

const SEVERITY_ICON = {
  critical: RiBookmarkFill,
  high: RiArrowUpDoubleLine,
  medium: RiSkipUpFill,
  low: RiArrowDownDoubleFill,
} as const;

/**
 * The shared severity glyph: badge for critical, chevrons for high and low,
 * skip-up for medium. None and unknown fall back to a neutral dot.
 */
export function SeverityIcon({
  severity,
  size = 16,
}: {
  severity: SecurityRemediationSeverity;
  size?: number;
}) {
  let Icon = RiCheckboxBlankCircleFill;
  if (
    severity === 'critical' ||
    severity === 'high' ||
    severity === 'medium' ||
    severity === 'low'
  ) {
    Icon = SEVERITY_ICON[severity];
  }
  return (
    <Icon size={size} color={SEVERITY_COLOR[severity]} aria-hidden="true" />
  );
}
