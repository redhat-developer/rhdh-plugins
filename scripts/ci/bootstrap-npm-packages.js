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

import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  artifactName,
  bootstrapVersion,
  packedManifest,
  integrity,
  REPOSITORY,
  BOOTSTRAP_TAG,
} from './prepare-npm-bootstrap.js';

const WORKFLOW = 'prepare-npm-bootstrap.yml';
const WORKFLOW_NAME = 'Prepare npm bootstrap packages';

// A publishing terminal must explicitly select its installed tools. Never
// resolve gh or npm through PATH while handling a reviewed artifact.
export function selectedTool(variable) {
  const executable = process.env[variable];
  if (!executable || !path.isAbsolute(executable))
    throw new Error(
      `${variable} must be an absolute path to the trusted executable`,
    );
  const resolved = fs.realpathSync(executable);
  fs.accessSync(resolved, fs.constants.X_OK);
  if (!fs.statSync(resolved).isFile())
    throw new Error(`${variable} must point to a regular executable`);
  if (variable === 'RHDH_NPM_BIN' && !resolved.endsWith('/npm-cli.js'))
    throw new Error('RHDH_NPM_BIN must point to npm-cli.js');
  return resolved;
}

export function options(argv) {
  const args = { apply: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--apply' && !args.apply) args.apply = true;
    else if (argv[i] === '--run-id' && argv[i + 1] && !args.runId)
      args.runId = argv[++i];
    else if (argv[i] === '--workspace' && argv[i + 1] && !args.workspace)
      args.workspace = argv[++i];
    else if (argv[i] === '--artifact-dir' && argv[i + 1] && !args.artifactDir)
      args.artifactDir = argv[++i];
    else throw new Error(`Unknown, repeated, or incomplete option: ${argv[i]}`);
  }
  if (
    !/^[a-z][a-z0-9-]*$/.test(args.workspace || '') ||
    Boolean(args.runId) === Boolean(args.artifactDir) ||
    (args.runId && !/^[1-9]\d*$/.test(args.runId))
  )
    throw new Error(
      'Required: --workspace and exactly one of numeric --run-id or --artifact-dir',
    );
  if (args.apply && args.artifactDir)
    throw new Error(
      '--apply requires a verified GitHub Actions run; local artifacts are preview-only',
    );
  return args;
}

export function validateRun(run, workflow) {
  if (
    run.repository?.full_name !== REPOSITORY ||
    run.workflow_id !== workflow.id ||
    run.name !== WORKFLOW_NAME ||
    run.event !== 'workflow_dispatch' ||
    run.head_branch !== 'main' ||
    run.conclusion !== 'success'
  )
    throw new Error(
      'Run must be a successful main-branch bootstrap dispatch in the expected repository',
    );
}

export function validateSource(manifest, pr) {
  if (
    pr.number !== manifest.sourcePr ||
    pr.user?.login !== 'rhdh-bot' ||
    pr.base?.ref !== 'main' ||
    pr.base?.repo?.full_name !== REPOSITORY ||
    pr.head?.repo?.full_name !== REPOSITORY ||
    pr.head?.ref !== `changesets-release/${manifest.workspace}/main` ||
    pr.title !== `Version Packages (${manifest.workspace})`
  )
    throw new Error(
      'Bootstrap source no longer matches the bot Version Packages PR',
    );
  if (
    manifest.sourceKind === 'open' &&
    (pr.state !== 'open' || pr.head.sha !== manifest.sourceSha)
  )
    throw new Error(
      'Version Packages PR changed or merged; prepare a new artifact',
    );
  if (
    manifest.sourceKind === 'merged' &&
    (!pr.merged_at || pr.merge_commit_sha !== manifest.sourceSha)
  )
    throw new Error(
      'Merged Version Packages commit no longer matches the artifact',
    );
}

export function verifyArtifact(directory, manifest, workspace) {
  if (
    manifest.schemaVersion !== 1 ||
    manifest.repository !== REPOSITORY ||
    manifest.workspace !== workspace ||
    manifest.tag !== BOOTSTRAP_TAG ||
    !/^[0-9a-f]{40}$/.test(manifest.sourceSha || '') ||
    !Number.isSafeInteger(manifest.sourcePr) ||
    manifest.sourcePr < 1 ||
    !['open', 'merged'].includes(manifest.sourceKind) ||
    !Array.isArray(manifest.packages) ||
    !manifest.packages.length
  )
    throw new Error('Unrecognized bootstrap manifest');
  const seen = new Set();
  const files = new Set(['manifest.json']);
  for (const pkg of manifest.packages) {
    const filename = artifactName(pkg.name);
    if (
      seen.has(pkg.name) ||
      pkg.filename !== filename ||
      pkg.version !== bootstrapVersion(pkg.originalVersion) ||
      !/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(pkg.integrity)
    )
      throw new Error(`Invalid or duplicate bootstrap package: ${pkg.name}`);
    seen.add(pkg.name);
    files.add(filename);
    const archive = path.join(directory, filename);
    if (!fs.lstatSync(archive).isFile())
      throw new Error(`Not a regular tarball: ${filename}`);
    const packed = packedManifest(archive);
    if (
      packed.name !== pkg.name ||
      packed.version !== pkg.version ||
      integrity(archive) !== pkg.integrity ||
      JSON.stringify(packed.dependencies || {}) !==
        JSON.stringify(pkg.dependencies)
    )
      throw new Error(
        `Bootstrap artifact changed or has mismatched contents: ${filename}`,
      );
    for (const range of Object.values(packed.dependencies || {}))
      if (range.startsWith('workspace:'))
        throw new Error(`Unresolved workspace dependency: ${filename}`);
  }
  if (fs.readdirSync(directory).some(filename => !files.has(filename)))
    throw new Error('Unexpected file in bootstrap artifact');
  return manifest.packages;
}

