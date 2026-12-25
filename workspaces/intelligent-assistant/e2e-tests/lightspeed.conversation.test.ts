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

import { test, expect, Page } from '@playwright/test';
import {
  conversations,
  contents,
  demoChatContent,
  botResponse,
  moreConversations,
  thinkingContent,
  assistantResponse,
} from './fixtures/responses';
import {
  sendMessage,
  verifyFeedbackButtons,
  submitFeedback,
  assertClipboardContains,
  waitForChatbotVisible,
} from './utils/testHelper';
import {
  expectChatInputValue,
  expectChatStopButtonVisible,
  chatStopButton,
  waitForChatMessageLoadingHidden,
} from './pages/LightspeedPage';
import { openChatDrawer, verifySidePanelConversation } from './utils/sidebar';
import {
  openChatContextMenu,
  openChatContextMenuByName,
  verifyChatContextMenuOptions,
  selectRenameAction,
  verifyRenameChatForm,
  submitChatRename,
  verifyChatRenamed,
  verifyEmptyPinnedChatsMessage,
  verifyPinnedChatsNotEmpty,
  selectPinAction,
  verifyChatPinned,
  verifyPinActionAvailable,
  selectDeleteAction,
  verifyDeleteConfirmation,
  cancelChatDeletion,
  confirmChatDeletion,
  verifyChatDeleted,
  verifyChatbotSettingsVisible,
  verifyPinnedSectionVisible,
  verifyPinnedSectionHidden,
  openPreferencesFromOptionsMenu,
  verifyDisablePinnedChatsOption,
  verifyEnablePinnedChatsOption,
  selectDisablePinnedChats,
  selectEnablePinnedChats,
  verifyUnpinActionAvailable,
  selectUnpinAction,
  searchChats,
  verifyEmptySearchResults,
  verifyNoResultsFoundMessage,
  verifyChatUnpinned,
  clearSearch,
  openSortDropdown,
  verifySortDropdownOptions,
  selectSortOption,
  verifySortDropdownVisible,
  closeSortDropdown,
  verifyConversationsSortedAlphabetically,
  recentChatsMenuItems,
  chatsMenu,
  openPinnedChatContextMenu,
} from './utils/chatManagement';
import {
  mockChatHistory,
  mockChatHistoryWithRedactedThinking,
  mockConversations,
  mockQuery,
  mockQueryWithResponseDelay,
} from './utils/devMode';
import { LightspeedMessages } from './utils/translations';
import { runAccessibilityTests } from './utils/accessibility';
import {
  bootstrapLightspeedE2ePage,
  LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
} from './utils/lightspeedE2eSetup';

