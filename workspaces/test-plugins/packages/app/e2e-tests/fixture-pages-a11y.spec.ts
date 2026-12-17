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
import { test, TestInfo } from '@playwright/test';
import { TestUtils } from './utils/test-utils';
import { runAccessibilityTests } from './utils/acessibility';

/**
 * Accessibility coverage for the BCC / BUI / MUI fixture pages under Light
 * and Dark themes. Lives in test-plugins (not app-defaults) so the fixture
 * packages stay self-contained. Hard axe asserts catch contrast regressions
 * on the fixture matrix that used to live in the theme workspace.
 */
test.describe('Fixture pages accessibility', () => {
  let testUtils: TestUtils;

  test.beforeEach(async ({ page }) => {
    test.info().annotations.push({
      type: 'component',
      description: 'test-plugins-fixtures',
    });
    testUtils = new TestUtils(page);
    await testUtils.loginAsGuest();
  });

  test('Verify accessibility of the test pages', async ({
    page,
  }, testInfo: TestInfo) => {
    test.setTimeout(120_000);

    const tabs = {
      'BCC Tests': ['Card example'],
      'BUI Tests': ['Table Example', 'Card Example'],
      'MUI v4 Tests': ['Papers', 'Tabs', 'Grids', 'Inline styles'],
      'MUI v5 Tests': ['Papers', 'Tabs', 'Grids', 'Inline styles'],
    };

    // Prefer the sidebar: breadcrumb links also live under <nav> and share titles.
    const sidebar = page.getByTestId('sidebar-root');

    // Theme toggle is rendered in the BCC fixture page header.
    await sidebar.getByRole('link', { name: 'BCC Tests' }).click();

    const themeNames = ['Dark', 'Light'];
    for (const themeName of themeNames) {
      await page.getByRole('button', { name: themeName, exact: true }).click();
      for (const [tab, subTabs] of Object.entries(tabs)) {
        await sidebar.getByRole('link', { name: tab }).click();
        await runAccessibilityTests(
          page,
          testInfo,
          `${themeName}-${tab}-accessibility`,
        );
        for (const subTab of subTabs) {
          await page.getByText(subTab, { exact: true }).click();
          await runAccessibilityTests(
            page,
            testInfo,
            `${themeName}-${tab}-${subTab}-accessibility`,
          );
        }
      }
    }
  });
});
