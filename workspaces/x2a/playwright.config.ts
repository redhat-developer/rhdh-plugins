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

// APP_MODE: x2a is NFS-only (no app-legacy); default 'nfs'
const appMode = process.env.APP_MODE || 'nfs';

// Language selection is frontend-only, so all locale projects share a single
// dev server (frontend on port 3000, backend on port 7007). Tests that modify
// backend state must not assume they have the backend to themselves.
const LOCALES = ['en', 'de', 'es', 'fr', 'it'] as const;

export default defineConfig({
  timeout: 2 * 60_000,

  expect: {
    timeout: 5_000,
  },

  webServer: process.env.PLAYWRIGHT_URL
    ? []
    : {
        command: `yarn start --config ${__dirname}/app-config.yaml`,
        url: 'http://localhost:7007/.backstage/health/v1/readiness',
        timeout: 120_000,
        reuseExistingServer: false,
        cwd: __dirname,
      },

  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 2 : 0,

  reporter: [
    ['html', { open: 'never', outputFolder: `e2e-test-report-${appMode}` }],
  ],

  use: {
    baseURL: process.env.PLAYWRIGHT_URL ?? 'http://localhost:3000',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },

  outputDir: `node_modules/.cache/e2e-test-results-${appMode}`,

  testDir: 'e2e-tests',

  projects: LOCALES.map(locale => ({
    name: locale,
    use: {
      channel: 'chrome' as const,
      locale,
    },
  })),
});
