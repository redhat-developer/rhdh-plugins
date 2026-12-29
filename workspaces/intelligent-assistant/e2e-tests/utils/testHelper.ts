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

import { Page, expect } from '@playwright/test';
import { mockFeedbackReceived } from './devMode';
import { LightspeedMessages } from './translations';

/**
 * Mapping of locale codes to their native display names
 */
const LOCALE_DISPLAY_NAMES: Record<string, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  ja: '日本語',
};

/**
 * Get the display name for a locale code
 */
export function getLocaleDisplayName(locale: string): string {
  const baseLocale = locale.split('-')[0];
  return LOCALE_DISPLAY_NAMES[baseLocale] || locale;
}

export const switchToLocale = async (page: Page, locale: string) => {
  const baseLocale = locale.split('-')[0];
  if (baseLocale === 'en') return;

  const displayName = getLocaleDisplayName(locale);

  // Prefer the sidebar Settings link; with the app-defaults global header the
  // sidebar entry is hidden and Settings lives under the profile menu.
  const sidebarSettings = page.getByRole('link', { name: 'Settings' });
  if (await sidebarSettings.isVisible().catch(() => false)) {
    await sidebarSettings.click();
  } else {
    await page.getByRole('button', { name: /Settings/i }).click();
    await page.getByRole('menuitem', { name: 'Settings' }).click();
  }

  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('option', { name: displayName }).click();

  // After the locale switch, nav labels are translated (Home → Startseite /
  // Accueil / …). Navigate by URL instead of clicking the localized link.
  // Catalog is mounted at `/` (see app-config page:catalog path).
  await page.goto('/');
};

async function ensureGuestSession(page: Page) {
  const enter = page.getByRole('button', { name: 'Enter' });
  if (!(await enter.isVisible().catch(() => false))) {
    return;
  }
  await enter.click();
  await enter.waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => {});
  const settings = page.getByRole('link', {
    name: /Settings|Einstellungen|Ajustes|Paramètres|Impostazioni|設定/i,
  });
  const profileSettings = page.getByRole('button', { name: /Settings/i });
  const catalogTitle = page.locator('.bui-HeaderTitle').first();
  const sidebar = page.getByTestId('sidebar-menu-scroll');
  await Promise.race([
    settings.waitFor({ state: 'visible', timeout: 15_000 }),
    profileSettings.waitFor({ state: 'visible', timeout: 15_000 }),
    catalogTitle.waitFor({ state: 'visible', timeout: 15_000 }),
    sidebar.waitFor({ state: 'visible', timeout: 15_000 }),
  ]).catch(() => {});
}

export const waitForChatbotVisible = async (page: Page) => {
  const chatbot = page.getByLabel('Chatbot', { exact: true });
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    if (await chatbot.isVisible().catch(() => false)) {
      return;
    }
    await ensureGuestSession(page);
    if (await chatbot.isVisible().catch(() => false)) {
      return;
    }
    await page.waitForTimeout(250);
  }

  await chatbot.waitFor({ state: 'visible', timeout: 1_000 });
};

/**
 * Open Backstage user settings (General) without a full page reload.
 * The sidebar label is translated by Backstage core (`Settings`, `Configuración`, …),
 * so match the stable `/settings` route inside the sidebar nav.
 */
export const openUserSettings = async (page: Page) => {
  await page
    .getByRole('navigation', { name: 'sidebar nav' })
    .locator('a[href="/settings"]')
    .click();
  await page.waitForURL(/\/settings/);
};

export const openLightspeed = async (page: Page) => {
  await page.goto('/intelligent-assistant');
  await ensureGuestSession(page);
  if (!page.url().includes('intelligent-assistant')) {
    await page.goto('/intelligent-assistant');
  }
  await waitForChatbotVisible(page);
};

export const sendMessage = async (
  message: string,
  page: Page,
  translations: LightspeedMessages,
  waitForResponse = true,
) => {
  const inputLocator = page.getByRole('textbox', {
    name: translations['chatbox.message.placeholder'],
  });
  await inputLocator.fill(message);
  const sendButton = page.getByRole('button', { name: 'Send' });
  await sendButton.click();
  if (waitForResponse) {
    await page
      .locator('.pf-chatbot__message-loading')
      .waitFor({ state: 'hidden', timeout: 60000 });
  }
};

export async function verifyFeedbackButtons(page: Page) {
  const expectedButtons = ['Good response', 'Bad response', 'Copy', 'Listen'];
  const responseActions = page.locator('.pf-chatbot__response-actions');
  await expect(responseActions).toBeVisible();

  for (const name of expectedButtons) {
    const button = responseActions.getByRole('button', { name });
    await expect(button).toBeVisible();
  }
}

export async function submitFeedback(
  page: Page,
  ratingButtonName: string,
  translations: LightspeedMessages,
) {
  // Click the Good/Bad response button
  await page.getByRole('button', { name: ratingButtonName }).click();

  const feedbackCard = page.getByLabel(translations['feedback.form.title']);
  await expect(feedbackCard).toBeVisible();

  const optionalFeedback = feedbackCard.getByPlaceholder(
    translations['feedback.form.textAreaPlaceholder'],
  );
  await expect(optionalFeedback).toBeVisible();

  const quickFeedbackLabels = feedbackCard.locator('li');
  const quickFeedbackLabelsCount = await quickFeedbackLabels.count();

  expect(quickFeedbackLabelsCount).toEqual(3);

  await quickFeedbackLabels.first().click();

  // Mock API response for v1/feedback
  await mockFeedbackReceived(page);

  await feedbackCard
    .getByRole('button', { name: translations['feedback.form.submitWord'] })
    .click();

  const feedbackConfirmationPanel = page.getByLabel(
    translations['feedback.completion.title'],
  );
  await expect(feedbackConfirmationPanel).toBeVisible();
  await expect(feedbackConfirmationPanel).toContainText(
    translations['feedback.completion.body'],
  );
  await feedbackConfirmationPanel.waitFor({ state: 'hidden' });
  // missing translation
  await page.getByRole('button', { name: 'Response recorded' }).hover();
  const tooltipMsg = page.getByRole('tooltip', { name: 'Response recorded' });
  await expect(tooltipMsg).toBeVisible();
}

export async function assertClipboardContains(
  page: Page,
  expectedText: string,
) {
  const clipboardText = await page.evaluate(() =>
    window.navigator.clipboard.readText(),
  );
  expect(clipboardText).toMatch(expectedText);
}
