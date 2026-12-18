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
import { render, screen } from '@testing-library/react';

import { SecurityRemediationEntityContent } from './SecurityRemediationEntityContent';

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

jest.mock('@backstage/plugin-catalog-react', () => ({
  ...jest.requireActual('@backstage/plugin-catalog-react'),
  useEntity: () => ({
    entity: {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'hello-world-app' },
      spec: { type: 'service', lifecycle: 'production', owner: 'guests' },
    },
  }),
}));

function binding(overrides: Record<string, unknown> = {}) {
  return {
    name: 'hello-world-app',
    state: 'not-connected' as const,
    points: 0,
    ...overrides,
  };
}

describe('SecurityRemediationEntityContent', () => {
  it('explains an incomplete SBOM inventory instead of a bare no-match', async () => {
    const getBinding = jest.fn(async () =>
      binding({ inventoryTruncated: true }),
    );
    (useApi as jest.Mock).mockReturnValue({ getBinding });

    render(<SecurityRemediationEntityContent />);

    expect(
      await screen.findByText(/larger than the loaded window/),
    ).toBeInTheDocument();
  });

  it('offers the normal empty state when the inventory is complete', async () => {
    const getBinding = jest.fn(async () => binding());
    (useApi as jest.Mock).mockReturnValue({ getBinding });

    render(<SecurityRemediationEntityContent />);

    expect(await screen.findByText('No SBOM linked yet')).toBeInTheDocument();
    expect(
      screen.queryByText(/larger than the loaded window/),
    ).not.toBeInTheDocument();
  });
});
