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

function getBackendUrl(frontendUrl: string) {
  const url = new URL(frontendUrl);
  // The dev server serves the frontend on port 3000 and the backend on 7007.
  const frontendPort = parseInt(url.port, 10);
  const backendPort = frontendPort + 4007;
  return `${url.protocol}//${url.hostname}:${backendPort}`;
}

function getEventsUrl(page: Page) {
  return `${getBackendUrl(page.url())}/api/adoption-insights/events`;
}

/**
 * Deletes all adoption-insights events from the backend database.
 *
 * Uses the test-only `POST /api/adoption-insights/reset` endpoint, which is
 * only routed when `app.analytics.adoptionInsights.enableResetEndpoint` is
 * true (see e2e-tests/test_yamls/app-config-e2e.yaml).
 */
export async function resetEvents(page: Page, frontendUrl: string) {
  const backendUrl = getBackendUrl(frontendUrl);

  const tokenResp = await page.request.get(
    `${backendUrl}/api/auth/guest/refresh`,
    { headers: { 'x-requested-with': 'XMLHttpRequest' } },
  );
  expect(tokenResp.ok()).toBeTruthy();
  const { backstageIdentity } = await tokenResp.json();

  const resp = await page.request.post(
    `${backendUrl}/api/adoption-insights/reset`,
    { headers: { authorization: `Bearer ${backstageIdentity.token}` } },
  );
  expect(resp.ok()).toBeTruthy();
}

export async function visitComponent(
  page: Page,
  auth: string,
  component: string,
) {
  const date = new Date().toISOString();
  const resp = await page.request.post(getEventsUrl(page), {
    headers: {
      authorization: auth,
    },
    data: [
      {
        action: 'click',
        subject: `/catalog/default/component/${component}`,
        attributes: {
          to: `/catalog/default/component/${component}`,
        },
        context: {
          routeRef: 'catalog',
          pluginId: 'catalog',
          extension: 'CatalogIndexPage',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
      {
        action: 'navigate',
        subject: `/catalog/default/component/${component}`,
        attributes: {
          namespace: 'default',
          kind: 'component',
          name: component,
        },
        context: {
          routeRef: 'catalog:entity',
          pluginId: 'catalog',
          extension: 'App',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
    ],
  });
  expect(resp.ok()).toBeTruthy();
}

export async function runTemplate(page: Page, auth: string) {
  const date = new Date().toISOString();
  const resp = await page.request.post(getEventsUrl(page), {
    headers: {
      authorization: auth,
    },
    data: [
      {
        action: 'click',
        subject: 'Create',
        context: {
          routeRef: 'scaffolder',
          pluginId: 'scaffolder',
          extension: 'ScaffolderPage',
          entityRef: 'template:default/example-nodejs-template',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
      {
        action: 'create',
        subject: 'Task has been created',
        attributes: {
          templateSteps: 2,
        },
        context: {
          routeRef: 'scaffolder',
          pluginId: 'scaffolder',
          extension: 'ScaffolderPage',
          entityRef: 'template:default/example-nodejs-template',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
      {
        action: 'navigate',
        subject: '/create/tasks/b12e470a-7a5d-46c8-a148-811cd05d558d',
        attributes: {},
        context: {
          routeRef: 'scaffolder',
          pluginId: 'scaffolder',
          extension: 'App',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
    ],
  });
  expect(resp.ok()).toBeTruthy();
}

export async function visitDocs(page: Page, auth: string) {
  const date = new Date().toISOString();
  const resp = await page.request.post(getEventsUrl(page), {
    headers: {
      authorization: auth,
    },
    data: [
      {
        action: 'click',
        subject: 'Docs',
        attributes: { to: '/docs' },
        context: {
          routeRef: 'unknown',
          pluginId: 'root',
          extension: 'App',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
      {
        action: 'navigate',
        subject: '/docs',
        attributes: {},
        context: {
          routeRef: 'techdocs:index-page',
          pluginId: 'techdocs',
          extension: 'App',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
    ],
  });
  expect(resp.ok()).toBeTruthy();
}

export async function performSearch(
  page: Page,
  auth: string,
  searchPhrase: string,
) {
  const date = new Date().toISOString();
  const resp = await page.request.post(getEventsUrl(page), {
    headers: {
      authorization: auth,
    },
    data: [
      {
        action: 'click',
        subject: 'Search',
        attributes: { to: '/' },
        context: {
          routeRef: 'unknown',
          pluginId: 'search',
          extension: 'SidebarSearchModal',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
      {
        action: 'search',
        subject: searchPhrase,
        value: 0,
        context: {
          routeRef: 'unknown',
          pluginId: 'search',
          extension: 'SidebarSearchModal',
          userName: 'user:development/guest',
          userId:
            'edf9b585cd547bd4d13e21375202ef43adaa479c4627d70db6d64e0407e11087',
          timestamp: date,
        },
      },
    ],
  });
  expect(resp.ok()).toBeTruthy();
}
