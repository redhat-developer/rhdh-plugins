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

import { useApi } from '@backstage/core-plugin-api';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { SecurityRemediationSummary } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { useSecurityRemediationSummary } from './useSecurityRemediationSummary';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

const summary = {
  entityRef: 'component:default/app',
  sbom: { id: 's1', packageCount: 2 },
  signals: {},
  findings: [],
  packages: [],
  remediation: { enabled: false },
} as unknown as SecurityRemediationSummary;

describe('useSecurityRemediationSummary', () => {
  it('does nothing without an SBOM', () => {
    const getSummary = jest.fn();
    (useApi as jest.Mock).mockReturnValue({ getSummary });

    const { result } = renderHook(() =>
      useSecurityRemediationSummary('component:default/app'),
    );

    expect(result.current.loading).toBe(false);
    expect(result.current.summary).toBeUndefined();
    expect(getSummary).not.toHaveBeenCalled();
  });

  it('loads a summary and reloads on demand', async () => {
    const getSummary = jest.fn(async () => summary);
    (useApi as jest.Mock).mockReturnValue({ getSummary });

    const { result } = renderHook(() =>
      useSecurityRemediationSummary('component:default/app', 's1'),
    );

    await waitFor(() => expect(result.current.summary).toBe(summary));
    expect(result.current.loading).toBe(false);

    act(() => result.current.reload());
    await waitFor(() => expect(getSummary).toHaveBeenCalledTimes(2));
  });

  it('surfaces a load error', async () => {
    const getSummary = jest.fn(async () => {
      throw new Error('TPA unavailable');
    });
    (useApi as jest.Mock).mockReturnValue({ getSummary });

    const { result } = renderHook(() =>
      useSecurityRemediationSummary('component:default/app', 's1'),
    );

    await waitFor(() =>
      expect(result.current.error?.message).toBe('TPA unavailable'),
    );
    expect(result.current.loading).toBe(false);
  });
});
