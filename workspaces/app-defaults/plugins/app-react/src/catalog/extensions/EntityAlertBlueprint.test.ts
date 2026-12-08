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

import type { ReactElement } from 'react';
import type { Entity } from '@backstage/catalog-model';
import { createExtensionTester } from '@backstage/frontend-test-utils';

import { EntityAlertBlueprint } from './EntityAlertBlueprint';

const emptyAlert = async () => null as unknown as ReactElement;

describe('EntityAlertBlueprint', () => {
  it('attaches to the RHDH overview layout alerts input', () => {
    const extension = EntityAlertBlueprint.make({
      name: 'missing-annotations',
      params: {
        loader: emptyAlert,
      },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('entity-alert');
    expect(spec.name).toBe('missing-annotations');
    expect(spec.attachTo).toEqual({
      id: 'entity-content-layout:catalog/rhdh',
      input: 'alerts',
    });
  });

  it('yields a string filter expression from params', () => {
    expect(
      createExtensionTester(
        EntityAlertBlueprint.make({
          name: 'test',
          params: {
            filter: 'kind:component',
            loader: emptyAlert,
          },
        }),
      ).get(EntityAlertBlueprint.dataRefs.filterExpression),
    ).toBe('kind:component');
  });

  it('yields a filter function from params', () => {
    const mockFilter = (_entity: Entity) => true;

    expect(
      createExtensionTester(
        EntityAlertBlueprint.make({
          name: 'test',
          params: {
            filter: mockFilter,
            loader: emptyAlert,
          },
        }),
      ).get(EntityAlertBlueprint.dataRefs.filterFunction),
    ).toBe(mockFilter);
  });

  it('lets app-config override the filter expression', () => {
    expect(
      createExtensionTester(
        EntityAlertBlueprint.make({
          name: 'test',
          params: {
            loader: emptyAlert,
          },
        }),
        { config: { filter: 'kind:api' } },
      ).get(EntityAlertBlueprint.dataRefs.filterExpression),
    ).toBe('kind:api');
  });

  it('lets app-config filter take priority over params.filter string', () => {
    expect(
      createExtensionTester(
        EntityAlertBlueprint.make({
          name: 'test',
          params: {
            filter: 'kind:component',
            loader: emptyAlert,
          },
        }),
        { config: { filter: 'kind:api' } },
      ).get(EntityAlertBlueprint.dataRefs.filterExpression),
    ).toBe('kind:api');
  });
});
