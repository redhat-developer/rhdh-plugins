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

import { expect, type Locator, type Page } from '@playwright/test';

import type { SkillCatalogMock } from '../fixtures/responses';
import { mockSkills } from '../utils/devMode';
import { waitForChatbotVisible } from '../utils/testHelper';
import type { LightspeedMessages } from '../utils/translations';
import {
  expectChatInputValue,
  waitForChatMessageLoadingHidden,
} from './LightspeedPage';

/**
 * Slash-command skills menu in the live chat composer.
 * The menu is portaled outside the chatbot region, so locators are page-scoped.
 */
export class SkillsPage {
  constructor(
    private readonly page: Page,
    private readonly t: LightspeedMessages,
  ) {}

  messageInput(): Locator {
    return this.page.getByRole('textbox', {
      name: this.t['chatbox.message.placeholder'],
    });
  }

  /** List labeled with `skills.title`. PatternFly hides it from the role tree. */
  skillsMenu(): Locator {
    return this.page.getByLabel(this.t['skills.title']);
  }

  skillName(name: string): Locator {
    return this.skillsMenu().getByText(`/${name}`, { exact: true });
  }

  private userMessages(): Locator {
    return this.page.locator('.pf-chatbot__message--user');
  }

  private waitForSkills(status = 200) {
    return this.page.waitForResponse(
      response =>
        response.url().includes('/api/intelligent-assistant/v1/skills') &&
        response.status() === status,
    );
  }

  async typeSlash(): Promise<void> {
    const input = this.messageInput();
    await input.click();
    await input.fill('');
    await input.pressSequentially('/');
    await expect(this.skillsMenu()).toBeVisible();
  }

  /** First slash after a fresh catalog mock. Later slashes reuse the query cache. */
  async openCatalog(): Promise<void> {
    const loaded = this.waitForSkills();
    await this.typeSlash();
    await loaded;
  }

  /**
   * Re-register the catalog and reload.
   * React Query keeps a successful catalog for 5 minutes.
   */
  private async reopenCatalog(
    catalog: SkillCatalogMock[] | { status: number },
    status = 200,
  ): Promise<void> {
    await mockSkills(this.page, catalog);
    await this.page.reload();
    await waitForChatbotVisible(this.page);
    const response = this.waitForSkills(status);
    await this.typeSlash();
    await response;
  }

  async openEmptyCatalog(): Promise<void> {
    await this.reopenCatalog([]);
  }

  async openFailedCatalog(): Promise<void> {
    await this.reopenCatalog({ status: 500 }, 500);
  }

  async expectMenuTitle(): Promise<void> {
    await expect(
      this.page.getByText(this.t['skills.title'], { exact: true }),
    ).toBeVisible();
  }

  async expectCatalogError(): Promise<void> {
    await expect(
      this.skillsMenu().getByText(this.t['skills.error']),
    ).toBeVisible();
  }

  async expectEmptyCatalog(): Promise<void> {
    await expect(
      this.skillsMenu().getByText(this.t['skills.empty']),
    ).toBeVisible();
    await expect(this.skillName('web_search')).toHaveCount(0);
    await expect(this.skillName('code_interpreter')).toHaveCount(0);
  }

  async selectSkill(name: string): Promise<void> {
    await this.skillName(name).click();
  }

  async selectSkillWithKeyboard(): Promise<void> {
    const input = this.messageInput();
    await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
    await input.press('ArrowDown');
    await input.press('Enter');
  }

  async sendText(text: string): Promise<void> {
    const input = this.messageInput();
    await input.pressSequentially(text);
    await input.press('Enter');
  }

  async expectInserted(value: string): Promise<void> {
    await expectChatInputValue(this.page, this.t, value);
    await expect(this.skillsMenu()).toBeHidden();
    await expect(this.userMessages()).toHaveCount(0);
  }

  async expectUserMessage(text: string): Promise<void> {
    await expect(this.userMessages()).toContainText(text);
    await waitForChatMessageLoadingHidden(this.page);
  }
}
