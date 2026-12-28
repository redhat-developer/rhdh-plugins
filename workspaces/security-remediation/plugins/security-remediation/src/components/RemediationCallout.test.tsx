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

import { render, screen } from '@testing-library/react';

import { RemediationCallout } from './RemediationCallout';

describe('RemediationCallout', () => {
  it('shows the action count and Dev Spaces entry point', () => {
    render(
      <RemediationCallout
        actionable={2}
        devspacesUrl="https://devspaces.example/#repo"
      />,
    );

    expect(
      screen.getByText('Lightwell remediation available'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/2 packages have Lightwell-remediated builds/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Fix in Dev Spaces' }),
    ).toHaveAttribute('href', 'https://devspaces.example/#repo');
  });

  it('uses singular copy for one package', () => {
    render(
      <RemediationCallout
        actionable={1}
        devspacesUrl="https://devspaces.example/#repo"
      />,
    );

    expect(
      screen.getByText(/1 package has a Lightwell-remediated build/),
    ).toBeInTheDocument();
  });

  it('renders nothing without an actionable remediation', () => {
    const { container } = render(
      <RemediationCallout
        actionable={0}
        devspacesUrl="https://devspaces.example/#repo"
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without a Dev Spaces URL', () => {
    const { container } = render(<RemediationCallout actionable={2} />);

    expect(container).toBeEmptyDOMElement();
  });
});
