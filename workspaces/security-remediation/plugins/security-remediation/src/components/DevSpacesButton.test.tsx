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

import { DevSpacesButton } from './DevSpacesButton';

describe('DevSpacesButton', () => {
  it('opens the workspace in a new tab', () => {
    render(<DevSpacesButton href="https://devspaces.example/#repo" />);

    const link = screen.getByRole('link', { name: 'Fix in Dev Spaces' });
    expect(link).toHaveAttribute('href', 'https://devspaces.example/#repo');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders nothing without a URL', () => {
    const { container } = render(<DevSpacesButton />);

    expect(container).toBeEmptyDOMElement();
  });
});
