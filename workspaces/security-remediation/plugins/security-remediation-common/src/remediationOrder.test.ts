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
  remediationRelease,
  remediationUpstream,
  selectRemediationBuild,
} from './remediationOrder';

const BUILDS = [
  '1.6.1.rhlw-00003',
  '1.6.1.rhlw-00001',
  '1.5.18.rhlw-00003',
  '1.2.12.rhlw-00005',
  '1.2.12.rhlw-00001',
  '1.2.11.rhlw-00001',
];

describe('remediationUpstream', () => {
  it('strips the vendor suffix', () => {
    expect(remediationUpstream('1.2.11.rhlw-00001')).toBe('1.2.11');
    expect(remediationUpstream('1.2.11')).toBe('1.2.11');
    expect(remediationRelease('1.2.11.rhlw-00005')).toBe(5);
    expect(remediationRelease('1.2.11')).toBe(-1);
    // Advisory versions use a `+rhlw.N` suffix.
    expect(remediationUpstream('3.0.1+rhlw.1')).toBe('3.0.1');
    expect(remediationRelease('3.0.1+rhlw.1')).toBe(1);
  });
});

describe('rankRemediationBuilds', () => {
  it('puts the in-place vendor build first', () => {
    expect(selectRemediationBuild('1.2.11', BUILDS)).toBe('1.2.11.rhlw-00001');
  });

  it('orders the rest from the same line to the newest', () => {
    expect(rankRemediationBuilds('1.2.11', BUILDS)).toEqual([
      '1.2.11.rhlw-00001',
      '1.2.12.rhlw-00005',
      '1.2.12.rhlw-00001',
      '1.5.18.rhlw-00003',
      '1.6.1.rhlw-00003',
      '1.6.1.rhlw-00001',
    ]);
  });

  it('takes the lowest patch on the same line when there is no in-place build', () => {
    expect(
      selectRemediationBuild('1.2.11', [
        '1.6.1.rhlw-00001',
        '1.2.14.rhlw-00002',
        '1.2.12.rhlw-00001',
      ]),
    ).toBe('1.2.12.rhlw-00001');
  });

  it('takes the nearest newer line when the minor has no fix', () => {
    expect(
      selectRemediationBuild('1.2.11', [
        '1.9.0.rhlw-00001',
        '1.5.18.rhlw-00003',
      ]),
    ).toBe('1.5.18.rhlw-00003');
  });

  it('falls back to a newer major when nothing else exists', () => {
    expect(selectRemediationBuild('1.2.11', ['2.0.0.rhlw-00001'])).toBe(
      '2.0.0.rhlw-00001',
    );
  });

  it('prefers the newest vendor release of the same upstream version', () => {
    expect(
      selectRemediationBuild('1.2.11', [
        '1.2.11.rhlw-00001',
        '1.2.11.rhlw-00003',
      ]),
    ).toBe('1.2.11.rhlw-00003');
  });

  it('uses an older build only when nothing newer exists', () => {
    expect(selectRemediationBuild('2.0.0', ['1.5.0.rhlw-00001'])).toBe(
      '1.5.0.rhlw-00001',
    );
  });

  it('handles snapshot versions', () => {
    expect(
      selectRemediationBuild('1.0-SNAPSHOT', [
        '1.6.1.rhlw-00001',
        '1.0.1.rhlw-00002',
      ]),
    ).toBe('1.0.1.rhlw-00002');
  });
});