test.describe('Intelligent assistant conversation', () => {
  let translations: LightspeedMessages;
  let sharedPage: Page;

  test.beforeAll(async ({ browser }) => {
    const boot = await bootstrapLightspeedE2ePage(browser);
    sharedPage = boot.page;
    translations = boot.translations;
  });

  test.describe('Conversation', () => {
    test.beforeEach(async () => {
      await mockConversations(sharedPage, conversations, true);
      await mockChatHistory(sharedPage, contents);
    });

    test('Bot response, feedback submission, and copy to clipboard', async () => {
      await sendMessage(
        LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
        sharedPage,
        translations,
      );

      const userMessage = sharedPage.locator('.pf-chatbot__message--user');
      const botMessage = sharedPage.locator('.pf-chatbot__message--bot');
      const copyButton = sharedPage.getByRole('button', { name: 'Copy' });

      await expect(userMessage).toBeVisible();
      await expect(userMessage).toContainText(LIGHTSPEED_E2E_DEFAULT_BOT_QUERY);

      await expect(botMessage).toBeVisible();
      await expect(botMessage).toContainText(botResponse);
      await verifyFeedbackButtons(sharedPage);
      await submitFeedback(sharedPage, 'Good response', translations);
      await submitFeedback(sharedPage, 'Bad response', translations);
      await copyButton.click();
      await assertClipboardContains(sharedPage, botResponse);
    });

    test('Conversation is created and shown in side panel', async () => {
      // Prior tests may leave a real (minted) conversation id; start from TEMP so
      // onStart can migrate and the sidebar can mark an active menu item.
      await sharedPage
        .getByRole('button', { name: translations['button.newChat'] })
        .click();
      await sendMessage('test', sharedPage, translations);
      await verifySidePanelConversation(sharedPage, translations);
    });

    test('Verify scroll controls in Conversation', async ({}, testInfo) => {
      await mockChatHistory(sharedPage, demoChatContent);
      await sharedPage.reload();
      await waitForChatbotVisible(sharedPage);

      // Prefer the fixture conversation that owns demoChatContent — not an
      // ephemeral TEMP→real id left in the list from an earlier send.
      const conversation = recentChatsMenuItems(sharedPage, translations)
        .filter({ hasText: conversations[0].topic_summary })
        .first();
      if (!(await conversation.isVisible().catch(() => false))) {
        await openChatDrawer(sharedPage, translations);
      }
      await expect(conversation).toBeVisible({ timeout: 10000 });
      await conversation.click();

      await sharedPage.locator('.pf-chatbot__messagebox').waitFor({
        state: 'visible',
      });
      await sharedPage.waitForSelector('.pf-chatbot__message--bot', {
        timeout: 10_000,
      });

      const message = demoChatContent[0].messages[0].content;

      const jumpTopButton = sharedPage.getByRole('button', {
        name: translations['aria.scroll.up'],
      });
      const jumpBottomButton = sharedPage.getByRole('button', {
        name: translations['aria.scroll.down'],
      });

      await runAccessibilityTests(sharedPage, testInfo);
      await expect(jumpTopButton).toBeVisible();
      await jumpTopButton.click();
      await sharedPage.waitForTimeout(500);
      await expect(
        sharedPage
          .locator('.pf-chatbot__message--user')
          .filter({ hasText: message })
          .first(),
      ).toBeVisible();

      await verifySidePanelConversation(sharedPage, translations);
      await expect(jumpBottomButton).toBeVisible();
      await jumpBottomButton.click();

      await expect(
        sharedPage
          .locator('div.pf-chatbot__message-response')
          .filter({ hasText: /OpenShift deployment/ })
          .first(),
      ).toBeVisible();
    });

    test('Filter and switch conversations', async () => {
      await mockConversations(sharedPage, moreConversations);
      await sendMessage('test', sharedPage, translations);
      const sidePanel = sharedPage.locator('.pf-v6-c-drawer__panel-main');

      const currentChat = chatsMenu(sharedPage, translations).locator(
        'li.pf-chatbot__menu-item--active',
      );
      await expect(currentChat).toHaveText(moreConversations[0].topic_summary);

      const chats = recentChatsMenuItems(sharedPage, translations);
      await expect(chats).toHaveCount(moreConversations.length);

      const searchText = moreConversations[1].topic_summary;
      const searchBox = sidePanel.getByPlaceholder(
        translations['chatbox.search.placeholder'],
      );
      await searchBox.fill('new');
      const validChat = chats.filter({ hasText: searchText }).first();

      const chatItems = await chats.all();
      for (const chat of chatItems) {
        const text = await chat.textContent();
        if (text?.includes(translations['chatbox.emptyState.noPinnedChats'])) {
          continue;
        }
        await expect(chat).toContainText(searchText);
      }
      await validChat.click();

      const userMessage = sharedPage
        .locator('.pf-chatbot__message--user')
        .filter({ hasText: contents[0].messages[0].content });
      const botMessage = sharedPage
        .locator('.pf-chatbot__message--bot')
        .filter({ hasText: assistantResponse });

      await expect(userMessage).toHaveCount(1);
      await expect(botMessage).toHaveCount(1);
    });

    test('Stop ends in-progress reply and restores the prompt in the input', async () => {
      const stopFlowPrompt = 'Stop button restores prompt in input';

      await mockQueryWithResponseDelay(
        sharedPage,
        stopFlowPrompt,
        conversations,
        5_000,
      );
      await sendMessage(stopFlowPrompt, sharedPage, translations, false);
      await expectChatStopButtonVisible(sharedPage);
      await chatStopButton(sharedPage).click();
      await expectChatInputValue(sharedPage, translations, stopFlowPrompt);
      await waitForChatMessageLoadingHidden(sharedPage);
      // Restore the default query mock so later tests are not stuck on the delay
      // handler (which also returned the wrong conversation id for other prompts).
      await mockQuery(
        sharedPage,
        LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
        conversations,
      );
    });

    test.describe('Chat Management', () => {
      const testChatName = 'Test Rename';

      test('Verify chat actions menu', async () => {
        await sharedPage.reload();
        await waitForChatbotVisible(sharedPage);
        await openChatContextMenu(sharedPage, translations);
        await verifyChatContextMenuOptions(sharedPage, translations);
      });

      test('Verify Rename chat and its actions', async () => {
        await selectRenameAction(sharedPage, translations);
        await verifyRenameChatForm(sharedPage, translations);
        await submitChatRename(sharedPage, testChatName, translations);
        await verifyChatRenamed(sharedPage, testChatName, translations);
      });

      test('Verify pin chat and its actions', async () => {
        await verifyEmptyPinnedChatsMessage(sharedPage, translations);
        await openChatContextMenu(sharedPage, translations);
        await verifyPinActionAvailable(sharedPage, translations);
        await selectPinAction(sharedPage, translations);
        await verifyChatPinned(sharedPage, testChatName, translations);
        await verifyPinnedChatsNotEmpty(sharedPage, translations);
      });

      test('Verify delete chat and its actions', async () => {
        await verifyChatRenamed(sharedPage, testChatName, translations);
        await openChatContextMenuByName(sharedPage, testChatName, translations);
        await selectDeleteAction(sharedPage, translations);
        await verifyDeleteConfirmation(sharedPage, translations, testChatName);
        await cancelChatDeletion(sharedPage, translations);
        await verifyChatRenamed(sharedPage, testChatName, translations);

        await openChatContextMenuByName(sharedPage, testChatName, translations);
        await selectDeleteAction(sharedPage, translations);
        await confirmChatDeletion(sharedPage, translations);
        await verifyChatDeleted(sharedPage, testChatName, translations);
      });

      test('Verify disable pinned chats section via settings', async () => {
        await verifyPinnedSectionVisible(sharedPage, translations);
        await verifyEmptyPinnedChatsMessage(sharedPage, translations);
        await verifyChatbotSettingsVisible(sharedPage, translations);
        await openPreferencesFromOptionsMenu(sharedPage, translations);
        await verifyDisablePinnedChatsOption(sharedPage, translations);
        await selectDisablePinnedChats(sharedPage, translations);
        await verifyPinnedSectionHidden(sharedPage, translations);
        await verifyPinnedChatsNotEmpty(sharedPage, translations);
      });

      test('Verify enable pinned chats section via settings', async () => {
        await verifyPinnedSectionHidden(sharedPage, translations);
        await verifyPinnedChatsNotEmpty(sharedPage, translations);
        await openPreferencesFromOptionsMenu(sharedPage, translations);
        await verifyEnablePinnedChatsOption(sharedPage, translations);
        await selectEnablePinnedChats(sharedPage, translations);
        await verifyPinnedSectionVisible(sharedPage, translations);
        await verifyEmptyPinnedChatsMessage(sharedPage, translations);
      });

      test.describe('Search no-results scenarios', () => {
        test('Verify search results when chats are not pinned', async () => {
          await sharedPage.reload();
          await searchChats(sharedPage, 'dummy search', translations);
          await verifyEmptySearchResults(sharedPage, translations);
        });

        test('Verify search results when chats are pinned', async () => {
          await sharedPage.reload();
          await waitForChatbotVisible(sharedPage);
          await openChatContextMenu(sharedPage, translations);
          await selectPinAction(sharedPage, translations);
          await searchChats(sharedPage, 'dummy search', translations);
          await verifyNoResultsFoundMessage(sharedPage, translations);
        });
      });

      test('Verify unpin chat action removes chat from pinned section', async () => {
        await clearSearch(sharedPage);
        await openPinnedChatContextMenu(sharedPage, translations);
        await verifyUnpinActionAvailable(sharedPage, translations);
        await selectUnpinAction(sharedPage, translations);
        await verifyChatUnpinned(sharedPage, translations);
      });

      test('Verify sort dropdown is available', async () => {
        await verifySortDropdownVisible(sharedPage, translations);
        await openSortDropdown(sharedPage, translations);
        await verifySortDropdownOptions(sharedPage, translations);
        await closeSortDropdown(sharedPage);
      });

      test('Verify conversations are sorted correctly', async () => {
        await openSortDropdown(sharedPage, translations);
        await selectSortOption(sharedPage, 'alphabeticalAsc', translations);
        await verifyConversationsSortedAlphabetically(
          sharedPage,
          translations,
          'asc',
        );

        await openSortDropdown(sharedPage, translations);
        await selectSortOption(sharedPage, 'alphabeticalDesc', translations);
        await verifyConversationsSortedAlphabetically(
          sharedPage,
          translations,
          'desc',
        );

        await openSortDropdown(sharedPage, translations);
        await selectSortOption(sharedPage, 'newest', translations);
      });
    });

    test('Verify thinking section is displayed in bot response', async () => {
      await mockChatHistoryWithRedactedThinking(sharedPage);
      await sharedPage.reload();
      await waitForChatbotVisible(sharedPage);
      const conversation = recentChatsMenuItems(sharedPage, translations)
        .filter({ hasText: conversations[0].topic_summary })
        .first();
      if (!(await conversation.isVisible().catch(() => false))) {
        await openChatDrawer(sharedPage, translations);
      }
      await expect(conversation).toBeVisible({ timeout: 10000 });
      await conversation.click();

      const botMessage = sharedPage.locator('.pf-chatbot__message--bot').last();
      await expect(botMessage).toBeVisible({ timeout: 10000 });
      await expect(
        sharedPage.getByRole('button', {
          name: translations['reasoning.thinking'],
        }),
      ).toBeVisible();
      await expect(sharedPage.locator('#deep-thinking-1')).toBeVisible();
      await expect(
        sharedPage.getByLabel(translations['reasoning.thinking']),
      ).toContainText(thinkingContent);
    });

    test.describe('Model Selector', () => {
      test.beforeEach(async () => {
        await mockQuery(
          sharedPage,
          LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
          conversations,
        );
        await sharedPage.evaluate(() =>
          localStorage.removeItem('lastOpenedConversation'),
        );
        // Drop any `/conversation/:id` URL left by earlier TEMP→real navigation
        // so we start on a blank TEMP thread (selector enabled).
        await sharedPage.goto('/intelligent-assistant');
        await waitForChatbotVisible(sharedPage);
      });

      test('Model selector is enabled before sending a message', async () => {
        const toggle = sharedPage.locator(
          `button[aria-label="${translations['aria.chatbotSelector']}"]`,
        );
        await expect(toggle).toBeVisible();
        await expect(toggle).toBeEnabled();

        await toggle.click();
        await expect(
          sharedPage.getByRole('menuitem', { name: 'mock-model-1' }),
        ).toBeVisible();
        await sharedPage.keyboard.press('Escape');
      });

      test('Vision models show screenshot indicator in the dropdown list only', async () => {
        const visionAriaLabel =
          translations['modelSelector.visionScreenshot.ariaLabel'];
        const toggle = sharedPage.locator(
          `button[aria-label="${translations['aria.chatbotSelector']}"]`,
        );

        await expect(toggle.getByLabel(visionAriaLabel)).toHaveCount(0);

        await toggle.click();

        const visionItem = sharedPage.getByRole('menuitem', {
          name: /mock-model-2/,
        });
        await expect(visionItem.getByLabel(visionAriaLabel)).toBeVisible();

        const textItem = sharedPage.getByRole('menuitem', {
          name: 'mock-model-1',
        });
        await expect(textItem.getByLabel(visionAriaLabel)).toHaveCount(0);

        await expect(
          visionItem.locator('.lightspeed-model-tick-slot'),
        ).toBeVisible();
        await expect(
          textItem.locator('.lightspeed-model-tick-slot'),
        ).toBeVisible();

        await sharedPage.keyboard.press('Escape');
      });

      test('Model selector becomes disabled after sending a message', async () => {
        await sendMessage(
          LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
          sharedPage,
          translations,
        );

        const toggle = sharedPage.locator(
          `button[aria-label="${translations['aria.chatbotSelector']}"]`,
        );
        await expect(toggle).toBeDisabled();
      });

      test('Disabled model selector shows tooltip on hover', async () => {
        await sendMessage(
          LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
          sharedPage,
          translations,
        );

        const tooltipWrapper = sharedPage
          .locator(
            `button[aria-label="${translations['aria.chatbotSelector']}"]`,
          )
          .locator('..');
        await tooltipWrapper.hover();
        await expect(
          sharedPage.getByText(translations['modelSelector.disabledTooltip']),
        ).toBeVisible();
      });

      test('Model selector dropdown closes when user clicks Send', async () => {
        const toggle = sharedPage.locator(
          `button[aria-label="${translations['aria.chatbotSelector']}"]`,
        );
        await toggle.click();
        await expect(
          sharedPage.getByRole('menuitem', { name: 'mock-model-1' }),
        ).toBeVisible();

        const input = sharedPage.getByRole('textbox', {
          name: translations['chatbox.message.placeholder'],
        });
        await input.fill(LIGHTSPEED_E2E_DEFAULT_BOT_QUERY);
        const sendButton = sharedPage.getByRole('button', { name: 'Send' });
        await sendButton.click();

        await expect(
          sharedPage.getByRole('menuitem', { name: 'mock-model-1' }),
        ).toBeHidden();
      });

      test('Model selector dropdown closes when user presses Enter', async () => {
        const toggle = sharedPage.locator(
          `button[aria-label="${translations['aria.chatbotSelector']}"]`,
        );
        await toggle.click();
        await expect(
          sharedPage.getByRole('menuitem', { name: 'mock-model-1' }),
        ).toBeVisible();

        const input = sharedPage.getByRole('textbox', {
          name: translations['chatbox.message.placeholder'],
        });
        await input.fill(LIGHTSPEED_E2E_DEFAULT_BOT_QUERY);
        await input.press('Enter');

        await expect(
          sharedPage.getByRole('menuitem', { name: 'mock-model-1' }),
        ).toBeHidden();
      });

      test('Model selector is re-enabled on new chat', async () => {
        await sendMessage(
          LIGHTSPEED_E2E_DEFAULT_BOT_QUERY,
          sharedPage,
          translations,
        );

        const toggle = sharedPage.locator(
          `button[aria-label="${translations['aria.chatbotSelector']}"]`,
        );
        await expect(toggle).toBeDisabled();

        const newChatButton = sharedPage.getByRole('button', {
          name: translations['button.newChat'],
        });
        await newChatButton.click();

        await expect(toggle).toBeEnabled();
      });
    });
  });
});
