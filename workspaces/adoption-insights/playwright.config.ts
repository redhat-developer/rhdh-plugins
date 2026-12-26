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

  // A single dev server (frontend 3000, backend 7007) is shared by all locale
  // projects. The tests switch the language in the frontend, so one backend
  // per locale is not needed.
  webServer: process.env.PLAYWRIGHT_URL
    ? []
    : {
        command: `${startCommand} --config ${baseConfig} --config ${testConfigDir}/app-config-e2e.yaml`,
        url: 'http://localhost:7007/.backstage/health/v1/readiness',
        timeout: 120000,
        reuseExistingServer: false,
        cwd: __dirname,
      },

  // All locale projects share one backend database, and insights.test.ts
  // resets it before each project. Run one worker so projects don't overlap.
  workers: 1,

  retries: process.env.CI ? 2 : 0,

  reporter: [['html', { open: 'never', outputFolder: `e2e-test-report` }]],

  use: {
    baseURL: process.env.PLAYWRIGHT_URL ?? 'http://localhost:3000',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },

  outputDir: `node_modules/.cache/e2e-test-results`,

  testDir: 'e2e-tests',

  projects: LOCALES.map(locale => ({
    name: locale,
    use: {
      channel: 'chrome' as const,
      locale,
    },
  })),
});
