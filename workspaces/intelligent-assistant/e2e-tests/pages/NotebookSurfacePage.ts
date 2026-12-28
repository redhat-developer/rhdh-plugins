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
import { openLightspeed } from '../utils/testHelper';

import { NotebookAddDocumentModalPage } from './NotebookAddDocumentModalPage';
import { NotebookCreateModalPage } from './NotebookCreateModalPage';
import { NotebookDeleteDialogPage } from './NotebookDeleteDialogPage';
import { NotebookOverwriteConfirmModalPage } from './NotebookOverwriteConfirmModalPage';
import {
  notebookDialogByLabelledBy,
  notebookDialogFooterButton,
} from './notebookScopedDialog';

/**
 * Display name for an untitled session on the grid (matches `UNTITLED_NOTEBOOK_NAME` from the plugin).
 */
export const NOTEBOOK_UNTITLED_GRID_NAME = 'Untitled Notebook';

/**
 * Developer Hub Intelligent Assistant **Notebooks** surface: fullscreen tab, notebook list/editor, sidebar, cards, modals.
 * Same role as {@link ./LightspeedPage.ts}: shared locators/assertions keep specs short.
 */
export class NotebookSurfacePage {
  private readonly pluralRules: Intl.PluralRules;

  constructor(
    private readonly page: Page,
    private readonly t: LightspeedMessages,
    locale = 'en',
  ) {
    this.pluralRules = new Intl.PluralRules(locale);
  }

  /**
   * Scoped to the fullscreen chatbot region that contains notebooks (list + notebook editor).
   * Matches the landmark labeled “Chatbot” in the accessibility tree.
   */
  chatbotRegion(): Locator {
    return this.page.getByLabel('Chatbot', { exact: true });
  }

  async gotoFullscreenNotebooksTab(): Promise<void> {
    await openLightspeed(this.page);

    // Fullscreen is persisted; avoid re-opening the options menu when already fullscreen.
    const fullscreenTitle = this.page.getByRole('heading', {
      name: this.t['chatbox.header.title'],
    });
    const alreadyFullscreen = await fullscreenTitle.isVisible();

    if (!alreadyFullscreen) {
      await this.page
        .getByRole('button', { name: this.t['aria.options.label'] })
        .click();
      await this.page
        .getByRole('menuitem', {
          name: this.t['settings.displayMode.fullscreen'],
        })
        .click();
      await expect(fullscreenTitle).toBeVisible();
    }

    await this.page
      .getByRole('tab', { name: this.t['tabs.notebooks'] })
      .click();
  }

  notebooksTab(): Locator {
    return this.page.getByRole('tab', { name: this.t['tabs.notebooks'] });
  }

  chatTab(): Locator {
    return this.page.getByRole('tab', { name: this.t['tabs.chat'] });
  }

  myNotebooksHeading(): Locator {
    return this.page.getByRole('heading', { name: this.t['notebooks.title'] });
  }

  createNotebookFromEmptyStateButton(): Locator {
    return this.page
      .getByRole('button', { name: this.t['notebooks.empty.action'] })
      .first();
  }

  /** Notebooks tab, “My Notebooks” heading, and primary create action are visible (empty listing). */
  async expectNotebookListHeaderControlsVisible(): Promise<void> {
    await expect(this.notebooksTab()).toBeVisible();
    await expect(this.myNotebooksHeading()).toBeVisible();
    await expect(this.createNotebookFromEmptyStateButton()).toBeVisible();
  }

  async expectEmptyNotebookListMatchesAriaSnapshot(): Promise<void> {
    await expect(this.chatbotRegion()).toMatchAriaSnapshot(`
    - heading "${this.t['notebooks.empty.title']}"
    - paragraph: ${this.t['notebooks.empty.description']}
    - button "${this.t['notebooks.empty.action']}"
    `);
  }

  createNotebookModal(): NotebookCreateModalPage {
    return new NotebookCreateModalPage(this.page, this.t);
  }

  /** Opens create modal only (does not submit). */
  async openCreateNotebookModalFromEmptyList(): Promise<NotebookCreateModalPage> {
    await this.createNotebookFromEmptyStateButton().click();
    const modal = this.createNotebookModal();
    await modal.expectOpen();
    return modal;
  }

  async clickCreateNotebookFromEmptyList(): Promise<void> {
    const modal = await this.openCreateNotebookModalFromEmptyList();
    await modal.confirmDefaultCreate();
  }

