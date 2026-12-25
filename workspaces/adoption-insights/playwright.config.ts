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

import { defineConfig } from '@playwright/test';

const startCommand = 'yarn start';

// Config paths (absolute to work from any cwd)
const baseConfig = `${__dirname}/app-config.yaml`;
const testConfigDir = `${__dirname}/e2e-tests/test_yamls`;

const LOCALES = ['en', 'de', 'es', 'fr', 'it', 'ja'] as const;

export default defineConfig({
  timeout: 2 * 60 * 1000,

  expect: {
    timeout: 5000,
  },

  // One frontend (port 3000) and backend (port 7007) is shared by all locale
  // projects; the tests switch the language in the frontend.
  webServer: process.env.PLAYWRIGHT_URL
    ? []
    : {
        command: `${startCommand} --config ${baseConfig} --config ${testConfigDir}/app-config-e2e.yaml`,
        url: 'http://localhost:7007/.backstage/health/v1/readiness',
        timeout: 120000,
        reuseExistingServer: false,
        cwd: __dirname,
      },

  retries: process.env.CI ? 2 : 0,

  reporter: [['html', { open: 'never', outputFolder: `e2e-test-report` }]],

  use: {
    baseURL: process.env.PLAYWRIGHT_URL ?? 'http://localhost:3000',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },

  outputDir: `node_modules/.cache/e2e-test-results`,

  testDir: 'e2e-tests',

  // All locale projects share one backend database, so the tests run in three
  // phases that Playwright orders with project dependencies:
  // 1. `<locale>-empty`: insights.test.ts checks the panels before any events
  //    were recorded.
  // 2. `record-events`: records the test events once.
  // 3. `<locale>`: insights-data.test.ts checks the recorded events, plus the
  //    other test files.
  projects: [
    ...LOCALES.map(locale => ({
      name: `${locale}-empty`,
      testMatch: 'insights.test.ts',
      use: {
        channel: 'chrome' as const,
        locale,
      },
    })),
    {
      name: 'record-events',
      testMatch: 'record-events.setup.ts',
      dependencies: LOCALES.map(locale => `${locale}-empty`),
      use: {
        channel: 'chrome' as const,
      },
    },
    ...LOCALES.map(locale => ({
      name: locale,
      testIgnore: 'insights.test.ts',
      dependencies: ['record-events'],
      use: {
        channel: 'chrome' as const,
        locale,
      },
    })),
  ],
});
