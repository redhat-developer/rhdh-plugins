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
import { substituteNotebookTemplate } from '../utils/notebookTranslation';

/**
 * “Create a new notebook” modal (shared shell with Add resources; create mode).
 */
export class NotebookCreateModalPage {
  constructor(
    private readonly page: Page,
    private readonly t: LightspeedMessages,
  ) {}

  dialog(): Locator {
    return this.page.locator(
      '[role="dialog"][aria-labelledby="create-notebook-modal-title"]',
    );
  }

  private dialogActions(): Locator {
    return this.dialog().locator('[class*="MuiDialogActions-root"]');
  }

  private dialogFooterButton(label: string): Locator {
    const escapedLabel = label.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return this.dialogActions().locator(`button:text-is("${escapedLabel}")`);
  }

  nameInput(): Locator {
    return this.dialog().getByRole('textbox', {
      name: new RegExp(this.t['notebook.create.modal.nameLabel'], 'i'),
    });
  }

  createButton(stagedCount = 0): Locator {
    const label =
      stagedCount > 0
        ? substituteNotebookTemplate(
            this.t['notebook.create.modal.createButtonWithCount'],
            { count: stagedCount },
          )
        : this.t['notebook.create.modal.createButton'];
    return this.dialogFooterButton(label);
  }

  cancelButton(): Locator {
    return this.dialogFooterButton(this.t['common.cancel']);
  }

  async expectOpen(): Promise<void> {
    await expect(this.dialog()).toBeVisible({ timeout: 10_000 });
    await expect(
      this.dialog()
        .getByRole('heading', {
          name: this.t['notebook.create.modal.title'],
          exact: true,
        })
        .first(),
    ).toBeVisible();
  }

  async fillName(name: string): Promise<void> {
    await this.nameInput().fill(name);
  }

  async confirmCreate(stagedCount = 0): Promise<void> {
    await this.createButton(stagedCount).click({ force: true });
    await expect(this.dialog()).toBeHidden({ timeout: 10_000 });
  }

  /** Keep default prefilled name and create. */
  async confirmDefaultCreate(): Promise<void> {
    await this.expectOpen();
    await this.confirmCreate(0);
  }

  async dismiss(): Promise<void> {
    await this.cancelButton().click({ force: true });
    await expect(this.dialog()).toBeHidden({ timeout: 10_000 });
  }
}
