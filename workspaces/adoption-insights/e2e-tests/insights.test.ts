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
  openDateRangePicker,
  closeDateRangePicker,
  waitForDataFlush,
  verifyTableEntries,
  verifyPanelContainsTexts,
  switchToLocale,
} from './utils/insightsHelpers';
import { runAccessibilityTests } from './utils/accessibility.js';
import {
  InsightsMessages,
  escapeRegex,
  getTranslations,
  replaceTemplate,
} from './utils/translations.js';
import { skipIfLocales } from './utils/localeSkip';
import {
  visitComponent,
  runTemplate,
  visitDocs,
  performSearch,
} from './utils/events';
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

  await waitForDataFlush();
});

test.afterAll(async () => {
  await context.close();
});

test('Insights is available', async ({
  browser: _browser,
}, testInfo: TestInfo) => {
  await navigateToInsights(page, translations.header.title);

  const heading = page
    .getByRole('heading', { name: translations.header.title })
    .first();

  expect(page.url()).toContain('/adoption-insights');
  await expect(heading).toBeVisible();

  await runAccessibilityTests(page, testInfo);
});

test('Select date range', async () => {
  const dateRanges = [
    translations.header.dateRange.today,
    translations.header.dateRange.lastWeek,
    translations.header.dateRange.lastMonth,
    translations.header.dateRange.lastYear,
  ];
  await page.getByText(translations.header.dateRange.defaultLabel).click();
  for (const range of dateRanges) {
    await expect(page.getByRole('option', { name: range })).toBeVisible();
  }
  await openDateRangePicker(page, translations.header.dateRange.dateRange);

  const datePicker = page.locator('.v5-MuiPaper-root', {
    hasText: translations.header.dateRange.startDate,
  });
  await expect(datePicker).toBeVisible();
  await closeDateRangePicker(
    page,
    translations.header.dateRange.cancel,
    translations.header.dateRange.startDate,
  );
  await expect(datePicker).not.toBeVisible();

  await selectDateRange(page, translations.header.dateRange.today);
});

test('Active users panel shows 1 visitor', async ({}, testInfo) => {
  const panel = getPanel(page, translations.activeUsers.title);
  await expect(panel.locator('.recharts-surface')).toBeVisible();
  const averageTextContent = replaceTemplate(
    translations.activeUsers.averageText,
    {
      count: 1,
      period: translations.activeUsers.hour,
    },
  );
  const averageText = `${translations.activeUsers.averagePrefix} ${averageTextContent}${translations.activeUsers.averageSuffix}`;
  await expect(panel).toMatchAriaSnapshot(`
    - heading "${translations.activeUsers.title}" [level=5]
    - button "${translations.common.exportCSV}"
    - paragraph: "${averageText}"
    - paragraph: ${translations.activeUsers.legend.returningUsers}
    - paragraph: ${translations.activeUsers.legend.newUsers}
    `);
});

test('Total number of users panel shows 1 visitor of 100', async () => {
  const panel = getPanel(page, translations.users.title);
  await expect(panel.locator('.recharts-surface')).toBeVisible();
  const ofTotalText = `1 ${replaceTemplate(translations.users.ofTotal, {
    total: 100,
  })}`;
  await expect(panel).toMatchAriaSnapshot(`
    - heading "${translations.users.title}" [level=5]
    - img:
      - text: ${ofTotalText}
    - list:
      - listitem: ${translations.users.loggedInUsers}
      - listitem: ${translations.users.licensedNotLoggedIn}
    - heading "1%" [level=1]
    - paragraph: ${translations.users.haveLoggedIn}
    `);
});

test('Top plugins shows data', async () => {
  await navigateToInsights(page, translations.header.title);
  const pluginRegex = new RegExp(
    `${translations.plugins.allTitle}|${replaceTemplate(
      translations.plugins.topNTitle,
      { count: '\\d' },
    )}`,
  );

  const panel = page.locator('.v5-MuiPaper-root', {
    hasText: pluginRegex,
  });

  await expect(panel).toContainText(translations.table.headers.name);
  await expect(panel).toContainText(translations.table.headers.trend);
  await expect(panel).toContainText(translations.table.headers.views);

  await expect(panel.locator('table tbody tr').first()).toBeVisible();
  await expect(panel.locator('table tbody td').first()).not.toBeEmpty();
});

test('Rest of the panels have no data', async ({}, testInfo) => {
  // All locale projects share one backend database. Only the first project
  // (en) runs before any events have been recorded.
  skipIfLocales(
    testInfo,
    ['de', 'es', 'fr', 'it', 'ja'],
    'Shared backend already contains events recorded by the en project',
  );
  const titles = [
    translations.templates.title,
    translations.catalogEntities.title,
    translations.techDocs.title,
    translations.searches.title,
  ];
  for (const title of titles) {
    const panel = getPanel(page, title);
    await expect(panel).toContainText(translations.common.noResults, {
      timeout: 15000,
    });
  }
});

test.describe(() => {
  test.beforeAll(async () => {
    let token = '';
    page.on('request', request => {
      if (!token && request.headers().authorization) {
        token = request.headers().authorization;
      }
    });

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

    await navigateToInsights(page);
    await page.getByText(translations.header.dateRange.defaultLabel).click();
    await selectDateRange(page, translations.header.dateRange.today);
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
    // All locale projects share one backend database, so the search count
    // grows with every locale project that already ran. Accept any count.
    const withAnyCount = (template: string) =>
      new RegExp(template.split('{{count}}').map(escapeRegex).join('\\d+'));

    const panel = getPanel(
      page,
      withAnyCount(translations.searches.totalCount),
    );
    await panel.scrollIntoViewIfNeeded();
    await expect(panel.locator('.recharts-surface')).toBeVisible();
    const averageTextContent = replaceTemplate(
      translations.searches.averageText,
      {
        period: translations.searches.hour,
      },
    );
    const averageText = `${translations.searches.averagePrefix} ${averageTextContent}${translations.searches.averageSuffix}`;
    await expect(panel).toContainText(withAnyCount(averageText));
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
});
