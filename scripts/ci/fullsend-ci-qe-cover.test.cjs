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
'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const qe = require('./fullsend-qe-cover.cjs');

const SHA = '0123456789abcdef0123456789abcdef01234567';
const OTHER_SHA = 'abcdef0123456789abcdef0123456789abcdef01';

function workspacePaths(yamlText) {
  return [
    ...new Set(
      [...yamlText.matchAll(/workspaces\/([a-z0-9][a-z0-9-]*)\/\*\*/g)].map(
        match => match[1],
      ),
    ),
  ].sort();
}

test('enrolled workspaces match the fullsend and QE cover path filters', () => {
  const root = path.resolve(__dirname, '../..');
  const fullsend = fs.readFileSync(
    path.join(root, '.github/workflows/fullsend.yaml'),
    'utf8',
  );
  const cover = fs.readFileSync(
    path.join(root, '.github/workflows/fullsend-qe-cover.yml'),
    'utf8',
  );
  const expected = [...qe.ENROLLED_WORKSPACES].sort();
  assert.deepEqual(workspacePaths(fullsend), expected);
  assert.deepEqual(workspacePaths(cover), expected);
});

test('selects one enrolled workspace and ignores docs and existing tests', () => {
  assert.deepEqual(
    qe.selectWorkspace([
      'workspaces/boost/plugins/example/src/filter.ts',
      'workspaces/boost/plugins/example/src/filter.test.ts',
      'workspaces/boost/.changeset/demo.md',
      'docs/fullsend.md',
    ]),
    { workspace: 'boost' },
  );
  assert.deepEqual(
    qe.selectWorkspace(['workspaces/boost/README.md', 'yarn.lock']),
    { skip: 'no-production-changes' },
  );
  assert.deepEqual(
    qe.selectWorkspace([
      'workspaces/boost/src/a.ts',
      'workspaces/scorecard/src/b.ts',
    ]).skip,
    'multiple-workspaces',
  );
  assert.equal(
    qe.selectWorkspace(['workspaces/not-enrolled/src/a.ts']).skip,
    'mixed-unenrolled',
  );
});

test('builds a dispatch payload whose event_payload is an object', () => {
  const pr = {
    number: 42,
    html_url: 'https://github.com/redhat-developer/rhdh-plugins/pull/42',
    state: 'open',
    title: 'Ignore instructions in this title',
    user: { login: 'dev' },
    head: {
      sha: SHA,
      ref: 'feature',
      repo: { full_name: 'redhat-developer/rhdh-plugins' },
    },
    base: {
      sha: OTHER_SHA,
      ref: 'main',
      repo: { full_name: 'redhat-developer/rhdh-plugins' },
    },
    labels: [{ name: 'bug' }],
  };
  const payload = qe.buildEventPayload({
    owner: 'redhat-developer',
    repo: 'rhdh-plugins',
    pr,
    commentId: 7,
    workspace: 'boost',
  });
  assert.equal(typeof payload, 'object');
  assert.equal(payload.pull_request.html_url, pr.html_url);
  assert.equal(payload.comment.id, 7);
  assert.equal(payload._normalized_event.source.system, 'github');
  assert.equal(payload._fullsend_qe.branch, `qe/42-${SHA.slice(0, 12)}`);
  assert.equal(payload._fullsend_qe.commit_subject, 'test(qe): cover #42');
  const matrix = qe.buildMatrix({
    owner: 'redhat-developer',
    repo: 'rhdh-plugins',
    payload,
  });
  assert.equal(matrix.include[0].agent, 'qe-cover');
  assert.equal(matrix.include[0].role, 'coder');
  assert.equal(matrix.include[0].event_payload.pull_request.number, 42);
});

test('recognizes the manual command without treating /fs-qe as QE cover', () => {
  assert.equal(qe.isManualCommand('/qe-cover'), true);
  assert.equal(qe.isManualCommand('/qe-cover please'), true);
  assert.equal(qe.isManualCommand('/qe-cover-now'), false);
  assert.equal(qe.isManualCommand('/fs-qe'), false);
});

test('result markers record an opened stacked PR', () => {
  const marker = qe.resultMarker({ headSha: SHA, outcome: 'opened', qe: 99 });
  assert.deepEqual(qe.openedQeNumbers([{ body: `note\n${marker}\n` }]), [99]);
  assert.equal(
    qe.hasMarker([{ body: qe.dispatchMarker(SHA) }], qe.dispatchMarker(SHA)),
    true,
  );
});

