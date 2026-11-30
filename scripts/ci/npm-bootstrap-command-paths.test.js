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

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { selectedTool } from './bootstrap-npm-packages.js';
import { trustedYarn } from './prepare-npm-bootstrap.js';

test('uses a pinned Yarn release from the trusted tools checkout', () => {
  const yarn = trustedYarn();
  assert.ok(path.isAbsolute(yarn));
  assert.match(yarn, /[/\\]\.yarn[/\\]releases[/\\]yarn-[\w.-]+\.cjs$/);
  assert.match(
    execFileSync(process.execPath, [yarn, '--version'], { encoding: 'utf8' }),
    /^\d+\.\d+\.\d+/,
  );
});

test('requires an explicit absolute executable instead of searching PATH', () => {
  const variable = 'RHDH_TEST_BOOTSTRAP_BIN';
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-bin-'));
  const executable = path.join(directory, 'trusted-tool');
  const link = path.join(directory, 'tool-link');
  try {
    delete process.env[variable];
    assert.throws(() => selectedTool(variable), /absolute path/);
    process.env[variable] = 'tool-on-path';
    assert.throws(() => selectedTool(variable), /absolute path/);
    fs.writeFileSync(executable, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    fs.symlinkSync(executable, link);
    process.env[variable] = link;
    assert.equal(selectedTool(variable), fs.realpathSync(executable));
  } finally {
    delete process.env[variable];
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
