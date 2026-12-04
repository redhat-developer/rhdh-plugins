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

import { render } from '@testing-library/react';

import { coreExtensionData } from '@backstage/frontend-plugin-api';
import {
  createExtensionTester,
  mockApis,
  TestApiProvider,
} from '@backstage/frontend-test-utils';
import { configApiRef } from '@backstage/core-plugin-api';

import { SIDEBAR_PIN_STATE_STORAGE_KEY } from './applyDefaultSidebarPinState';
import { sidebarDefaultPinElement } from './sidebarDefaultPinElement';

describe('sidebarDefaultPinElement', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('is an app-root-element extension named sidebar-default-pin', () => {
    const data = JSON.parse(JSON.stringify(sidebarDefaultPinElement));
    expect(data.kind).toBe('app-root-element');
    expect(data.name).toBe('sidebar-default-pin');
    expect(data.attachTo).toEqual({ id: 'app/root', input: 'elements' });
  });

  it('seeds localStorage with false before returning', () => {
    const tester = createExtensionTester(sidebarDefaultPinElement, {
      apis: [
        mockApis.config({
          data: { app: { sidebar: { defaultPinned: false } } },
        }),
      ],
    });
    const element = tester.get(coreExtensionData.reactElement);

    render(
      <TestApiProvider
        apis={[
          [
            configApiRef,
            mockApis.config({
              data: { app: { sidebar: { defaultPinned: false } } },
            }),
          ],
        ]}
      >
        {element}
      </TestApiProvider>,
    );

    expect(window.localStorage.getItem(SIDEBAR_PIN_STATE_STORAGE_KEY)).toBe(
      'false',
    );
  });
});