  /** Same label as empty-state create; first match is header when the grid is non-empty. */
  async clickPrimaryNotebookCreate(): Promise<void> {
    await this.page
      .getByRole('button', { name: this.t['notebooks.empty.action'] })
      .first()
      .click();
    const modal = this.createNotebookModal();
    await modal.confirmDefaultCreate();
  }

  closeNotebookButton(): Locator {
    return this.page.getByRole('button', {
      name: this.t['notebook.view.close'],
    });
  }

  uploadResourceHeading(): Locator {
    return this.page.getByText(this.t['notebook.view.upload.heading'], {
      exact: true,
    });
  }

  uploadResourceActionButton(): Locator {
    return this.page.getByRole('button', {
      name: this.t['notebook.view.upload.action'],
    });
  }

  /** Composer stub while no resources are attached. */
  disabledComposerPlaceholder(): Locator {
    return this.chatbotRegion().getByRole('textbox', {
      name: this.t['notebook.view.input.placeholder'],
    });
  }

  /** Notebook message composer (enabled once at least one resource is attached). */
  composerInput(): Locator {
    return this.chatbotRegion().getByRole('textbox', {
      name: this.t['notebook.view.input.placeholder'],
    });
  }

  sidebarCollapseButton(): Locator {
    return this.page.getByRole('button', {
      name: this.t['notebook.view.sidebar.collapse'],
    });
  }

  sidebarExpandButton(): Locator {
    return this.page.getByRole('button', {
      name: this.t['notebook.view.sidebar.expand'],
    });
  }

  sidebarAddDocumentButton(): Locator {
    return this.chatbotRegion()
      .getByRole('button', { name: this.t['notebook.view.documents.add'] })
      .first();
  }

  async clickOpenUploadDocumentModal(): Promise<void> {
    await this.sidebarAddDocumentButton().click();
  }

  /** Opens the upload flow for attaching documents to the current notebook. */
  uploadDocumentModal(): NotebookAddDocumentModalPage {
    return new NotebookAddDocumentModalPage(this.page, this.t);
  }

  notebookOverwriteConfirmModal(): NotebookOverwriteConfirmModalPage {
    return new NotebookOverwriteConfirmModalPage(this.page, this.t);
  }

  /**
   * Deleting from the notebooks list/card menu opens this confirmation (before session is removed).
   */
  notebookDeleteConfirmationDialog(
    notebookDisplayName: string,
  ): NotebookDeleteDialogPage {
    return new NotebookDeleteDialogPage(this.page, this.t, notebookDisplayName);
  }

  /**
   * After clicking Rename from the overflow menu, an inline TextInput appears on the card.
   * Fill it and press Enter to commit the rename.
   */
  notebookCardInlineRenameInput(): Locator {
    return this.inlineRenameInput();
  }

  async expectNotebookCardInlineRenameInputVisible(): Promise<void> {
    await expect(this.notebookCardInlineRenameInput()).toBeVisible();
  }

  async expectNotebookCardInlineRenameInputHidden(): Promise<void> {
    await expect(this.notebookCardInlineRenameInput()).toBeHidden();
  }

  async fillNotebookCardInlineRename(value: string): Promise<void> {
    await this.notebookCardInlineRenameInput().fill(value);
  }

  async commitNotebookCardInlineRename(): Promise<void> {
    await this.notebookCardInlineRenameInput().press('Enter');
  }

  async cancelNotebookCardInlineRenameWithEscape(): Promise<void> {
    await this.notebookCardInlineRenameInput().press('Escape');
  }

  async saveNotebookCardInlineRenameWithBlur(newName: string): Promise<void> {
    await this.fillNotebookCardInlineRename(newName);
    await this.myNotebooksHeading().click();
  }

  async renameNotebookInline(newName: string): Promise<void> {
    await this.expectNotebookCardInlineRenameInputVisible();
    await this.fillNotebookCardInlineRename(newName);
    await this.commitNotebookCardInlineRename();
  }

  /** Click the card title, enter a new name, and save with Enter. */
  async renameNotebookCardViaTitleClick(
    card: Locator,
    newName: string,
  ): Promise<void> {
    await this.clickCardTitle(card);
    await this.expectNotebookCardInlineRenameInputVisible();
    await this.fillNotebookCardInlineRename(newName);
    await this.commitNotebookCardInlineRename();
  }

