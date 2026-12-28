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

const fs = require('node:fs');
const path = require('node:path');

// Keep this list aligned with the paths filter in
// .github/workflows/fullsend.yaml and fullsend-qe-cover.yml.
const ENROLLED_WORKSPACES = [
  'adoption-insights',
  'ai-integrations',
  'app-defaults',
  'boost',
  'bulk-import',
  'global-header',
  'homepage',
  'intelligent-assistant',
  'orchestrator',
  'quickstart',
  'scorecard',
];

const OVERLAY_REPO = 'redhat-developer/rhdh-plugin-export-overlays';
const EMPTY_MATRIX = JSON.stringify({ include: [] });
const SKIP_AUTHORS = new Set([
  'renovate[bot]',
  'dependabot[bot]',
  'github-actions[bot]',
]);

const enrolled = new Set(ENROLLED_WORKSPACES);

function isManualCommand(body) {
  return /^\/qe-cover(?:\s|$)/.test(String(body || ''));
}

function qeBranch(prNumber, headSha) {
  if (!Number.isInteger(prNumber) || prNumber < 1) {
    throw new Error('QE branch requires a pull request number');
  }
  if (!/^[0-9a-f]{40}$/.test(String(headSha || ''))) {
    throw new Error('QE branch requires a 40-character head SHA');
  }
  return `qe/${prNumber}-${headSha.slice(0, 12)}`;
}

function commitSubject(prNumber) {
  if (!Number.isInteger(prNumber) || prNumber < 1) {
    throw new Error('commit subject requires a pull request number');
  }
  return `test(qe): cover #${prNumber}`;
}

function dispatchMarker(headSha) {
  return `<!-- fullsend:qe-cover head=${headSha} -->`;
}

function skipMarker(headSha, reason) {
  if (!/^[a-z0-9-]+$/.test(String(reason || ''))) {
    throw new Error('skip reason must be a short token');
  }
  return `<!-- fullsend:qe-cover-skip head=${headSha} reason=${reason} -->`;
}

function resultMarker({ headSha, outcome, qe }) {
  if (!/^[0-9a-f]{40}$/.test(String(headSha || ''))) {
    throw new Error('result marker requires a head SHA');
  }
  if (!['opened', 'covered', 'blocked', 'stale', 'skipped'].includes(outcome)) {
    throw new Error('unknown QE result outcome');
  }
  if (outcome === 'opened') {
    if (!Number.isInteger(qe) || qe < 1) {
      throw new Error('opened result requires a QE pull request number');
    }
    return `<!-- fullsend:qe-cover-result head=${headSha} outcome=opened qe=${qe} -->`;
  }
  return `<!-- fullsend:qe-cover-result head=${headSha} outcome=${outcome} -->`;
}

function commentBodies(comments) {
  return (comments || []).map(comment => String(comment?.body || ''));
}

function hasMarker(comments, marker) {
  return commentBodies(comments).some(body => body.includes(marker));
}

function openedQeNumbers(comments) {
  const ids = [];
  const re =
    /<!-- fullsend:qe-cover-result head=[0-9a-f]{40} outcome=opened qe=([1-9][0-9]*) -->/g;
  for (const body of commentBodies(comments)) {
    for (const match of body.matchAll(re)) ids.push(Number(match[1]));
  }
  return ids;
}

