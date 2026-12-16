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
import {
  notebookDialogByLabelledBy,
  notebookDialogFooterButton,
  notebookDialogTitleHeading,
} from './notebookScopedDialog';

/**
 * “Create a new notebook” modal (shared shell with Add resources; create mode).
 */
export class NotebookCreateModalPage {
  constructor(
    private readonly page: Page,
    private readonly t: LightspeedMessages,
  ) {}

  dialog(): Locator {
    return notebookDialogByLabelledBy(
      this.page,
      'create-notebook-modal-title',
      this.t['notebook.create.modal.title'],
    );
  }

  /** Inner title heading only (DialogTitle owns the aria-labelledby id). */
  title(): Locator {
    return notebookDialogTitleHeading(
      this.dialog(),
      this.t['notebook.create.modal.title'],
    );
  }

  nameInput(): Locator {
    return this.dialog().locator('#create-notebook-name-input');
  }

  createButton(stagedCount = 0): Locator {
    const label =
      stagedCount > 0
        ? substituteNotebookTemplate(
            this.t['notebook.create.modal.createButtonWithCount'],
            { count: stagedCount },
          )
        : this.t['notebook.create.modal.createButton'];
    return notebookDialogFooterButton(this.dialog(), label);
  }

  cancelButton(): Locator {
    return notebookDialogFooterButton(this.dialog(), this.t['common.cancel']);
  }

  async expectOpen(): Promise<void> {
    await expect(this.dialog()).toBeVisible({ timeout: 10_000 });
    await expect(this.title()).toBeVisible();
    await expect(this.title()).toHaveText(
      this.t['notebook.create.modal.title'],
    );
    await expect(this.nameInput()).toBeVisible();
    await expect(this.createButton(0)).toBeVisible();
  }

  async fillName(name: string): Promise<void> {
    await this.nameInput().fill(name);
  }

  async confirmCreate(stagedCount = 0): Promise<void> {
    const create = this.createButton(stagedCount);
    await expect(create).toBeEnabled({ timeout: 5_000 });
    await create.click({ force: true });
    await expect(this.dialog()).toBeHidden({ timeout: 15_000 });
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

  titleCloseButton(): Locator {
    return this.dialog().locator(
      `button[aria-label="${this.t['common.close']}"]`,
    );
  }

  async clickTitleClose(): Promise<void> {
    await this.titleCloseButton().click({ force: true });
    await expect(this.dialog()).toBeHidden({ timeout: 10_000 });
  }

  async dismissViaEscape(): Promise<void> {
    await this.page.keyboard.press('Escape');
    await expect(this.dialog()).toBeHidden({ timeout: 10_000 });
  }

  async dismissViaBackdrop(): Promise<void> {
    const box = await this.dialog().boundingBox();
    if (!box) {
      throw new Error('create dialog is not visible');
    }
    await this.page.mouse.click(Math.max(8, box.x - 24), box.y + 40);
    await expect(this.dialog()).toBeHidden({ timeout: 10_000 });
  }

  dragAndDropInstructions(): Locator {
    return this.dialog().getByText(
      this.t['notebook.upload.modal.dragDropTitle'],
    );
  }

  async selectFilesViaBrowsePicker(filePaths: string[]): Promise<void> {
    const [fileChooser] = await Promise.all([
      this.page.waitForEvent('filechooser'),
      this.dragAndDropInstructions().click(),
    ]);
    await fileChooser.setFiles(filePaths);
  }

  async expectStagedFileCountCaptionVisible(
    stagedCount: number,
    maxSelectable: number,
  ): Promise<void> {
    const caption = substituteNotebookTemplate(
      this.t['notebook.upload.modal.selectedFiles'],
      {
        count: stagedCount,
        max: maxSelectable,
      },
    );
    await expect(
      this.dialog().getByText(caption, { exact: true }),
    ).toBeVisible();
  }

  async expectCreateError(): Promise<void> {
    await expect(this.dialog()).toContainText(
      this.t['notebook.create.error.generic'],
    );
  }
}
