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
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GIT = '/usr/bin/git';
const TAR = '/usr/bin/tar';

// Run the Yarn release shipped with the trusted bootstrap tools, not a
// PATH-resolved executable from the source checkout being prepared.
export function trustedYarn() {
  const toolsRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../..',
  );
  const config = fs.readFileSync(path.join(toolsRoot, '.yarnrc.yml'), 'utf8');
  const release =
    /^yarnPath:\s*(\.yarn\/releases\/yarn-[\w.-]+\.cjs)\s*$/m.exec(config)?.[1];
  if (!release) throw new Error('Trusted checkout has no pinned Yarn release');
  return path.join(toolsRoot, release);
}

// Self-contained: the local npm trust setup/cleanup scripts are not shipped to CI.
export function packageInventory(root, workspace) {
  const tracked = execFileSync(
    GIT,
    [
      '-C',
      root,
      'ls-files',
      '-z',
      '--',
      `workspaces/${workspace}/package.json`,
      `workspaces/${workspace}/plugins/*/package.json`,
      `workspaces/${workspace}/packages/*/package.json`,
    ],
    { encoding: 'utf8' },
  );
  const packages = [];
  const names = new Set();
  for (const file of tracked.split('\0').filter(Boolean)) {
    if (
      !/^workspaces\/[^/]+\/(?:package\.json|(?:plugins|packages)\/[^/]+\/package\.json)$/.test(
        file,
      )
    )
      continue;
    const manifest = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    if (manifest.private || !manifest.name) continue;
    if (names.has(manifest.name))
      throw new Error(`Duplicate package name: ${manifest.name}`);
    names.add(manifest.name);
    packages.push({ name: manifest.name, file, manifest });
  }
  if (!packages.length)
    throw new Error(`No tracked public packages in workspace ${workspace}`);
  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

export async function registryAvailability(packages, request = fetch) {
  const available = [];
  const unpublished = [];
  async function checkBatch(index) {
    if (index >= packages.length) return;
    await Promise.all(
      packages.slice(index, index + 6).map(async pkg => {
        const response = await request(
          `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}`,
          { method: 'HEAD', signal: AbortSignal.timeout(15000) },
        );
        if (response.status === 404) unpublished.push(pkg);
        else if (response.ok) available.push(pkg);
        else
          throw new Error(
            `npm registry returned ${response.status} for ${pkg.name}`,
          );
      }),
    );
    await checkBatch(index + 6);
  }
  await checkBatch(0);
  return { available, unpublished };
}

export const REPOSITORY = 'redhat-developer/rhdh-plugins';
export const BOOTSTRAP_TAG = 'bootstrap';

export function bootstrapVersion(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw new Error(
      `Bootstrap requires a stable planned release version, got ${version}`,
    );
  return `${version}-bootstrap.0`;
}

export function artifactName(name) {
  if (!/^@red-hat-developer-hub\/[a-z0-9][a-z0-9-]*$/.test(name))
    throw new Error(`Unexpected public package name: ${name}`);
  return `${name.split('/')[1]}.tgz`;
}

export function publishOrder(packages) {
  const byName = new Map(packages.map(pkg => [pkg.name, pkg]));
  const state = new Map();
  const ordered = [];
  function visit(pkg) {
    if (state.get(pkg.name) === 'visiting')
      throw new Error(`Circular bootstrap dependency: ${pkg.name}`);
    if (state.get(pkg.name) === 'done') return;
    state.set(pkg.name, 'visiting');
    for (const name of Object.keys(pkg.manifest.dependencies || {}).sort(
      (a, b) => a.localeCompare(b),
    ))
      if (byName.has(name)) visit(byName.get(name));
    state.set(pkg.name, 'done');
    ordered.push(pkg);
  }
  for (const pkg of [...packages].sort((a, b) => a.name.localeCompare(b.name)))
    visit(pkg);
  return ordered;
}

export function packedManifest(archive) {
  return JSON.parse(
    execFileSync(TAR, ['-xOzf', archive, 'package/package.json'], {
      encoding: 'utf8',
    }),
  );
}

export function integrity(archive) {
  return `sha512-${createHash('sha512').update(fs.readFileSync(archive)).digest('base64')}`;
}

export function options(argv) {
  const args = {};
  for (let i = 0; i < argv.length; ) {
    if (argv[i] === '--local' && !args.local) {
      args.local = true;
      i++;
      continue;
    }
    if (
      ![
        '--root',
        '--out',
        '--workspace',
        '--sha',
        '--pr',
        '--source-kind',
      ].includes(argv[i]) ||
      !argv[i + 1] ||
      args[argv[i].slice(2)]
    )
      throw new Error(`Unknown, repeated, or incomplete option: ${argv[i]}`);
    args[argv[i].slice(2)] = argv[i + 1];
    i += 2;
  }
  if (
    !args.root ||
    !args.out ||
    !args.workspace ||
    !args.sha ||
    !/^[a-z][a-z0-9-]*$/.test(args.workspace) ||
    !/^[\da-f]{40}$/.test(args.sha) ||
    !/^[1-9]\d*$/.test(args.pr || '') ||
    !['open', 'merged'].includes(args['source-kind'])
  )
    throw new Error(
      'Required: --root --out --workspace --sha --pr --source-kind (open|merged)',
    );
  return args;
}

function validateCheckout(args, root, out, environment) {
  // Changes package manifests: CI uses an ephemeral checkout; local preparation
  // requires a clean linked worktree so the primary checkout is safe.
  if (out === root || out.startsWith(`${root}${path.sep}`))
    throw new Error('Artifact output must be outside the source checkout');
  if (environment.GITHUB_ACTIONS === 'true') {
    if (args.local)
      throw new Error('--local is only for a non-CI disposable worktree');
  } else if (!args.local) {
    throw new Error(
      'Local preparation requires --local and a clean linked Git worktree',
    );
  } else {
    const gitFile = path.join(root, '.git');
    if (!fs.existsSync(gitFile) || !fs.lstatSync(gitFile).isFile())
      throw new Error(
        '--local requires a linked Git worktree, not the primary checkout',
      );
    if (
      execFileSync(
        GIT,
        ['-C', root, 'status', '--porcelain', '--untracked-files=no'],
        { encoding: 'utf8' },
      ).trim()
    )
      throw new Error('--local requires a clean tracked source checkout');
  }
  if (
    execFileSync(GIT, ['-C', root, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim() !== args.sha
  )
    throw new Error('Checkout does not match approved source commit');
}

function planPackages(root, unpublished) {
  return publishOrder(
    unpublished.map(pkg => {
      artifactName(pkg.name);
      if (pkg.manifest.publishConfig?.access !== 'public')
        throw new Error(
          `Unpublished package must explicitly declare public access: ${pkg.name}`,
        );
      const originalVersion = pkg.manifest.version;
      return {
        name: pkg.name,
        filename: path.join(root, pkg.file),
        manifest: pkg.manifest,
        originalVersion,
        version: bootstrapVersion(originalVersion),
      };
    }),
  );
}

function packPackage(pkg, planned, workspace, out, yarn) {
  const filename = artifactName(pkg.name);
  const archive = path.join(out, filename);
  execFileSync(
    process.execPath,
    [yarn, 'workspace', pkg.name, 'pack', '--out', archive],
    { cwd: workspace, stdio: 'inherit' },
  );
  const packed = packedManifest(archive);
  if (packed.name !== pkg.name || packed.version !== pkg.version)
    throw new Error(
      `Packed name/version differs from approved source: ${pkg.name}`,
    );
  for (const [name, range] of Object.entries(packed.dependencies || {}))
    if (range.startsWith('workspace:'))
      throw new Error(
        `Unresolved workspace dependency: ${pkg.name} -> ${name}`,
      );
  for (const dependency of planned)
    if (
      pkg.manifest.dependencies?.[dependency.name] &&
      !packed.dependencies?.[dependency.name]?.includes(dependency.version)
    )
      throw new Error(
        `Packed dependency does not use bootstrap version: ${pkg.name} -> ${dependency.name}`,
      );
  return {
    name: pkg.name,
    originalVersion: pkg.originalVersion,
    version: pkg.version,
    filename,
    integrity: integrity(archive),
    dependencies: packed.dependencies || {},
  };
}

export async function main(
  argv = process.argv.slice(2),
  request = fetch,
  environment = process.env,
) {
  const args = options(argv);
  const root = path.resolve(args.root);
  const workspace = path.join(root, 'workspaces', args.workspace);
  const out = path.resolve(args.out);
  validateCheckout(args, root, out, environment);
  const { available, unpublished } = await registryAvailability(
    packageInventory(root, args.workspace),
    request,
  );
  if (!unpublished.length)
    throw new Error('No unpublished public packages in this workspace');
  const planned = planPackages(root, unpublished);
  // Check once more before modifying the temporary checkout; any registry
  // error or competing first publication stops the entire batch.
  await Promise.all(
    planned.map(async pkg => {
      const response = await request(
        `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}`,
        { method: 'HEAD', signal: AbortSignal.timeout(15000) },
      );
      if (response.status !== 404)
        throw new Error(
          `Package appeared on npm: ${pkg.name} (${response.status})`,
        );
    }),
  );
  fs.mkdirSync(out, { recursive: true });
  for (const pkg of planned)
    fs.writeFileSync(
      pkg.filename,
      `${JSON.stringify({ ...pkg.manifest, version: pkg.version }, null, 2)}\n`,
    );
  const yarn = trustedYarn();
  const env = { ...process.env, YARN_ENABLE_SCRIPTS: 'false' };
  execFileSync(process.execPath, [yarn, 'install'], {
    cwd: workspace,
    env,
    stdio: 'inherit',
  });
  execFileSync(process.execPath, [yarn, 'tsc:full'], {
    cwd: workspace,
    stdio: 'inherit',
  });
  execFileSync(process.execPath, [yarn, 'build:all'], {
    cwd: workspace,
    stdio: 'inherit',
  });
  const entries = planned.map(pkg =>
    packPackage(pkg, planned, workspace, out, yarn),
  );
  fs.writeFileSync(
    path.join(out, 'manifest.json'),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        repository: REPOSITORY,
        workspace: args.workspace,
        sourceSha: args.sha,
        sourcePr: Number(args.pr),
        sourceKind: args['source-kind'],
        tag: BOOTSTRAP_TAG,
        packages: entries,
      },
      null,
      2,
    )}\n`,
  );
  console.log(
    `Prepared ${entries.length} bootstrap tarballs; ${available.length} existing packages excluded. No npm publish performed.`,
  );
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
