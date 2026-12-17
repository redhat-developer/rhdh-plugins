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
  loginAsGuest,
  switchToLocale,
  waitForHeaderReady,
} from './utils/global-header/globalHeaderHelper';
import {
  GlobalHeaderMessages,
  getTranslations,
} from './utils/global-header/translations';
import { runAccessibilityTests } from './utils/global-header/accessibility';
import { getE2eTranslations, type E2eTranslations } from './utils/translations';

test.describe.configure({ mode: 'serial' });

let page: Page;
let context: BrowserContext;
let translations: GlobalHeaderMessages;
let e2eTranslations: E2eTranslations;

test.beforeAll(async ({ browser }, testInfo) => {
  // Apply the Playwright project locale (en/de/…) — bare newContext() ignores it.
  const locale = String(testInfo.project.use.locale ?? 'en');
  const baseLocale = locale.split('-')[0];
  context = await browser.newContext({ locale });
  page = await context.newPage();
  await page.goto('/');
  await loginAsGuest(page);

  await switchToLocale(page, locale);
  translations = getTranslations(baseLocale);
  e2eTranslations = getE2eTranslations(baseLocale);

  // switchToLocale already navigates to `/`; wait for shell + localized Home nav.
  await expect(page.getByText('My Company Catalog')).toBeVisible();
  await expect(
    page
      .getByTestId('sidebar-menu-scroll')
      .getByRole('link', { name: e2eTranslations.homeTitle }),
  ).toBeVisible();
  await waitForHeaderReady(page, translations);
});

test.afterAll(async () => {
  await context.close();
});

function getHeaderElements() {
  const globalHeader = page.locator('#global-header');
  return {
    globalHeader,
    homeLink: page
      .getByTestId('sidebar-menu-scroll')
      .getByRole('link', { name: e2eTranslations.homeTitle }),
    search: page.getByRole('combobox', {
      name: translations.search.placeholder,
    }),
    selfService: globalHeader.getByRole('link', {
      name: translations.create.title,
    }),
    starredItems: globalHeader.getByRole('button', {
      name: translations.starred.title,
    }),
    appLauncher: globalHeader.getByRole('button', {
      name: translations.applicationLauncher.tooltip,
    }),
    help: globalHeader.getByRole('button', {
      name: translations.help.tooltip,
    }),
    notifications: globalHeader.getByRole('link', {
      name: translations.notifications.title,
    }),
  };
}

test('Verify Global header to be visible', async ({
  browser: _browser,
}, testInfo: TestInfo) => {
  const { globalHeader, ...headerElements } = getHeaderElements();

  await expect(globalHeader).toBeVisible();
  await expect(headerElements.search).toBeVisible();
  await expect(headerElements.selfService).toBeVisible();
  await expect(headerElements.starredItems).toBeVisible();
  await expect(headerElements.appLauncher).toBeVisible();
  await expect(headerElements.help).toBeVisible();
  await expect(headerElements.notifications).toBeVisible();

  await expect(globalHeader).toMatchAriaSnapshot(`
    - combobox "${translations.search.placeholder}"
    - link "${translations.create.title}":
      - /url: /create
    - button "${translations.starred.title}"
    - button "${translations.applicationLauncher.tooltip}"
    - button "${translations.help.tooltip}"
    - link "${translations.notifications.title}":
      - /url: /notifications
    `);
  await runAccessibilityTests(page, testInfo, undefined, '#global-header');
});

test('Verify Hover texts to be visible', async () => {
  const { globalHeader, starredItems, appLauncher, help, notifications } =
    getHeaderElements();

  const hoverTests = [
    { element: starredItems, text: translations.starred.title },
    { element: appLauncher, text: translations.applicationLauncher.tooltip },
    { element: help, text: translations.help.tooltip },
  ];

  for (const { element, text } of hoverTests) {
    await element.hover();
    await expect(page.getByRole('tooltip', { name: text })).toBeVisible();
  }

  await notifications.hover();
  const notificationCount = await page
    .getByText(translations.notifications.title)
    .count();
  // Some translations may appear only once on the page
  expect(notificationCount).toBeGreaterThanOrEqual(1);

  await expect(globalHeader).toMatchAriaSnapshot(`
    - button "${translations.starred.title}":
      - /text: ${translations.starred.title}
    - button "${translations.applicationLauncher.tooltip}":
      - /text: ${translations.applicationLauncher.tooltip}
    - button "${translations.help.tooltip}":
      - /text: ${translations.help.tooltip}
    - link "${translations.notifications.title}":
      - /text: ${translations.notifications.title}
    `);
});

