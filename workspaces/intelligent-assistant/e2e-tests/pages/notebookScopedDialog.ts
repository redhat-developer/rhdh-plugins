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

import type { Locator, Page } from '@playwright/test';

/**
 * Shared locators for MUI notebook dialogs that use `disablePortal` in compact
 * modes (create / upload / delete). Prefer these over getByRole — nested
 * dialogs often sit outside Playwright’s usable a11y tree.
 */

export function notebookDialogByLabelledBy(
  page: Page,
  labelledById: string,
  hasText: string,
): Locator {
  return page
    .locator(`[role="dialog"][aria-labelledby="${labelledById}"]`)
    .filter({ hasText });
}

export function notebookDialogActions(dialog: Locator): Locator {
  return dialog.locator('[class*="MuiDialogActions-root"]');
}

export function notebookDialogFooterButton(
  dialog: Locator,
  label: string,
): Locator {
  const escapedLabel = label.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return notebookDialogActions(dialog).locator(
    `button:text-is("${escapedLabel}")`,
  );
}

export function notebookDialogTitleHeading(
  dialog: Locator,
  titleText: string,
): Locator {
  return dialog.locator('h2').filter({ hasText: titleText }).first();
}