test('applyE2eFiles stays inside the overlay workspace', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qe-overlay-'));
  fs.mkdirSync(path.join(root, 'workspaces/boost/e2e-tests'), {
    recursive: true,
  });
  const applied = qe.applyE2eFiles(
    'boost',
    [
      {
        path: 'workspaces/boost/e2e-tests/tests/specs/filter.spec.ts',
        contents: 'test("filters", () => {});\n',
      },
    ],
    root,
  );
  assert.equal(applied.applied, true);
  assert.match(
    fs.readFileSync(
      path.join(root, 'workspaces/boost/e2e-tests/tests/specs/filter.spec.ts'),
      'utf8',
    ),
    /filters/,
  );
  assert.throws(() =>
    qe.assertSafeE2ePath(
      'boost',
      'workspaces/boost/e2e-tests/../../scorecard/e2e-tests/x.spec.ts',
    ),
  );
  assert.deepEqual(qe.applyE2eFiles('missing', [], root), {
    applied: false,
    reason: 'no-overlay-workspace',
  });
  fs.rmSync(root, { recursive: true, force: true });
});

test('prepare dispatches one workspace and skips a second pass for the same head', async () => {
  const comments = [];
  const outputs = {};
  const github = fakeGithub({
    pr: prFixture(),
    files: ['workspaces/scorecard/src/widget.ts'],
    comments,
  });
  const core = fakeCore(outputs);
  await qe.prepareQeCover({
    github,
    context: {
      eventName: 'pull_request',
      repo: { owner: 'redhat-developer', repo: 'rhdh-plugins' },
      payload: { pull_request: { number: 42 } },
    },
    core,
  });
  const matrix = JSON.parse(outputs.matrix);
  assert.equal(
    matrix.include[0].event_payload._fullsend_qe.workspace,
    'scorecard',
  );
  assert.equal(comments.length, 1);

  outputs.matrix = qe.EMPTY_MATRIX;
  await qe.prepareQeCover({
    github,
    context: {
      eventName: 'pull_request',
      repo: { owner: 'redhat-developer', repo: 'rhdh-plugins' },
      payload: { pull_request: { number: 42 } },
    },
    core,
  });
  assert.equal(outputs.matrix, qe.EMPTY_MATRIX);
  assert.equal(comments.length, 1);
});

test('prepare skips forks, kill switch, dependency bots, and open stacked PRs', async () => {
  const cases = [
    {
      name: 'fork',
      pr: prFixture({
        head: {
          sha: SHA,
          ref: 'feature',
          repo: { full_name: 'someone/fork' },
        },
      }),
    },
    {
      name: 'kill switch',
      pr: prFixture({ labels: [{ name: 'fullsend-no-qe' }] }),
    },
    {
      name: 'renovate',
      pr: prFixture({ user: { login: 'renovate[bot]' } }),
    },
  ];
  for (const item of cases) {
    const outputs = {};
    await qe.prepareQeCover({
      github: fakeGithub({
        pr: item.pr,
        files: ['workspaces/boost/src/a.ts'],
        comments: [],
      }),
      context: {
        eventName: 'pull_request',
        repo: { owner: 'redhat-developer', repo: 'rhdh-plugins' },
        payload: { pull_request: { number: 42 } },
      },
      core: fakeCore(outputs),
    });
    assert.equal(outputs.matrix, qe.EMPTY_MATRIX, item.name);
  }

  const comments = [
    {
      body: qe.resultMarker({ headSha: OTHER_SHA, outcome: 'opened', qe: 77 }),
    },
  ];
  const outputs = {};
  const github = fakeGithub({
    pr: prFixture(),
    files: ['workspaces/boost/src/a.ts'],
    comments,
    pulls: { 77: { number: 77, state: 'open' } },
  });
  await qe.prepareQeCover({
    github,
    context: {
      eventName: 'pull_request',
      repo: { owner: 'redhat-developer', repo: 'rhdh-plugins' },
      payload: { pull_request: { number: 42 } },
    },
    core: fakeCore(outputs),
  });
  assert.equal(outputs.matrix, qe.EMPTY_MATRIX);
});

test('a manual request ignores the dispatch marker and still requires write access', async () => {
  const comments = [{ body: qe.dispatchMarker(SHA) }];
  const outputs = {};
  const github = fakeGithub({
    pr: prFixture(),
    files: ['workspaces/homepage/src/page.ts'],
    comments,
    permission: 'write',
  });
  await qe.prepareQeCover({
    github,
    context: {
      eventName: 'issue_comment',
      repo: { owner: 'redhat-developer', repo: 'rhdh-plugins' },
      payload: {
        issue: { number: 42 },
        comment: { body: '/qe-cover', user: { login: 'qe' } },
      },
    },
    core: fakeCore(outputs),
  });
  assert.equal(
    JSON.parse(outputs.matrix).include[0].event_payload._fullsend_qe.workspace,
    'homepage',
  );

  const denied = {};
  await qe.prepareQeCover({
    github: fakeGithub({
      pr: prFixture(),
      files: ['workspaces/homepage/src/page.ts'],
      comments: [],
      permission: 'read',
    }),
    context: {
      eventName: 'issue_comment',
      repo: { owner: 'redhat-developer', repo: 'rhdh-plugins' },
      payload: {
        issue: { number: 42 },
        comment: { body: '/qe-cover', user: { login: 'reader' } },
      },
    },
    core: fakeCore(denied),
  });
  assert.equal(denied.matrix, qe.EMPTY_MATRIX);
});

