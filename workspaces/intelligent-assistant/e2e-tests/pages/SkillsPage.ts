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

import type { LightspeedMessages } from '../utils/translations';
import { expectChatInputValue } from './LightspeedPage';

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

  async typeSlash(): Promise<void> {
    const input = this.messageInput();
    await input.click();
    await input.fill('');
    await input.pressSequentially('/');
    await expect(this.skillsMenu()).toBeVisible();
  }

  async expectDraft(value: string): Promise<void> {
    await expectChatInputValue(this.page, this.t, value);
  }
}