function isIgnoredWithinWorkspace(rest) {
  if (rest.startsWith('.changeset/')) return true;
  if (/(^|\/)__tests__\//.test(rest)) return true;
  if (/(^|\/)__snapshots__\//.test(rest)) return true;
  if (/(^|\/)e2e-tests\//.test(rest)) return true;
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(rest)) return true;
  if (/\.(md|mdx)$/.test(rest)) return true;
  if (rest === 'yarn.lock' || rest.endsWith('/yarn.lock')) return true;
  if (rest === 'catalog-info.yaml' || rest.endsWith('/catalog-info.yaml')) {
    return true;
  }
  if (/\.(png|jpe?g|gif|svg|webp)$/.test(rest)) return true;
  return false;
}

// Returns the enrolled workspace, 'outside' for product code in a workspace
// this pilot does not cover, or 'ignore' for docs, locks, and existing tests.
function classifyPath(file) {
  const match = /^workspaces\/([^/]+)\/(.*)$/.exec(String(file || ''));
  if (!match) return 'ignore';
  const [, workspace, rest] = match;
  if (isIgnoredWithinWorkspace(rest)) return 'ignore';
  if (!enrolled.has(workspace)) return 'outside';
  return workspace;
}

function selectWorkspace(files) {
  const found = new Set();
  let outside = false;
  for (const file of files || []) {
    const classified = classifyPath(file);
    if (classified === 'ignore') continue;
    if (classified === 'outside') {
      outside = true;
      continue;
    }
    found.add(classified);
  }
  if (outside) return { skip: 'mixed-unenrolled' };
  if (found.size === 0) return { skip: 'no-production-changes' };
  if (found.size > 1) {
    return { skip: 'multiple-workspaces', workspaces: [...found].sort() };
  }
  return { workspace: [...found][0] };
}

function productionFiles(files, workspace) {
  return (files || []).filter(file => classifyPath(file) === workspace);
}

const E2E_PATH =
  /^workspaces\/([a-z0-9][a-z0-9-]*)\/e2e-tests\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.spec\.ts$/;

function assertSafeE2ePath(workspace, filePath) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(String(workspace || ''))) {
    throw new Error('unsafe e2e workspace');
  }
  const match = E2E_PATH.exec(String(filePath || ''));
  if (!match || match[1] !== workspace) {
    throw new Error(`unsafe e2e path: ${filePath}`);
  }
  if (String(filePath).split('/').includes('..')) {
    throw new Error(`unsafe e2e path: ${filePath}`);
  }
  return filePath;
}

function assertE2eContents(contents) {
  if (
    typeof contents !== 'string' ||
    contents.length < 1 ||
    contents.length > 30000
  ) {
    throw new Error('e2e contents rejected');
  }
  if (
    contents.includes('\0') ||
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(contents)
  ) {
    throw new Error('e2e contents rejected');
  }
}

function applyE2eFiles(workspace, files, root) {
  const overlayRoot = path.resolve(root);
  const e2eRoot = path.join(overlayRoot, 'workspaces', workspace, 'e2e-tests');
  if (!fs.existsSync(e2eRoot) || !fs.statSync(e2eRoot).isDirectory()) {
    return { applied: false, reason: 'no-overlay-workspace' };
  }
  const written = [];
  for (const file of files || []) {
    assertSafeE2ePath(workspace, file.path);
    assertE2eContents(file.contents);
    const dest = path.resolve(overlayRoot, file.path);
    const fromRoot = path.relative(overlayRoot, dest);
    const fromE2e = path.relative(e2eRoot, dest);
    if (
      fromRoot.startsWith('..') ||
      path.isAbsolute(fromRoot) ||
      fromE2e.startsWith('..') ||
      path.isAbsolute(fromE2e)
    ) {
      throw new Error('e2e path escapes the overlay workspace');
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, file.contents);
    written.push(file.path);
  }
  return { applied: written.length > 0, files: written };
}

function buildEventPayload({ owner, repo, pr, commentId, workspace }) {
  const headSha = pr.head.sha;
  return {
    action: 'qe_cover',
    repository: { full_name: `${owner}/${repo}` },
    comment: { id: commentId },
    pull_request: {
      number: pr.number,
      html_url: pr.html_url,
      state: pr.state,
      user: { login: pr.user?.login },
      title: pr.title,
      head: {
        sha: headSha,
        ref: pr.head.ref,
        repo: { full_name: pr.head.repo?.full_name },
      },
      base: {
        sha: pr.base.sha,
        ref: pr.base.ref,
        repo: { full_name: pr.base.repo?.full_name },
      },
      labels: (pr.labels || []).map(label => ({ name: label.name })),
    },
    _normalized_event: {
      source: { system: 'github' },
      entity: { key: String(pr.number) },
    },
    _fullsend_qe: {
      version: 1,
      kind: 'qe-cover',
      head_sha: headSha,
      base_sha: pr.base.sha,
      workspace,
      pr_number: pr.number,
      overlay_repo: OVERLAY_REPO,
      commit_subject: commitSubject(pr.number),
      branch: qeBranch(pr.number, headSha),
    },
  };
}