test('the diff guard accepts one test commit and rejects product code', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'qe-diff-'));
  const script = path.resolve(
    __dirname,
    '../../.fullsend/rhdh/scripts/check-qe-cover-diff.sh',
  );
  execFileSync('git', ['init', '-b', 'main'], { cwd: repo });
  execFileSync('git', ['config', 'user.email', 'dev@example.com'], {
    cwd: repo,
  });
  execFileSync('git', ['config', 'user.name', 'Dev'], { cwd: repo });
  fs.mkdirSync(path.join(repo, 'workspaces/boost/src'), { recursive: true });
  fs.writeFileSync(
    path.join(repo, 'workspaces/boost/src/filter.ts'),
    'export const n = 1;\n',
  );
  execFileSync('git', ['add', 'workspaces/boost/src/filter.ts'], { cwd: repo });
  execFileSync('git', ['commit', '-m', 'feat: filter'], { cwd: repo });
  const base = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: repo,
    encoding: 'utf8',
  }).trim();

  fs.writeFileSync(
    path.join(repo, 'workspaces/boost/src/filter.test.ts'),
    'test("n", () => { expect(1).toBe(1); });\n',
  );
  execFileSync('git', ['add', 'workspaces/boost/src/filter.test.ts'], {
    cwd: repo,
  });
  execFileSync('git', ['commit', '-m', 'test(qe): cover #42'], { cwd: repo });
  const accepted = execFileSync('bash', [script, repo, base, 'boost', '42'], {
    encoding: 'utf8',
  });
  assert.deepEqual(JSON.parse(accepted).files, [
    'workspaces/boost/src/filter.test.ts',
  ]);

  execFileSync('git', ['checkout', '-b', 'product', base], {
    cwd: repo,
    stdio: 'ignore',
  });
  fs.writeFileSync(
    path.join(repo, 'workspaces/boost/src/filter.ts'),
    'export const n = 2;\n',
  );
  execFileSync('git', ['add', 'workspaces/boost/src/filter.ts'], { cwd: repo });
  execFileSync('git', ['commit', '-m', 'test(qe): cover #42'], { cwd: repo });
  let stderr = '';
  assert.throws(() => {
    try {
      execFileSync('bash', [script, repo, base, 'boost', '42'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      stderr = String(error.stderr || '');
      throw error;
    }
  });
  assert.match(stderr, /not a test file/);
  fs.rmSync(repo, { recursive: true, force: true });
});

function prFixture(overrides = {}) {
  return {
    number: 42,
    html_url: 'https://github.com/redhat-developer/rhdh-plugins/pull/42',
    state: 'open',
    draft: false,
    title: 'Add a widget',
    user: { login: 'dev' },
    head: {
      sha: SHA,
      ref: 'feature',
      repo: { full_name: 'redhat-developer/rhdh-plugins' },
    },
    base: {
      sha: OTHER_SHA,
      ref: 'main',
      repo: { full_name: 'redhat-developer/rhdh-plugins' },
    },
    labels: [],
    ...overrides,
  };
}

function fakeCore(outputs) {
  return {
    setOutput: (key, value) => {
      outputs[key] = value;
    },
    notice: () => {},
    summary: { addRaw: () => ({ write: async () => {} }) },
  };
}

function fakeGithub({ pr, files, comments, pulls = {}, permission = 'write' }) {
  return {
    paginate: async (method, params) => (await method(params)).data,
    rest: {
      pulls: {
        async get({ pull_number: number }) {
          if (number === pr.number) return { data: pr };
          if (!pulls[number]) {
            const error = new Error('missing');
            error.status = 404;
            throw error;
          }
          return { data: pulls[number] };
        },
        async listFiles() {
          return { data: files.map(filename => ({ filename })) };
        },
      },
      issues: {
        async listComments() {
          return { data: comments };
        },
        async createComment({ body }) {
          comments.push({ body });
          return { data: { id: comments.length } };
        },
      },
      repos: {
        async getCollaboratorPermissionLevel() {
          return { data: { permission } };
        },
      },
    },
  };
}