  /** Open the card overflow menu, choose Rename, enter a new name, and save with Enter. */
  async renameNotebookCardViaOverflowMenu(
    card: Locator,
    newName: string,
  ): Promise<void> {
    await this.notebookCardOverflowMenuButton(card).click();
    await this.renameNotebookOverflowMenuItem().click();
    await this.renameNotebookInline(newName);
  }

  async startNotebookCardInlineRenameFromOverflow(
    card: Locator,
  ): Promise<void> {
    await this.notebookCardOverflowMenuButton(card).click();
    await this.renameNotebookOverflowMenuItem().click();
    await this.expectNotebookCardInlineRenameInputVisible();
  }

  /** Click the editor sidebar title, rename, and verify the title updates in place. */
  async renameNotebookSidebarTitle(newName: string): Promise<void> {
    await this.clickSidebarTitle();
    await this.expectNotebookCardInlineRenameInputVisible();
    await this.fillNotebookCardInlineRename(newName);
    await this.commitNotebookCardInlineRename();
    await expect(this.sidebarTitleText()).toContainText(newName);
  }

  async expectNotebookCardDisplayed(
    notebookDisplayName: string,
  ): Promise<void> {
    await expect(
      this.notebookCardByDisplayedName(notebookDisplayName),
    ).toBeVisible();
  }

  /** Opens the card menu, confirms deletion, and waits for the card to disappear. */
  async deleteNotebookCardFromGrid(notebookDisplayName: string): Promise<void> {
    await this.notebookCardOverflowMenuButton(
      this.notebookCardByDisplayedName(notebookDisplayName),
    ).click();
    await this.deleteNotebookOverflowMenuItem().click();
    const confirmDelete =
      this.notebookDeleteConfirmationDialog(notebookDisplayName);
    await confirmDelete.confirmDeletion();
    await this.expectNotebookCardAbsent(notebookDisplayName);
  }

  /**
   * New notebook with no resources: upload prompts, disclaimer, disabled composer (+ tooltip when hovered), sidebar Add.
   */
  async expectNewNotebookEditorEmptyStateOnboarding(): Promise<void> {
    await expect(this.closeNotebookButton()).toBeVisible();
    await expect(this.uploadResourceHeading()).toBeVisible();
    await expect(this.uploadResourceActionButton()).toBeVisible();
    await expect(
      this.page.getByText(this.t['disclaimer'], { exact: true }),
    ).toBeVisible();

    const disabledPrompt = this.disabledComposerPlaceholder();
    await expect(disabledPrompt).toBeDisabled();
    await disabledPrompt.locator('..').hover({ force: true });
    await expect(
      this.page.getByRole('tooltip', {
        name: this.t['notebook.view.input.disabledTooltip'],
      }),
    ).toBeVisible();

    await expect(this.sidebarCollapseButton()).toBeVisible();
    await expect(this.sidebarAddDocumentButton()).toBeVisible();
  }

  /** Document sidebar collapsed: expand visible, collapse hidden, Add still reachable. */
  async expectDocumentSidebarCollapsedState(): Promise<void> {
    await expect(this.sidebarExpandButton()).toBeVisible();
    await expect(this.sidebarCollapseButton()).toBeHidden();
    await expect(this.sidebarAddDocumentButton()).toBeVisible();
  }

  /** Collapse document sidebar, verify Add stays available, expand again to restore. */
  async collapseThenExpandDocumentSidebar(): Promise<void> {
    await expect(this.sidebarCollapseButton()).toBeVisible();
    await this.sidebarCollapseButton().click();
    await this.expectDocumentSidebarCollapsedState();
    await this.sidebarExpandButton().click();
    await expect(this.sidebarCollapseButton()).toBeVisible();
  }

  /** Kebab on the first document row in the sidebar list. */
  firstListedDocumentOverflowMenuToggle(): Locator {
    return this.chatbotRegion().locator('.doc-kebab').first();
  }

  /** First document filename in the sidebar (always visible, used as hover target). */
  private firstDocumentFileName(): Locator {
    return this.chatbotRegion()
      .locator('[title]')
      .filter({ hasText: /.+\..+/ })
      .first();
  }

  /** Hovers the first document row then clicks its kebab menu toggle. */
  private async hoverDocumentRowAndClickKebab(): Promise<void> {
    await this.firstDocumentFileName().hover();
    await this.firstListedDocumentOverflowMenuToggle().click();
  }

