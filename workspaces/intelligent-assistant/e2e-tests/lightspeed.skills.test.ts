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

import { test, type Page } from '@playwright/test';
import { E2E_SKILLS } from './fixtures/responses';
import { SkillsPage } from './pages/SkillsPage';
import { runAccessibilityTests } from './utils/accessibility';
import { mockSkills } from './utils/devMode';
import { bootstrapLightspeedE2ePage } from './utils/lightspeedE2eSetup';
import type { LightspeedMessages } from './utils/translations';

test.describe('Intelligent assistant skills slash command', () => {
  let sharedPage: Page;
  let translations: LightspeedMessages;
  let skills: SkillsPage;

  test.beforeAll(async ({ browser }) => {
    const boot = await bootstrapLightspeedE2ePage(browser);
    sharedPage = boot.page;
    translations = boot.translations;
    skills = new SkillsPage(sharedPage, translations);
    await mockSkills(sharedPage, E2E_SKILLS);
  });

  test('inserts a skill from the mocked catalog without sending', async ({}, testInfo) => {
    await skills.openCatalog();
    await skills.expectMenuTitle();
    await runAccessibilityTests(sharedPage, testInfo);
    await skills.selectSkill('web_search');
    await skills.expectInserted('/web_search ');
  });

  test('inserts the keyboard-highlighted skill on Enter', async () => {
    await skills.typeSlash();
    await skills.selectSkillWithKeyboard();
    await skills.expectInserted('/code_interpreter ');
  });

  test('shows an empty skills list and can still send a message', async () => {
    await skills.openEmptyCatalog();
    await skills.expectMenuTitle();
    await skills.expectEmptyCatalog();
    await skills.sendText('hello');
    await skills.expectUserMessage('/hello');
  });

  test('can still send a chat message when the skills catalog fails', async () => {
    await skills.openFailedCatalog();
    await skills.expectCatalogError();
    await skills.sendText('hello');
    await skills.expectUserMessage('/hello');
  });
});