function buildMatrix({ owner, repo, payload }) {
  return {
    include: [
      {
        agent: 'qe-cover',
        source_repo: `${owner}/${repo}`,
        role: 'coder',
        event_type: 'qe_cover',
        event_payload: payload,
        status_repo: `${owner}/${repo}`,
        status_number: String(payload.pull_request.number),
      },
    ],
  };
}

async function paginate(github, method, params) {
  if (typeof github.paginate === 'function') {
    return github.paginate(method, params);
  }
  const response = await method(params);
  return response.data;
}

function labelNames(pr) {
  return (pr.labels || []).map(label => label?.name).filter(Boolean);
}

function isFork(pr, owner, repo) {
  return pr.head?.repo?.full_name !== `${owner}/${repo}`;
}

async function activeQePull(github, owner, repo, comments) {
  for (const number of openedQeNumbers(comments)) {
    try {
      const existing = (
        await github.rest.pulls.get({ owner, repo, pull_number: number })
      ).data;
      if (existing.state === 'open') return existing;
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }
  return null;
}

async function canRunManual(github, context, pr) {
  const login = context.payload.comment?.user?.login;
  if (!login) return false;
  if (login === pr.user?.login) return true;
  try {
    const permission = await github.rest.repos.getCollaboratorPermissionLevel({
      ...context.repo,
      username: login,
    });
    return ['admin', 'maintain', 'write'].includes(permission.data.permission);
  } catch (error) {
    if (error.status === 404) return false;
    throw error;
  }
}

async function prepareQeCover({ github, context, core, env = process.env }) {
  const { owner, repo } = context.repo;
  core.setOutput('matrix', EMPTY_MATRIX);
  core.setOutput('pr_number', '');
  const eventName = context.eventName || context.payload?.event_name;
  const manual =
    eventName === 'workflow_dispatch' ||
    (eventName === 'issue_comment' &&
      isManualCommand(context.payload.comment?.body));
  if (eventName === 'issue_comment' && !manual) return;

  const prNumber = Number(
    context.payload.pull_request?.number ||
      context.payload.issue?.number ||
      env.QE_PR_NUMBER,
  );
  if (!Number.isInteger(prNumber) || prNumber < 1) return;

  const pr = (
    await github.rest.pulls.get({ owner, repo, pull_number: prNumber })
  ).data;
  core.setOutput('pr_number', String(pr.number));
  const headSha = pr.head?.sha || '';
  if (!/^[0-9a-f]{40}$/.test(headSha)) return;

  const comments = await paginate(github, github.rest.issues.listComments, {
    owner,
    repo,
    issue_number: pr.number,
    per_page: 100,
  });
  const notice = message => {
    core.notice(message);
  };

  if (pr.state !== 'open') {
    notice(`QE cover skipped because PR #${pr.number} is not open`);
    return;
  }
  if (isFork(pr, owner, repo)) {
    notice(`QE cover skipped because PR #${pr.number} is from a fork`);
    return;
  }
  if (labelNames(pr).includes('fullsend-no-qe')) {
    notice(
      `QE cover skipped because fullsend-no-qe is set on PR #${pr.number}`,
    );
    return;
  }
  if (String(pr.head.ref || '').startsWith('qe/')) {
    notice(`QE cover skipped because PR #${pr.number} is already a QE branch`);
    return;
  }
  if (!manual && (pr.draft || SKIP_AUTHORS.has(pr.user?.login))) {
    notice(`QE cover skipped for PR #${pr.number}`);
    return;
  }
  if (manual && eventName === 'issue_comment') {
    if (!(await canRunManual(github, context, pr))) {
      notice(
        `QE cover skipped because ${context.payload.comment.user.login} cannot request it`,
      );
      return;
    }
  }

  const active = await activeQePull(github, owner, repo, comments);
  if (active) {
    notice(
      `QE cover skipped because stacked PR #${active.number} is still open for #${pr.number}`,
    );
    return;
  }
  if (!manual && hasMarker(comments, dispatchMarker(headSha))) {
    notice(
      `QE cover already dispatched for PR #${pr.number} at ${headSha.slice(0, 12)}`,
    );
    return;
  }

  const changed = await paginate(github, github.rest.pulls.listFiles, {
    owner,
    repo,
    pull_number: pr.number,
    per_page: 100,
  });
  const names = changed.map(file => file.filename);
  const selected = selectWorkspace(names);
  if (selected.skip) {
    if (selected.skip !== 'no-production-changes') {
      const marker = skipMarker(headSha, selected.skip);
      if (!hasMarker(comments, marker)) {
        await github.rest.issues.createComment({
          owner,
          repo,
          issue_number: pr.number,
          body: `${marker}\nQE cover did not open a test PR for this head (${selected.skip}).`,
        });
      }
    }
    notice(`QE cover skipped for PR #${pr.number}: ${selected.skip}`);
    return;
  }

  const marker = dispatchMarker(headSha);
  const audit = await github.rest.issues.createComment({
    owner,
    repo,
    issue_number: pr.number,
    body: `${marker}\nDispatching QE cover for \`${selected.workspace}\` at \`${headSha.slice(0, 12)}\`.`,
  });
  const payload = buildEventPayload({
    owner,
    repo,
    pr,
    commentId: audit.data.id,
    workspace: selected.workspace,
  });
  core.setOutput(
    'matrix',
    JSON.stringify(buildMatrix({ owner, repo, payload })),
  );
  if (typeof core.summary?.addRaw === 'function') {
    await core.summary
      .addRaw(
        `Dispatched QE cover for PR #${pr.number} in \`${selected.workspace}\`.`,
      )
      .write();
  }
}

function writeContext(options) {
  const files = fs
    .readFileSync(options.filesFile, 'utf8')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
  const selected = selectWorkspace(files);
  if (selected.workspace !== options.workspace) {
    throw new Error(
      `pull request files no longer select workspace ${options.workspace}`,
    );
  }
  const context = {
    version: 1,
    kind: 'qe-cover',
    pr: {
      number: options.prNumber,
      head_sha: options.headSha,
      head_ref: options.headRef,
      base_sha: options.baseSha,
    },
    workspace: options.workspace,
    production_files: productionFiles(files, options.workspace),
    overlay: {
      repo: OVERLAY_REPO,
      archive: '/sandbox/workspace/overlay-e2e.tar',
      present: options.overlayPresent === true,
    },
    commit_subject: commitSubject(options.prNumber),
    branch: qeBranch(options.prNumber, options.headSha),
  };
  fs.mkdirSync(path.dirname(options.out), { recursive: true });
  fs.writeFileSync(options.out, `${JSON.stringify(context, null, 2)}\n`);
}

function readFlag(argv, name) {
  const index = argv.indexOf(name);
  if (index === -1 || index + 1 >= argv.length) {
    throw new Error(`missing ${name}`);
  }
  return argv[index + 1];
}

function main(argv) {
  const [command, ...rest] = argv;
  if (command === 'apply-e2e') {
    const [workspace, resultPath, root] = rest;
    const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
    if (result.workspace !== workspace) {
      throw new Error(
        'e2e result workspace does not match the dispatch workspace',
      );
    }
    if (!result.e2e?.required) {
      process.stdout.write('not-required\n');
      return;
    }
    const applied = applyE2eFiles(workspace, result.e2e.files, root);
    if (!applied.applied) {
      process.stdout.write(`${applied.reason || 'nothing-written'}\n`);
      process.exitCode = applied.reason === 'no-overlay-workspace' ? 2 : 1;
      return;
    }
    process.stdout.write('applied\n');
    return;
  }
  if (command === 'write-context') {
    writeContext({
      workspace: readFlag(rest, '--workspace'),
      prNumber: Number(readFlag(rest, '--pr')),
      headSha: readFlag(rest, '--head-sha'),
      headRef: readFlag(rest, '--head-ref'),
      baseSha: readFlag(rest, '--base-sha'),
      filesFile: readFlag(rest, '--files-file'),
      out: readFlag(rest, '--out'),
      overlayPresent: readFlag(rest, '--overlay-present') === 'true',
    });
    return;
  }
  throw new Error(`unknown command: ${command || '(none)'}`);
}

module.exports = {
  ENROLLED_WORKSPACES,
  OVERLAY_REPO,
  EMPTY_MATRIX,
  applyE2eFiles,
  assertSafeE2ePath,
  buildEventPayload,
  buildMatrix,
  classifyPath,
  commitSubject,
  dispatchMarker,
  hasMarker,
  isManualCommand,
  openedQeNumbers,
  prepareQeCover,
  productionFiles,
  qeBranch,
  resultMarker,
  selectWorkspace,
  skipMarker,
  writeContext,
};

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
}
