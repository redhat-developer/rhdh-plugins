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

import { expect, test, type Page } from '@playwright/test';

import { mockCatalogEntities, signInAsGuest } from './utils/catalogMocks';
import { skipIfLocales } from './utils/localeSkip';

const NON_EN = ['de', 'es', 'fr', 'it', 'ja'];

/**
 * Locators from Playwright MCP against the live NFS app (authorized
 * Catalog subset → empty deny → search → direct-access entity page).
 *
 * L4a models Host Catalog + catalog.entity.read: mocks return only
 * entities the caller may see. Do not re-assert backend RBAC policy
 * evaluation (owned by L2). SkillBundle / p95 / provider audit stretch
 * goals are out of scope here.
 */

const skillEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'AiResource',
  metadata: {
    name: 'code-review-skill',
    title: 'Code Review Skill',
    description: 'Automated code review for common issues.',
    namespace: 'default',
    uid: 'uid-1',
    tags: ['security'],
    annotations: { 'rhdh.io/ai-asset-source': 'github' },
  },
  spec: { type: 'skill', lifecycle: 'production', owner: 'team-ai-platform' },
};

const agentEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'AiResource',
  metadata: {
    name: 'dev-assistant',
    title: 'Developer Assistant',
    description: 'AI agent for developers.',
    namespace: 'default',
    uid: 'uid-2',
    tags: ['agent'],
    annotations: { 'rhdh.io/ai-asset-source': 'internal' },
  },
  spec: {
    type: 'agent',
    lifecycle: 'experimental',
    owner: 'team-ai-platform',
    instructions: 'Be concise and cite sources.',
  },
};

function skillDetailsLink(page: Page) {
  return page.getByRole('link', { name: 'View Code Review Skill details' });
}

function agentDetailsLink(page: Page) {
  return page.getByRole('link', { name: 'View Developer Assistant details' });
}

function catalogCount(page: Page, n: number) {
  return page.getByText(`All (${n})`, { exact: true });
}

/**
 * Intercepts Catalog by-name (and by-refs) so entity pages reflect
 * authorized vs denied direct access without a live RBAC backend.
 */
async function mockCatalogEntityByName(
  page: Page,
  entity: typeof agentEntity | null,
) {
  await page.route('**/api/catalog/entities/by-name/**', async route => {
    if (!entity) {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { name: 'NotFoundError', message: 'Entity not found' },
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(entity),
    });
  });

  await page.route('**/api/catalog/entities/by-refs**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: entity ? [entity] : [] }),
    });
  });
}

test.describe('AI Catalog RBAC (consumer UI)', () => {
  test('lists only Catalog-authorized AI entities with full card details', async ({
    page,
  }, testInfo) => {
    skipIfLocales(testInfo, NON_EN, 'Functional suite is English-only');
    // Catalog already omitted the denied agent — UI must not invent it.
    await mockCatalogEntities(page, [skillEntity]);
    await signInAsGuest(page);

    await expect(skillDetailsLink(page)).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByText('Automated code review for common issues.'),
    ).toBeVisible();
    await expect(catalogCount(page, 1)).toBeVisible();
    await expect(agentDetailsLink(page)).toHaveCount(0);
    await expect(page.getByText('Developer Assistant')).toHaveCount(0);
  });

  test('shows the empty catalog when Catalog returns no authorized entities', async ({
    page,
  }, testInfo) => {
    skipIfLocales(testInfo, NON_EN, 'Functional suite is English-only');
    await mockCatalogEntities(page, []);
    await signInAsGuest(page);

    await expect(page.getByText('No AI assets available')).toBeVisible();
    await expect(skillDetailsLink(page)).toHaveCount(0);
    await expect(agentDetailsLink(page)).toHaveCount(0);
  });

  test('search cannot surface entities omitted by Catalog authorization', async ({
    page,
  }, testInfo) => {
    skipIfLocales(testInfo, NON_EN, 'Functional suite is English-only');
    await mockCatalogEntities(page, [skillEntity]);
    await signInAsGuest(page);
    await expect(skillDetailsLink(page)).toBeVisible({ timeout: 15_000 });

    await page
      .getByRole('searchbox', { name: 'Search' })
      .fill('Developer Assistant');

    await expect
      .poll(() => new URL(page.url()).searchParams.get('q'))
      .toBe('Developer Assistant');
    await expect(catalogCount(page, 0)).toBeVisible();
    await expect(
      page.getByText('No AI assets match your filters'),
    ).toBeVisible();
    await expect(page.getByText('Developer Assistant')).toHaveCount(0);
    await expect(skillDetailsLink(page)).toHaveCount(0);
  });

  test('direct access to a denied entity shows Entity not found', async ({
    page,
  }, testInfo) => {
    skipIfLocales(testInfo, NON_EN, 'Functional suite is English-only');
    await mockCatalogEntityByName(page, null);
    page.on('dialog', dialog => dialog.accept());
    await page.goto('/catalog/default/airesource/dev-assistant');

    const enter = page.getByRole('button', { name: 'Enter' });
    const notFound = page.getByText('Entity not found');
    await expect(enter.or(notFound).first()).toBeVisible({ timeout: 30_000 });
    if (await enter.isVisible()) {
      await enter.click();
    }

    await expect(notFound).toBeVisible({ timeout: 20_000 });
    await expect(
      page.getByText(
        'There is no airesource with the requested kind, namespace, and name',
      ),
    ).toBeVisible();
    await expect(page.getByText('Be concise and cite sources.')).toHaveCount(0);
  });

  test('authorized entity page exposes stored instructions without redaction', async ({
    page,
  }, testInfo) => {
    skipIfLocales(testInfo, NON_EN, 'Functional suite is English-only');
    // Whole-entity visibility: catalog.entity.read is enough for instructions.
    await mockCatalogEntityByName(page, agentEntity);
    page.on('dialog', dialog => dialog.accept());
    await page.goto('/catalog/default/airesource/dev-assistant');

    const enter = page.getByRole('button', { name: 'Enter' });
    const title = page.getByRole('heading', { name: 'Developer Assistant' });
    await expect(enter.or(title).first()).toBeVisible({ timeout: 30_000 });
    if (await enter.isVisible()) {
      await enter.click();
    }

    await expect(title).toBeVisible({ timeout: 20_000 });
    await expect(
      page
        .getByRole('paragraph')
        .filter({ hasText: 'AI agent for developers.' }),
    ).toBeVisible();
    await expect(page.getByText('Agent instructions')).toBeVisible();
    await expect(page.getByText('Be concise and cite sources.')).toBeVisible();
  });
});
