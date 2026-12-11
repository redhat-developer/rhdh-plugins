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
  highestSeverity,
  normalizeSeverity,
  SEVERITY_COLOR,
  SEVERITY_LABEL,
  SEVERITY_ORDER,
  severityColor,
  severityHex,
} from './severity';
import type { SecurityRemediationSeverity } from './types';

describe('severity helpers', () => {
  it('exposes a most-severe-first order with labels and colours', () => {
    expect(SEVERITY_ORDER).toEqual([
      'critical',
      'high',
      'medium',
      'low',
      'none',
      'unknown',
    ]);
    for (const severity of SEVERITY_ORDER) {
      expect(SEVERITY_LABEL[severity]).toBeTruthy();
      expect(SEVERITY_COLOR[severity]).toMatch(/^#/);
      expect(severityHex(severity)).toBe(SEVERITY_COLOR[severity]);
    }
  });

  it('falls back to the unknown colour for an unsupported severity', () => {
    expect(severityHex('bogus' as SecurityRemediationSeverity)).toBe(
      SEVERITY_COLOR.unknown,
    );
  });

  it('normalizes TPA and CVSS severity labels', () => {
    expect(normalizeSeverity('Critical')).toBe('critical');
    expect(normalizeSeverity('HIGH')).toBe('high');
    expect(normalizeSeverity('medium')).toBe('medium');
    expect(normalizeSeverity('moderate')).toBe('medium');
    expect(normalizeSeverity('low')).toBe('low');
    expect(normalizeSeverity('none')).toBe('none');
    expect(normalizeSeverity('weird')).toBe('unknown');
    expect(normalizeSeverity()).toBe('unknown');
    expect(normalizeSeverity(null)).toBe('unknown');
  });

  it('returns the highest severity from a list', () => {
    expect(highestSeverity([])).toBe('unknown');
    expect(highestSeverity(['low', 'high', 'medium'])).toBe('high');
    expect(highestSeverity(['unknown', null, 'critical', 'low'])).toBe(
      'critical',
    );
    expect(highestSeverity(['none', 'low'])).toBe('low');
  });

  it('maps severities to Backstage text colours', () => {
    expect(severityColor('critical')).toBe('danger');
    expect(severityColor('high')).toBe('danger');
    expect(severityColor('medium')).toBe('warning');
    expect(severityColor('low')).toBe('info');
    expect(severityColor('none')).toBe('info');
    expect(severityColor('unknown')).toBe('secondary');
  });
});
