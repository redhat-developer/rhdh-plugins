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

import { humanizeSourceError, sourceLabel } from './sourceError';

describe('humanizeSourceError', () => {
  it('replaces the legacy fetch failure message', () => {
    expect(humanizeSourceError('TPA request failed: fetch failed')).toBe(
      'The connection could not be established. Check the base URL and that the service is running.',
    );
  });

  it('maps connection and auth failures', () => {
    expect(humanizeSourceError('connect ECONNREFUSED 127.0.0.1:8080')).toBe(
      'The connection was refused. Check that the service is running and reachable from the backend.',
    );
    expect(
      humanizeSourceError('The configured credentials were rejected (401).'),
    ).toBe('The configured credentials were rejected (401).');
    expect(humanizeSourceError('The SBOM API was not found (404).')).toBe(
      'The SBOM API was not found (404). Check that the base URL does not include /api/v3.',
    );
  });

  it('passes unknown messages through without the legacy prefix', () => {
    expect(humanizeSourceError('TPA request failed: something odd')).toBe(
      'something odd',
    );
    expect(humanizeSourceError(undefined)).toBe(
      'The source could not be queried.',
    );
  });
});

describe('sourceLabel', () => {
  it('uses a friendly name for TPA', () => {
    expect(sourceLabel({ id: 'tpa', type: 'tpa', status: 'available' })).toBe(
      'Trustify/TPA',
    );
    expect(
      sourceLabel({ id: 'other', type: 'other', status: 'available' }),
    ).toBe('other');
  });
});
