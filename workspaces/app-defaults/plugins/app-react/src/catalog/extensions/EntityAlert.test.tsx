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

import { renderInTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';

import { EntityAlert } from './EntityAlert';

describe('EntityAlert', () => {
  it('renders plugin-prefixed title, description, and critical severity', async () => {
    await renderInTestApp(
      <EntityAlert
        plugin="Scorecard"
        type="critical"
        title="2 metrics failing"
        description="Coverage below threshold"
      />,
    );

    expect(
      screen.getByText('Scorecard: 2 metrics failing'),
    ).toBeInTheDocument();
    expect(screen.getByText('Coverage below threshold')).toBeInTheDocument();
  });
});