  documentRowDeleteMenuItem(): Locator {
    return this.page.getByRole('menuitem', {
      name: this.t['notebook.document.delete'],
      exact: true,
    });
  }

  /** The confirmation dialog that appears after choosing Delete document. */
  deleteDocumentConfirmDialog(): Locator {
    return notebookDialogByLabelledBy(
      this.page,
      'delete-document-modal',
      this.t['notebook.document.delete.title'],
    );
  }

  deleteDocumentConfirmButton(): Locator {
    return notebookDialogFooterButton(
      this.deleteDocumentConfirmDialog(),
      this.t['notebook.document.delete.action'],
    );
  }

  deleteDocumentCancelButton(): Locator {
    return notebookDialogFooterButton(
      this.deleteDocumentConfirmDialog(),
      this.t['common.cancel'],
    );
  }

  /** Opens the overflow menu on the first sidebar document, chooses Delete document, and confirms the deletion. */
  async deleteFirstListedDocumentFromSidebarOverflowMenu(): Promise<void> {
    await this.hoverDocumentRowAndClickKebab();
    await this.documentRowDeleteMenuItem().click();
    await expect(this.deleteDocumentConfirmDialog()).toBeVisible();
    await this.deleteDocumentConfirmButton().click();
  }

  /** Locates a document filename element in the sidebar by its text. */
  documentFileName(name: string): Locator {
    return this.chatbotRegion().getByText(name, { exact: true }).first();
  }

  /** "Rename" menu item in the document kebab dropdown. */
  documentRowRenameMenuItem(): Locator {
    return this.page.getByRole('menuitem', {
      name: this.t['notebook.document.rename'],
      exact: true,
    });
  }

  /** Clicks the filename, clears input, types new name, presses Enter. */
  async renameDocumentInlineViaClick(
    oldName: string,
    newName: string,
  ): Promise<void> {
    await this.documentFileName(oldName).click();
    const input = this.chatbotRegion().getByRole('textbox', {
      name: this.t['notebook.document.rename'],
    });
    await expect(input).toBeVisible({ timeout: 5_000 });
    await input.clear();
    await input.fill(newName);
    await input.press('Enter');
  }

  /** Clicks kebab on the document row, clicks Rename, clears input, types new name, presses Enter. */
  async renameDocumentViaKebabMenu(
    oldName: string,
    newName: string,
  ): Promise<void> {
    await this.hoverDocumentRowAndClickKebab();
    await this.documentRowRenameMenuItem().click();
    const input = this.chatbotRegion().getByRole('textbox', {
      name: this.t['notebook.document.rename'],
    });
    await expect(input).toBeVisible({ timeout: 5_000 });
    await input.clear();
    await input.fill(newName);
    await input.press('Enter');
  }

  async expectDocumentFileListedInSidebar(fileName: string): Promise<void> {
    await expect(
      this.chatbotRegion().getByText(fileName, { exact: true }).first(),
    ).toBeVisible({ timeout: 60_000 });
  }

  /**
   * Once the notebook reaches the attachment cap, sidebar Add is disabled (`DocumentSidebar.tsx`).
   */
  async expectSidebarDocumentsAddDisabled(): Promise<void> {
    await expect(this.sidebarAddDocumentButton()).toBeDisabled({
      timeout: 15_000,
    });
  }

  /** Waits until every uploaded title is visible (parallel uploads). */
  async expectDocumentTitlesListedInSidebar(
    fileNames: string[],
    options?: { timeout?: number },
  ): Promise<void> {
    const timeout = options?.timeout ?? 120_000;
    await Promise.all(
      fileNames.map(name =>
        expect(
          this.chatbotRegion().getByText(name, { exact: true }).first(),
        ).toBeVisible({ timeout }),
      ),
    );
  }

  /** Open the most recently listed Untitled Notebook card (`NotebookCard`). */
  async openUntitledNotebookFromGrid(): Promise<void> {
    const card = this.chatbotRegion()
      .locator('.pf-v6-c-card')
      .filter({ hasText: NOTEBOOK_UNTITLED_GRID_NAME })
      .last();
    await card.getByText(NOTEBOOK_UNTITLED_GRID_NAME, { exact: true }).click();
  }

  /** Shown again when no resources remain in the sidebar list. */
  async expectNotebookEditorUploadResourceButtonVisible(
    timeout = 5_000,
  ): Promise<void> {
    await expect(this.uploadResourceActionButton()).toBeVisible({ timeout });
  }

