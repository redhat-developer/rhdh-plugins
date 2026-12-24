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

import os from 'node:os';
import path from 'node:path';

import fs from 'fs-extra';

import { analyzeTranslationStatus } from './analyzeStatus';

describe('analyzeTranslationStatus', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'analyze-status-'));
  });

  afterEach(async () => {
    await fs.remove(tmpDir);
  });

  it('finds source files sorted and skips ignored directories', async () => {
    const sourceDir = path.join(tmpDir, 'src');
    const files = [
      'z.ts',
      'b/c.tsx',
      'a.js',
      'b/a.jsx',
      'readme.md',
      'node_modules/pkg/index.js',
      'dist/index.js',
      'build/out.ts',
      'nested/node_modules/pkg/index.ts',
    ];
    for (const file of files) {
      await fs.outputFile(path.join(sourceDir, file), '');
    }

    const status = await analyzeTranslationStatus({
      sourceDir,
      i18nDir: path.join(tmpDir, 'i18n'),
      localesDir: path.join(tmpDir, 'locales'),
    });

    expect(status.sourceFiles).toEqual(['a.js', 'b/a.jsx', 'b/c.tsx', 'z.ts']);
  });
});