export async function registryStatus(pkg, request = fetch) {
  const response = await request(
    `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}`,
    {
      signal: AbortSignal.timeout(15000),
    },
  );
  if (response.status === 404) return 'NEW';
  if (!response.ok)
    throw new Error(`npm registry returned ${response.status} for ${pkg.name}`);
  const metadata = await response.json();
  if (
    metadata.versions?.[pkg.version]?.dist?.integrity === pkg.integrity &&
    metadata['dist-tags']?.[BOOTSTRAP_TAG] === pkg.version
  )
    return 'ALREADY_PUBLISHED';
  throw new Error(
    `${pkg.name} exists but does not match the reviewed bootstrap; inspect manually`,
  );
}

function ghJson(endpoint) {
  return JSON.parse(
    execFileSync(
      selectedTool('RHDH_GH_BIN'),
      ['api', `repos/${REPOSITORY}/${endpoint}`],
      {
        encoding: 'utf8',
      },
    ),
  );
}

function previewPackages(directory, packages, status) {
  for (let i = 0; i < packages.length; i++) {
    const pkg = packages[i];
    console.log(`${status[i]} ${pkg.name}@${pkg.version} ${pkg.integrity}`);
    for (const [name, range] of Object.entries(pkg.dependencies))
      if (name.startsWith('@red-hat-developer-hub/'))
        console.log(`  dependency ${name}@${range}`);
  }
  packages
    .filter((_, index) => status[index] === 'NEW')
    .forEach(pkg => {
      execFileSync(
        process.execPath,
        [
          selectedTool('RHDH_NPM_BIN'),
          'publish',
          path.join(directory, pkg.filename),
          '--dry-run',
          '--tag',
          BOOTSTRAP_TAG,
          '--access',
          'public',
          '--ignore-scripts',
        ],
        { stdio: 'inherit' },
      );
    });
}

async function publishNewPackages(directory, packages, status, index = 0) {
  if (index >= packages.length) return;
  const pkg = packages[index];
  if (status[index] !== 'ALREADY_PUBLISHED') {
    if ((await registryStatus(pkg)) !== 'NEW')
      throw new Error(`Registry changed before publishing ${pkg.name}`);
    execFileSync(
      process.execPath,
      [
        selectedTool('RHDH_NPM_BIN'),
        'publish',
        path.join(directory, pkg.filename),
        '--tag',
        BOOTSTRAP_TAG,
        '--access',
        'public',
        '--ignore-scripts',
      ],
      { stdio: 'inherit' },
    );
    console.log(`PUBLISHED ${pkg.name}@${pkg.version}`);
  }
  await publishNewPackages(directory, packages, status, index + 1);
}

export async function main(argv = process.argv.slice(2)) {
  const { apply, runId, workspace, artifactDir } = options(argv);
  if (apply && (!process.stdin.isTTY || !process.stdout.isTTY))
    throw new Error(
      '--apply requires an interactive terminal for confirmation and npm authentication',
    );
  const directory = artifactDir
    ? path.resolve(artifactDir)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'rhdh-npm-bootstrap-'));
  try {
    if (!artifactDir) {
      const workflow = ghJson(`actions/workflows/${WORKFLOW}`);
      const run = ghJson(`actions/runs/${runId}`);
      validateRun(run, workflow);
      execFileSync(
        selectedTool('RHDH_GH_BIN'),
        [
          'run',
          'download',
          runId,
          '--repo',
          REPOSITORY,
          '--name',
          `npm-bootstrap-${workspace}`,
          '--dir',
          directory,
        ],
        { stdio: 'pipe' },
      );
    }
    const manifest = JSON.parse(
      fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'),
    );
    const packages = verifyArtifact(directory, manifest, workspace);
    validateSource(manifest, ghJson(`pulls/${manifest.sourcePr}`));
    const status = await Promise.all(packages.map(pkg => registryStatus(pkg)));
    const sourceLabel = artifactDir ? 'LOCAL PREVIEW ONLY' : `run ${runId}`;
    console.log(
      `Approved source ${manifest.sourceSha} (PR #${manifest.sourcePr}); tag ${BOOTSTRAP_TAG}; ${sourceLabel}`,
    );
    previewPackages(directory, packages, status);
    if (!apply) {
      console.log(
        'PREVIEW ONLY: no npm publish. Log in with npm before --apply.',
      );
      return;
    }
    const count = status.filter(value => value === 'NEW').length;
    if (!count) {
      console.log(
        'All packages already match this artifact; nothing to publish.',
      );
      return;
    }
    const terminal = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    let answer;
    try {
      answer = await terminal.question(
        `Type PUBLISH ${count} to publish these public prereleases: `,
      );
    } finally {
      terminal.close();
    }
    if (answer.trim() !== `PUBLISH ${count}`)
      throw new Error('Cancelled; no packages published');
    await publishNewPackages(directory, packages, status);
    console.log(
      'Wait to configure trusted publishing until the stable CI release is ready; then publish it within two days.',
    );
  } finally {
    if (!artifactDir) fs.rmSync(directory, { recursive: true, force: true });
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