  /** Cards on “My notebooks” when session display name matches the backend default. */
  untitledNotebookCards(): Locator {
    return this.chatbotRegion()
      .locator('.pf-v6-c-card')
      .filter({ hasText: NOTEBOOK_UNTITLED_GRID_NAME });
  }

  newestUntitledNotebookCard(): Locator {
    return this.untitledNotebookCards().last();
  }

  /** Per-card overflow (…) that opens Rename / Delete on a notebook card. */
  notebookCardOverflowMenuButton(card: Locator): Locator {
    return card.getByRole('button', {
      name: this.t['aria.options.label'],
      exact: true,
    });
  }

  notebookCardByDisplayedName(notebookDisplayedName: string): Locator {
    return this.chatbotRegion()
      .locator('.pf-v6-c-card')
      .filter({ hasText: notebookDisplayedName })
      .first();
  }

  renameNotebookOverflowMenuItem(): Locator {
    return this.page.getByRole('menuitem', {
      name: this.t['notebooks.actions.rename'],
    });
  }

  deleteNotebookOverflowMenuItem(): Locator {
    return this.page.getByRole('menuitem', {
      name: this.t['notebooks.actions.delete'],
    });
  }

  /**
   * Shown on each card as a pluralized count label (same pattern as NotebookCard.tsx:
   * `t('notebooks.documents', { count })` with `_zero`/`_one`/`_other` suffixes).
   */
  formatNotebookCardDocumentsSummary(documentCount: number): string {
    if (documentCount === 0) {
      return this.t['notebooks.documents_zero'] as string;
    }
    const category = this.pluralRules.select(documentCount);
    const key =
      category === 'one'
        ? 'notebooks.documents_one'
        : 'notebooks.documents_other';
    return (this.t[key] as string).replace('{{count}}', String(documentCount));
  }

  async expectNotebookCardShowsDocumentCount(
    card: Locator,
    documentCount: number,
  ): Promise<void> {
    await expect(card).toContainText(
      this.formatNotebookCardDocumentsSummary(documentCount),
    );
  }

  async expectNotebookOverflowMenuShowsRenameAndDeleteWithIcons(
    card: Locator,
  ): Promise<void> {
    await this.notebookCardOverflowMenuButton(card).click();
    const renameItem = this.renameNotebookOverflowMenuItem();
    const deleteItem = this.deleteNotebookOverflowMenuItem();
    await expect(renameItem).toBeVisible();
    await expect(deleteItem).toBeVisible();
    await expect(renameItem.locator('svg').first()).toBeVisible();
    await expect(deleteItem.locator('svg').first()).toBeVisible();
    await this.page.keyboard.press('Escape');
  }

  async expectUntitledNotebookCardCount(expected: number): Promise<void> {
    await expect(this.untitledNotebookCards()).toHaveCount(expected, {
      timeout: 5_000,
    });
  }

  async expectNotebookCardAbsent(notebookDisplayedName: string): Promise<void> {
    await expect(
      this.chatbotRegion()
        .locator('.pf-v6-c-card')
        .filter({ hasText: notebookDisplayedName }),
    ).toHaveCount(0, { timeout: 5_000 });
  }

  /** Closes the notebook editor and returns focus to “My notebooks” list view. */
  async clickCloseNotebookEditor(): Promise<void> {
    await this.closeNotebookButton().click();
  }

  /** After closing the editor, summary lines on cards include document count and “updated …” wording. */
  async expectNotebookListShowsDocumentCountSummaryAndUpdatedToday(
    documentCountOnCard = 0,
  ): Promise<void> {
    await expect(this.chatbotRegion()).toContainText(
      this.formatNotebookCardDocumentsSummary(documentCountOnCard),
    );
    await expect(this.chatbotRegion()).toContainText(
      this.t['notebooks.updated.today'],
    );
  }

  /**
   * Returns the title text span on a given notebook card (the element that supports click to rename).
   */
  notebookCardTitleText(card: Locator): Locator {
    return card.locator(
      `[title="${this.t['notebooks.rename.inline.tooltip']}"]`,
    );
  }

  /**
   * Returns the inline rename textbox (visible after triggering rename via click or overflow menu).
   */
  inlineRenameInput(): Locator {
    return this.chatbotRegion().getByRole('textbox', {
      name: this.t['notebooks.rename.inline.tooltip'],
    });
  }

