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

import { AnalyticsEvent } from '@backstage/core-plugin-api';
import {
  isScaffolderTaskCreatedEvent,
  scaffolderTaskCreatedFilter,
  timeSavedMinutesSql,
} from './scaffolderTaskCreated';

const event = (overrides: Partial<AnalyticsEvent> = {}): AnalyticsEvent => ({
  action: 'create',
  subject: 'Task has been created',
  context: { pluginId: 'scaffolder', routeRef: '', extension: '' },
  ...overrides,
});

describe('isScaffolderTaskCreatedEvent', () => {
  it('matches a Scaffolder task creation', () => {
    expect(isScaffolderTaskCreatedEvent(event())).toBe(true);
  });

  it.each([
    ['another action', event({ action: 'click' })],
    ['another subject', event({ subject: 'Create' })],
    [
      'another plugin',
      event({
        context: { pluginId: 'catalog', routeRef: '', extension: '' },
      }),
    ],
  ])('does not match %s', (_, other) => {
    expect(isScaffolderTaskCreatedEvent(other)).toBe(false);
  });
});

describe('scaffolderTaskCreatedFilter', () => {
  it('filters on the plain columns', () => {
    expect(scaffolderTaskCreatedFilter()).toEqual({
      action: 'create',
      subject: 'Task has been created',
      plugin_id: 'scaffolder',
    });
  });

  it('qualifies the columns with a table name', () => {
    expect(scaffolderTaskCreatedFilter('events')).toEqual({
      'events.action': 'create',
      'events.subject': 'Task has been created',
      'events.plugin_id': 'scaffolder',
    });
  });
});

describe('timeSavedMinutesSql', () => {
  it('sums the value column, counting missing estimates as zero', () => {
    expect(timeSavedMinutesSql()).toBe(
      'COALESCE(SUM(CAST(value AS DOUBLE PRECISION)), 0)',
    );
    expect(timeSavedMinutesSql('events.value')).toBe(
      'COALESCE(SUM(CAST(events.value AS DOUBLE PRECISION)), 0)',
    );
  });
});
