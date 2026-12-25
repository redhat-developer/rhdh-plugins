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

import { test as setup } from '@playwright/test';
import { waitForDataFlush } from './utils/insightsHelpers';
import {
  visitComponent,
  runTemplate,
  visitDocs,
  performSearch,
} from './utils/events';

// All locale projects share one backend. Record the events once, after the
// `<locale>-empty` projects checked the empty panels and before the
// `<locale>` projects check the recorded data (see playwright.config.ts).
setup('record adoption insights events', async ({ page }) => {
  let token = '';
  page.on('request', request => {
    if (!token && request.headers().authorization) {
      token = request.headers().authorization;
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Enter' }).click();
  await page.goto('/');
  while (token === '') {
    await page.waitForEvent('request');
  }
  // visit a catalog entity
  await visitComponent(page, token, 'example-website');
  await runTemplate(page, token);
  await visitDocs(page, token);
  await performSearch(page, token, 'searching for something');
  await waitForDataFlush();
});
