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

/**
 * Page object for the delete-notebook confirmation modal on the grid.
 *
 * Prefer DOM locators over getByRole: compact/scoped MUI dialogs
 * (`disablePortal`) nest under the chatbot dialog and often lack a usable
 * accessible name for Playwright’s a11y tree.
 */
export class NotebookDeleteDialogPage {
  constructor(
    private readonly page: Page,
    private readonly t: LightspeedMessages,
    private readonly notebookDisplayName: string,
  ) {}

  dialog(): Locator {
    return this.page
      .locator('[role="dialog"][aria-labelledby="delete-notebook-modal"]')
      .filter({ hasText: this.notebookDisplayName });
  }

  private dialogActions(): Locator {
    return this.dialog().locator('[class*="MuiDialogActions-root"]');
  }

  deleteNotebookConfirmButton(): Locator {
    const label = this.t['notebooks.delete.action'];
    const escapedLabel = label.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return this.dialogActions().locator(`button:text-is("${escapedLabel}")`);
  }

  async expectDialogVisible(): Promise<void> {
    await expect(this.dialog()).toBeVisible({ timeout: 10_000 });
  }

  async expectPermanentDeletionWarningText(): Promise<void> {
    await expect(this.dialog()).toContainText(
      this.t['notebooks.delete.message'],
    );
  }

  async confirmDeletion(): Promise<void> {
    const deleteBtn = this.deleteNotebookConfirmButton();
    await expect(deleteBtn).toBeVisible({ timeout: 30_000 });
    await deleteBtn.click({ force: true });
  }
}
