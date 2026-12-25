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

// These tests run in the `<locale>` projects, after the `record-events`
// setup project recorded the events once in the shared backend.

import {
  test,
  expect,
  Page,
  type BrowserContext,
  type TestInfo,
} from '@playwright/test';
import {
  navigateToInsights,
  getPanel,
  selectDateRange,
  verifyTableEntries,
  verifyPanelContainsTexts,
  switchToLocale,
} from './utils/insightsHelpers';
import { runAccessibilityTests } from './utils/accessibility.js';
import {
  InsightsMessages,
  getTranslations,
  replaceTemplate,
} from './utils/translations.js';
import { installMockAdoptionInsightsPermission } from './utils/permissionUtils';

test.describe.configure({ mode: 'serial' });

let page: Page;
let context: BrowserContext;
let translations: InsightsMessages;

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  page = await context.newPage();
  const currentLocale = await page.evaluate(
    () => globalThis.navigator.language,
  );
  await installMockAdoptionInsightsPermission(page, 'ALLOW');
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter' }).click();

  await switchToLocale(page, currentLocale);
  translations = getTranslations(currentLocale);

  await navigateToInsights(page);
  await page.getByText(translations.header.dateRange.defaultLabel).click();
  await selectDateRange(page, translations.header.dateRange.today);
});

test.afterAll(async () => {
  await context.close();
});

test('Visited component shows up in top catalog entities', async ({}, testInfo) => {
  const panel = getPanel(page, translations.catalogEntities.allTitle);
  await expect(panel).toContainText(translations.filter.selectKind);
  await panel.getByLabel(translations.filter.selectKind).click();
  await expect(page.getByRole('listbox')).toMatchAriaSnapshot(`
    - listbox "${translations.filter.selectKind}":
      - option "${translations.filter.all}"
      - option "Component"
    `);

  await verifyPanelContainsTexts(panel, [
    translations.table.headers.name,
    translations.table.headers.kind,
    translations.table.headers.lastUsed,
    translations.table.headers.views,
  ]);

  await verifyTableEntries(panel, 1, 'example-website');
  await page.keyboard.press('Escape');
  const componentRow = page.getByText('example-website');
  await componentRow.scrollIntoViewIfNeeded();
  await componentRow.hover();
  const componentTooltip = page
    .getByRole('tooltip', { name: /component:default/ })
    .first();
  await expect(componentTooltip).toBeVisible();
  const text = (await componentTooltip.textContent()) ?? '';
  expect(
    text
      .split('|')
      .map(s => s.trim())
      .filter(Boolean),
  ).toHaveLength(2);
  await page.keyboard.press('Escape');
});

test('New data shows in searches', async ({}, testInfo) => {
  const panel = getPanel(
    page,
    replaceTemplate(translations.searches.totalCount, { count: '1' }),
  );
  await panel.scrollIntoViewIfNeeded();
  await expect(panel.locator('.recharts-surface')).toBeVisible();
  const averageTextContent = replaceTemplate(
    translations.searches.averageText,
    {
      count: '1',
      period: translations.searches.hour,
    },
  );
  const averageText = `${translations.searches.averagePrefix} ${averageTextContent}${translations.searches.averageSuffix}`;
  await expect(panel).toContainText(averageText);
});

test('Visited TechDoc shows up in top TechDocs', async () => {
  const panel = getPanel(page, translations.techDocs.allTitle);

  await verifyPanelContainsTexts(panel, [
    translations.table.headers.name,
    translations.table.headers.entity,
    translations.table.headers.lastUsed,
    translations.table.headers.views,
  ]);

  await verifyTableEntries(panel, 1, 'docs');
});

test('New data shows in top templates', async ({
  browser: _browser,
}, testInfo: TestInfo) => {
  const panel = getPanel(page, translations.templates.allTitle);
  await verifyPanelContainsTexts(panel, [
    translations.table.headers.name,
    translations.table.headers.executions,
    translations.table.headers.totalEstimatedTimeSaved,
  ]);

  await panel.scrollIntoViewIfNeeded();
  await verifyTableEntries(panel, 1, 'Example Node.js Template');
  await page.keyboard.press('Escape');
  const templateRow = page.getByText('Example Node.js Template');
  await templateRow.scrollIntoViewIfNeeded();
  await templateRow.hover();
  const templateTooltip = page
    .getByRole('tooltip', { name: /template:default/ })
    .first();
  await expect(templateTooltip).toBeVisible();
  const text = (await templateTooltip.textContent()) ?? '';
  expect(
    text
      .split('|')
      .map(s => s.trim())
      .filter(Boolean),
  ).toHaveLength(3);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.v5-MuiTooltip-tooltip', {
    state: 'detached',
    timeout: 5000,
  });
  await runAccessibilityTests(page, testInfo);
});