  /**
   * Click the title text on a notebook card to trigger inline edit mode.
   */
  async clickCardTitle(card: Locator): Promise<void> {
    await this.notebookCardTitleText(card).click();
  }

  /**
   * Returns the sidebar title element (the one supporting click to rename inside the editor).
   */
  sidebarTitleText(): Locator {
    return this.chatbotRegion().locator(
      `[title="${this.t['notebooks.rename.inline.tooltip']}"]`,
    );
  }

  /**
   * Click the sidebar title to trigger inline edit mode inside the notebook editor.
   */
  async clickSidebarTitle(): Promise<void> {
    await this.sidebarTitleText().click();
  }

  /** Compact overlay/docked panel header (`NotebookHeaderActions.tsx`). */
  compactHeader(): Locator {
    return this.page.locator('.pf-chatbot__header');
  }

  compactHeaderAddDocumentButton(): Locator {
    return this.compactHeader().getByRole('button', {
      name: this.t['notebook.view.documents.add'],
    });
  }

  compactHeaderCloseNotebookButton(): Locator {
    return this.compactHeader().getByRole('button', {
      name: this.t['notebook.view.close'],
    });
  }

  compactHeaderSidebarToggleButton(): Locator {
    const collapseLabel = this.t['notebook.view.sidebar.collapse'];
    const expandLabel = this.t['notebook.view.sidebar.expand'];
    return this.compactHeader().getByRole('button', {
      name: new RegExp(`${collapseLabel}|${expandLabel}`),
    });
  }

  async clickCompactHeaderAddDocument(): Promise<void> {
    await this.compactHeaderAddDocumentButton().click();
  }

  async clickCompactHeaderCloseNotebook(): Promise<void> {
    await this.compactHeaderCloseNotebookButton().click();
  }

  async expectCompactHeaderActionsVisible(): Promise<void> {
    await expect(this.compactHeaderCloseNotebookButton()).toBeVisible();
    await expect(this.compactHeaderAddDocumentButton()).toBeVisible();
    await expect(this.compactHeaderSidebarToggleButton()).toBeVisible();
  }

  /** Compact mode hides NotebookView topBar close; only the header action remains. */
  async expectSingleNotebookCloseButton(): Promise<void> {
    await expect(this.closeNotebookButton()).toHaveCount(1);
  }

  /**
   * Toggles the resource panel via the compact header control and asserts the
   * aria-label flips between collapse and expand wording.
   */
  async toggleCompactSidebarAndExpectLabelFlip(): Promise<void> {
    const toggle = this.compactHeaderSidebarToggleButton();
    await expect(toggle).toBeVisible();

    const collapseLabel = this.t['notebook.view.sidebar.collapse'];
    const expandLabel = this.t['notebook.view.sidebar.expand'];
    const initialLabel = await toggle.getAttribute('aria-label');
    const flippedLabel =
      initialLabel === collapseLabel ? expandLabel : collapseLabel;

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', flippedLabel);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', initialLabel!);
  }

  /** Expand the resource panel via the compact header toggle when collapsed. */
  async ensureDocumentSidebarExpanded(): Promise<void> {
    const toggle = this.compactHeaderSidebarToggleButton();
    const expandLabel = this.t['notebook.view.sidebar.expand'];
    if ((await toggle.getAttribute('aria-label')) === expandLabel) {
      await toggle.click();
      await expect(toggle).toHaveAttribute(
        'aria-label',
        this.t['notebook.view.sidebar.collapse'],
      );
    }
  }

  /** MUI dialogs in compact modes render inside the chatbot landmark. */
  async expectDeleteDocumentModalWithinChatbot(): Promise<void> {
    await expect(this.deleteDocumentConfirmDialog()).toBeVisible();
  }

  async openDeleteFirstDocumentConfirmation(): Promise<void> {
    await this.hoverDocumentRowAndClickKebab();
    await this.documentRowDeleteMenuItem().click();
    await this.expectDeleteDocumentModalWithinChatbot();
  }

  async cancelDeleteDocumentConfirmation(): Promise<void> {
    await this.deleteDocumentCancelButton().click({ force: true });
    await expect(this.deleteDocumentConfirmDialog()).toBeHidden();
  }

  async expectNotebookDeleteDialogWithinChatbot(
    notebookDisplayName: string,
  ): Promise<void> {
    await expect(
      notebookDialogByLabelledBy(
        this.page,
        'delete-notebook-modal',
        notebookDisplayName,
      ),
    ).toBeVisible();
  }
}
