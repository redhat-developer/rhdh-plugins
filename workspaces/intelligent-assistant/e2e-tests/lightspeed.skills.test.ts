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

import { expect, test, type Page, type Response } from '@playwright/test';

import { SkillsPage } from './pages/SkillsPage';
import { waitForChatMessageLoadingHidden } from './pages/LightspeedPage';
import { runAccessibilityTests } from './utils/accessibility';
import {
  bootstrapLightspeedE2ePage,
  type LightspeedE2eBootstrap,
} from './utils/lightspeedE2eSetup';
import type { SkillCatalogEntry } from './utils/devMode';
import type { LightspeedMessages } from './utils/translations';

const catalog: SkillCatalogEntry[] = [
  { name: 'web_search', description: 'Search the web for information' },
  { name: 'code_interpreter', description: 'Execute and interpret code' },
];

const skillsRequest =
  (status = 200) =>
  (response: Response) =>
    response.url().includes('/api/intelligent-assistant/v1/skills') &&
    response.status() === status;

test.describe('Intelligent assistant skills slash command', () => {
  test.describe('live composer wiring', () => {
    let sharedPage: Page;
    let translations: LightspeedMessages;
    let skills: SkillsPage;

    test.beforeAll(async ({ browser }) => {
      const boot = await bootstrapLightspeedE2ePage(browser, {
        skills: catalog,
      });
      sharedPage = boot.page;
      translations = boot.translations;
      skills = new SkillsPage(sharedPage, translations);
    });

    test.afterAll(async () => {
      await sharedPage?.context().close();
    });

    test('inserts a skill from the mocked catalog without sending', async ({}, testInfo) => {
      const loaded = sharedPage.waitForResponse(skillsRequest());
      await skills.typeSlash();
      await loaded;

      await expect(skills.skillName('web_search')).toBeVisible();
      await runAccessibilityTests(sharedPage, testInfo);
      await skills.skillName('web_search').click();

      await skills.expectDraft('/web_search ');
      await expect(skills.skillsMenu()).toBeHidden();
      await expect(
        sharedPage.locator('.pf-chatbot__message--user'),
      ).toHaveCount(0);
    });

    test('inserts the keyboard-highlighted skill on Enter', async () => {
      await skills.typeSlash();
      const input = skills.messageInput();
      await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
      await input.press('ArrowDown');
      await input.press('Enter');

      await skills.expectDraft('/code_interpreter ');
      await expect(
        sharedPage.locator('.pf-chatbot__message--user'),
      ).toHaveCount(0);
    });
  });

  test('can still send a chat message when the skills catalog fails', async ({
    browser,
  }) => {
    let boot: LightspeedE2eBootstrap | undefined;
    try {
      boot = await bootstrapLightspeedE2ePage(browser, {
        skills: { status: 500 },
      });
      const skills = new SkillsPage(boot.page, boot.translations);
      const failed = boot.page.waitForResponse(skillsRequest(500));
      await skills.typeSlash();
      await failed;

      await expect(skills.messageInput()).toBeEnabled();
      await skills.messageInput().pressSequentially('hello');
      await skills.messageInput().press('Enter');

      await expect(
        boot.page.locator('.pf-chatbot__message--user'),
      ).toContainText('/hello');
      await waitForChatMessageLoadingHidden(boot.page);
    } finally {
      await boot?.page.context().close();
    }
  });
});
