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
  resolveGroupTabAttention,
  resolveTabAttentionForPath,
} from './resolveTabAttentionForPath';

describe('resolveTabAttentionForPath', () => {
  const attentions = new Map([
    ['/scorecard', 'critical' as const],
    ['/kubernetes', 'info' as const],
  ]);

  it('matches catalog tab id to routePath', () => {
    expect(
      resolveTabAttentionForPath(attentions, {
        id: '/scorecard',
        href: 'scorecard',
      }),
    ).toBe('critical');
  });

  it('matches a relative href without a leading slash', () => {
    expect(
      resolveTabAttentionForPath(attentions, {
        id: 'other',
        href: 'kubernetes',
      }),
    ).toBe('info');
  });

  it('matches a full entity URL suffix at a slash boundary', () => {
    expect(
      resolveTabAttentionForPath(attentions, {
        id: 'other',
        href: '/catalog/default/component/example-website/scorecard',
      }),
    ).toBe('critical');
  });

  it('does not treat a shorter path as a suffix of another tab', () => {
    expect(
      resolveTabAttentionForPath(new Map([['/card', 'warning']]), {
        id: '/scorecard',
        href: '/catalog/default/component/example/scorecard',
      }),
    ).toBeUndefined();
  });
});

describe('resolveGroupTabAttention', () => {
  it('returns the highest severity among child tabs', () => {
    const attentions = new Map([
      ['/kubernetes', 'info' as const],
      ['/topology', 'warning' as const],
    ]);

    expect(
      resolveGroupTabAttention(attentions, [
        { id: '/kubernetes', href: 'kubernetes' },
        { id: '/topology', href: 'topology' },
      ]),
    ).toBe('warning');
  });
});