test('Verify Search functionality and results', async () => {
  const { search } = getHeaderElements();
  const searchQuery = 'example-website';
  const expectedUrl = /\/example-website/;
  const resultLocation = `/catalog/default/component/${searchQuery}`;

  // Stub search so this header UI test is not coupled to collator indexing.
  await page.route('**/api/search/query**', async route => {
    const term = new URL(route.request().url()).searchParams.get('term') ?? '';
    if (!term.includes(searchQuery)) {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      json: {
        results: [
          {
            type: 'software-catalog',
            document: {
              title: searchQuery,
              text: searchQuery,
              location: resultLocation,
            },
          },
        ],
      },
    });
  });

  try {
    await search.fill(searchQuery);

    const resultOption = page
      .getByRole('listbox')
      .getByRole('option', { name: searchQuery });

    await expect(resultOption).toBeVisible();
    await resultOption.click();
    await expect(page).toHaveURL(expectedUrl);
    await expect(page.getByText(searchQuery, { exact: true })).toBeVisible();
  } finally {
    await page.unroute('**/api/search/query**');
  }
});

test('Verify Self-service functionality', async () => {
  const { selfService } = getHeaderElements();
  await selfService.click();
  await expect(page).toHaveURL(/\/create/);
});

test('Verify Starred items functionality', async () => {
  const { starredItems, homeLink } = getHeaderElements();

  await starredItems.click();
  await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
    - heading "${translations.starred.noItemsTitle}" [level=6]
    - paragraph: ${translations.starred.noItemsSubtitle}
    `);
  await page.keyboard.press('Escape');

  // Navigate to a known entity page before starring
  await page.goto('/catalog/default/component/example-website');
  await expect(
    page.getByText('example-website', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: /add to favorites|aggiungi ai preferiti/i,
    })
    .click();

  await page.goto('/');
  await expect(homeLink).toBeVisible();
  await starredItems.click();
  await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
    - menu:
      - text: ${translations.starred.title}
      - listitem:
        - menuitem "example-website COMPONENT":
          - paragraph: example-website
          - paragraph: COMPONENT
    `);

  const starredMenuItem = page.getByRole('menuitem', {
    name: 'example-website COMPONENT',
  });
  await starredMenuItem.hover();
  await expect(
    page.getByRole('button', { name: translations.starred.removeTooltip }),
  ).toBeVisible();

  await page.keyboard.press('Escape');
});

test('Verify Application launcher functionality', async () => {
  const { appLauncher } = getHeaderElements();
  await appLauncher.click();
  // "Developer Hub" is a product name and is intentionally not translated.
  await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
    - menu:
      - listitem: ${translations.applicationLauncher.sections.documentation}
      - menuitem "Developer Hub , Opens in a new window":
        - paragraph: Developer Hub
        - text: ", Opens in a new window"
      - separator
      - listitem: ${translations.applicationLauncher.sections.developerTools}
      - menuitem "${translations.applicationLauncher.rhdhLocal} , Opens in a new window":
        - paragraph: ${translations.applicationLauncher.rhdhLocal}
        - text: ", Opens in a new window"
      - separator
      - listitem: ${translations.applicationLauncher.sections.resources}
      - menuitem "${translations.applicationLauncher.internalWiki} , Opens in a new window":
        - paragraph: ${translations.applicationLauncher.internalWiki}
        - text: ", Opens in a new window"
      - menuitem "${translations.applicationLauncher.issueTracker} , Opens in a new window":
        - paragraph: ${translations.applicationLauncher.issueTracker}
        - text: ", Opens in a new window"
    `);
  await page.keyboard.press('Escape');
});

test('Verify Help functionality', async () => {
  await page.goto('/');
  await waitForHeaderReady(page, translations);
  const { help } = getHeaderElements();
  await help.click();
  await expect(
    page.getByRole('menuitem', { name: translations.help.quickStart }),
  ).toBeVisible();
  await expect(
    page.getByRole('menuitem', { name: translations.help.supportTitle }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
});

test('Verify Notifications functionality', async () => {
  const { notifications } = getHeaderElements();

  await notifications.click();

  await expect(page).toHaveURL('/notifications');
  await expect(page.locator('h1')).toContainText(
    new RegExp(`${translations.notifications.title}|Notifications`, 'i'),
  );
});
