/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 */

import { isChildPath } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import YAML from 'yaml';
import type { Pair, ParsedNode, YAMLSeq } from 'yaml';
import {
  buildScmHostMap,
  normalizeRepoUrl,
  resolveScmProvider,
  ScmProviderName,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, posix } from 'node:path';

const execFileAsync = promisify(execFile);
type YamlDocument = Record<string, unknown>;

type FinalizedFile = {
  relativePath: string;
  content: string;
};

function relativePath(value: string, label: string): string {
  if (!value || value.startsWith('/') || value.includes('\\')) {
    throw new Error(`${label} must be a relative POSIX path`);
  }
  const normalized = posix.normalize(value);
  if (
    normalized === '.' ||
    normalized === '..' ||
    normalized.startsWith('../')
  ) {
    throw new Error(`${label} must not contain parent traversal`);
  }
  return normalized;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function singleEntry(
  document: YamlDocument,
  key: string,
  label: string,
): Record<string, unknown> {
  const entries = document[key];
  if (!Array.isArray(entries)) {
    throw new TypeError(`Invalid YAML structure: missing ${key}`);
  }
  if (entries.length !== 1 || !isRecord(entries[0])) {
    throw new Error(
      `${label} document must contain exactly one entry; found ${entries.length}`,
    );
  }
  return entries[0];
}

async function collectDraftFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async entry => {
      if (entry.isSymbolicLink()) {
        throw new Error(
          'AAP configuration draft must not contain symbolic links',
        );
      }
      const entryPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        return (await collectDraftFiles(entryPath)).map(child =>
          posix.join(entry.name, child),
        );
      }
      if (entry.isFile()) {
        return [entry.name];
      }
      throw new Error(
        `Unsupported AAP configuration draft entry: ${entry.name}`,
      );
    }),
  );
  return files
    .flat()
    .sort((file, otherFile) => file.localeCompare(otherFile, 'en-US'));
}

async function readYamlDocument(
  sourceRoot: string,
  filename: string,
): Promise<YamlDocument> {
  let content: string;
  try {
    content = await readFile(join(sourceRoot, filename), 'utf8');
  } catch {
    throw new Error(`Missing ${filename} in AAP configuration draft`);
  }
  let document: unknown;
  try {
    document = YAML.parse(content);
  } catch {
    throw new Error(`Invalid YAML in ${filename}`);
  }
  if (!isRecord(document)) {
    throw new Error(`${filename} must contain a YAML object`);
  }
  return document;
}

function projectRelativePath(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value || value.includes('\\')) {
    throw new Error(`AAP configuration ${label} must be a relative POSIX path`);
  }
  const normalized = posix.normalize(value);
  if (
    normalized === '.' ||
    normalized === '..' ||
    normalized.startsWith('/') ||
    normalized.startsWith('../')
  ) {
    throw new Error(`AAP configuration ${label} must not escape the project`);
  }
  return normalized;
}

function resourceIdentity(value: unknown): string | undefined {
  if (!YAML.isMap(value)) return undefined;
  const name = value.get('name');
  if (typeof name === 'string') return `name:${name}`;

  // Credential input sources do not have a name; their destination identity is
  // the target credential plus the field that supplies its value.
  const targetCredential = value.get('target_credential');
  if (typeof targetCredential === 'string') {
    const inputFieldName = value.get('input_field_name');
    return `target_credential:${targetCredential}:${
      typeof inputFieldName === 'string' ? inputFieldName : ''
    }`;
  }
  return undefined;
}

function preserveProjectScmCredential(
  existingEntry: unknown,
  generatedEntry: unknown,
): void {
  // Modules in the same migration share one AAP Project. Keep a scm credential
  // already stored in the destination when the new module draft omits it;
  // generated and user-provided credentials still take precedence.
  if (!YAML.isMap(existingEntry) || !YAML.isMap(generatedEntry)) return;
  if (
    generatedEntry.has('scm_credential') ||
    !existingEntry.has('scm_credential')
  ) {
    return;
  }
  generatedEntry.set('scm_credential', existingEntry.get('scm_credential'));
}

function mergeYamlSequence(
  existingValue: YAMLSeq<ParsedNode>,
  generatedValue: YAMLSeq<ParsedNode>,
  key: string,
): void {
  for (const generatedEntry of generatedValue.items) {
    const identity = resourceIdentity(generatedEntry);
    const existingIndex = identity
      ? existingValue.items.findIndex(
          candidate => resourceIdentity(candidate) === identity,
        )
      : -1;
    if (existingIndex < 0) {
      existingValue.items.push(generatedEntry);
      continue;
    }

    if (key === 'controller_projects') {
      preserveProjectScmCredential(
        existingValue.items[existingIndex],
        generatedEntry,
      );
    }
    existingValue.items[existingIndex] = generatedEntry;
  }
}

function mergeYamlDocuments(
  existingContent: string,
  generatedContent: string,
): string {
  const existingDocument = YAML.parseDocument(existingContent);
  const generatedDocument = YAML.parseDocument(generatedContent);
  if (existingDocument.errors.length || generatedDocument.errors.length) {
    throw new Error('Invalid YAML in AAP configuration destination');
  }
  if (existingDocument.contents === null) return generatedDocument.toString();
  if (!YAML.isMap<ParsedNode, ParsedNode | null>(existingDocument.contents)) {
    throw new TypeError(
      'AAP configuration destination must contain a YAML object',
    );
  }
  if (!YAML.isMap<ParsedNode, ParsedNode | null>(generatedDocument.contents)) {
    throw new TypeError(
      'Generated AAP configuration must contain a YAML object',
    );
  }

  const existingPairs: Pair<ParsedNode, ParsedNode | null>[] =
    existingDocument.contents.items;
  const generatedPairs: Pair<ParsedNode, ParsedNode | null>[] =
    generatedDocument.contents.items;

  for (const pair of generatedPairs) {
    const key = pair.key.toString();
    const existingPair = existingPairs.find(
      candidate => candidate.key.toString() === key,
    );
    if (!existingPair) {
      existingPairs.push(pair);
      continue;
    }

    if (
      YAML.isSeq<ParsedNode>(existingPair.value) &&
      YAML.isSeq<ParsedNode>(pair.value)
    ) {
      mergeYamlSequence(existingPair.value, pair.value, key);
    } else {
      existingPair.value = pair.value;
    }
  }
  return existingDocument.toString();
}

async function mergeDestinationYaml(
  destinationFile: string,
  generatedContent: string,
): Promise<string> {
  let existingContent: string;
  try {
    existingContent = await readFile(destinationFile, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return generatedContent;
    }
    throw error;
  }
  return mergeYamlDocuments(existingContent, generatedContent);
}

export async function finalizeDraft(
  sourceRoot: string,
  input: {
    projectDirName: string;
    inventory?: string | null;
    scmCredentialName?: string | null;
    executionEnvironmentName?: string | null;
  },
): Promise<{ files: FinalizedFile[]; sourcePaths: string[] }> {
  const files = await collectDraftFiles(sourceRoot);
  if (!files.length) {
    throw new Error('AAP configuration draft directory is empty');
  }

  const projects = await readYamlDocument(
    sourceRoot,
    'controller_projects.yml',
  );
  const inventories = await readYamlDocument(
    sourceRoot,
    'controller_inventories.yml',
  );
  const inventorySources = await readYamlDocument(
    sourceRoot,
    'controller_inventory_sources.yml',
  );
  const jobTemplates = await readYamlDocument(
    sourceRoot,
    'controller_job_templates.yml',
  );
  const project = singleEntry(projects, 'controller_projects', 'Project');
  const inventoryEntry = singleEntry(
    inventories,
    'controller_inventories',
    'Inventory',
  );
  const inventorySource = singleEntry(
    inventorySources,
    'controller_inventory_sources',
    'Inventory source',
  );
  const jobTemplate = singleEntry(
    jobTemplates,
    'controller_templates',
    'Job Template',
  );
  if (
    typeof project.name !== 'string' ||
    typeof jobTemplate.name !== 'string' ||
    jobTemplate.project !== project.name
  ) {
    throw new Error(
      'AAP configuration Project and Job Template entries do not reference the same project',
    );
  }
  if (inventorySource.source_project !== project.name) {
    throw new Error(
      'AAP configuration Inventory source does not reference the Project',
    );
  }
  if (inventorySource.inventory !== inventoryEntry.name) {
    throw new Error(
      'AAP configuration Inventory source does not reference the Inventory',
    );
  }

  const inventoryName = input.inventory?.trim();
  if (inventoryName) jobTemplate.inventory = inventoryName;

  const playbook = projectRelativePath(jobTemplate.playbook, 'playbook');
  const sourcePath = projectRelativePath(
    inventorySource.source_path,
    'inventory source path',
  );
  const finalPlaybookPath = posix.join(input.projectDirName, playbook);
  const finalInventorySourcePath = posix.join(input.projectDirName, sourcePath);
  jobTemplate.playbook = finalPlaybookPath;
  inventorySource.source_path = finalInventorySourcePath;

  const scmCredentialName = input.scmCredentialName?.trim();
  if (scmCredentialName) project.scm_credential = scmCredentialName;

  const executionEnvironmentName = input.executionEnvironmentName?.trim();
  if (executionEnvironmentName) {
    jobTemplate.execution_environment = executionEnvironmentName;
  }

  const finalizedFiles = await Promise.all(
    files.map(async draftFile => {
      let content = await readFile(join(sourceRoot, draftFile), 'utf8');
      if (draftFile === 'controller_projects.yml') {
        content = YAML.stringify(projects);
      } else if (draftFile === 'controller_inventory_sources.yml') {
        content = YAML.stringify(inventorySources);
      } else if (draftFile === 'controller_job_templates.yml') {
        content = YAML.stringify(jobTemplates);
      }
      return { relativePath: draftFile, content };
    }),
  );
  return {
    files: finalizedFiles,
    sourcePaths: [finalPlaybookPath, finalInventorySourcePath],
  };
}

function repositoryUrl(
  value: string,
  hostProviderMap: Map<string, ScmProviderName>,
): URL {
  let parsed: URL;
  try {
    parsed = new URL(normalizeRepoUrl(value));
  } catch {
    throw new Error('Repository URL must be a valid HTTPS URL');
  }
  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(
      'Repository URL must use HTTPS and must not contain credentials, query parameters, or fragments',
    );
  }
  resolveScmProvider(parsed.toString(), hostProviderMap);
  return parsed;
}

async function git(
  cwd: string,
  args: string[],
  token: string,
  username: string,
  askpass: string,
): Promise<string> {
  const result = await execFileAsync('git', args, {
    cwd,
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GIT_ASKPASS: askpass,
      GIT_USERNAME: username,
      GIT_TOKEN: token,
    },
    maxBuffer: 10 * 1024 * 1024,
  });
  return result.stdout.trim();
}

export type GitRunner = typeof git;

type GitCredentials = { username: string; password: string };

function gitCredentials(
  provider: ReturnType<typeof resolveScmProvider>,
  token: string,
): GitCredentials {
  const augmentedToken = provider.augmentToken(token);
  const separator = augmentedToken.indexOf(':');
  if (separator === -1) {
    return { username: augmentedToken, password: augmentedToken };
  }
  return {
    username: augmentedToken.slice(0, separator),
    password: augmentedToken.slice(separator + 1),
  };
}

async function cloneRepository(
  runGit: GitRunner,
  url: string,
  branch: string | undefined,
  password: string,
  username: string,
  destination: string,
  askpass: string,
): Promise<void> {
  const args = ['clone', '--no-tags'];
  if (branch) args.push('--branch', branch);
  args.push(url, destination);
  await runGit(tmpdir(), args, password, username, askpass);
}

async function remoteBranchExists(
  runGit: GitRunner,
  url: string,
  branch: string,
  password: string,
  username: string,
  askpass: string,
): Promise<boolean> {
  try {
    await runGit(
      tmpdir(),
      ['ls-remote', '--exit-code', '--heads', url, `refs/heads/${branch}`],
      password,
      username,
      askpass,
    );
    return true;
  } catch (error) {
    // With --exit-code, git uses status 2 specifically when no matching refs
    // exist. Authentication, network, and other failures must remain visible.
    if (error instanceof Error && 'code' in error && error.code === 2) {
      return false;
    }
    throw error;
  }
}

async function localCommitExists(
  runGit: GitRunner,
  repositoryDir: string,
  commit: string,
  password: string,
  username: string,
  askpass: string,
): Promise<boolean> {
  try {
    await runGit(
      repositoryDir,
      ['cat-file', '-e', `${commit}^{commit}`],
      password,
      username,
      askpass,
    );
    return true;
  } catch (error) {
    // cat-file exits with status 128 when the requested object is unavailable.
    if (error instanceof Error && 'code' in error && error.code === 128) {
      return false;
    }
    throw error;
  }
}

async function checkoutSourceCommit(
  runGit: GitRunner,
  url: string,
  branch: string,
  commit: string,
  sourceDir: string,
  credentials: GitCredentials,
  askpass: string,
): Promise<void> {
  await cloneRepository(
    runGit,
    url,
    branch,
    credentials.password,
    credentials.username,
    sourceDir,
    askpass,
  );

  let commitExists = await localCommitExists(
    runGit,
    sourceDir,
    commit,
    credentials.password,
    credentials.username,
    askpass,
  );
  if (!commitExists) {
    await runGit(
      sourceDir,
      ['fetch', '--no-tags', 'origin', branch],
      credentials.password,
      credentials.username,
      askpass,
    );
    commitExists = await localCommitExists(
      runGit,
      sourceDir,
      commit,
      credentials.password,
      credentials.username,
      askpass,
    );
  }
  if (!commitExists) {
    throw new Error(
      `Source commit ${commit} was not found on branch ${branch}`,
    );
  }
  await runGit(
    sourceDir,
    ['checkout', '--detach', commit],
    credentials.password,
    credentials.username,
    askpass,
  );
}

async function validateSourceFiles(
  sourceDir: string,
  sourcePaths: string[],
): Promise<void> {
  const sourceDirReal = await realpath(sourceDir);
  await Promise.all(
    sourcePaths.map(async sourcePath => {
      const sourceFile = resolve(sourceDir, sourcePath);
      const missingFile = `Source repository is missing referenced file: ${sourcePath}`;
      let sourceFileInfo;
      try {
        sourceFileInfo = await lstat(sourceFile);
      } catch {
        throw new Error(missingFile);
      }
      if (!sourceFileInfo.isFile() || sourceFileInfo.isSymbolicLink()) {
        throw new Error(missingFile);
      }

      let sourceFileReal: string;
      try {
        sourceFileReal = await realpath(sourceFile);
      } catch {
        throw new Error(missingFile);
      }
      if (!isChildPath(sourceDirReal, sourceFileReal)) {
        throw new Error(
          'AAP configuration source path escapes the source workspace',
        );
      }
    }),
  );
}

async function prepareDestinationRepository(
  runGit: GitRunner,
  url: string,
  branch: string,
  destinationDir: string,
  credentials: GitCredentials,
  askpass: string,
): Promise<boolean> {
  const branchExists = await remoteBranchExists(
    runGit,
    url,
    branch,
    credentials.password,
    credentials.username,
    askpass,
  );
  await cloneRepository(
    runGit,
    url,
    branchExists ? branch : undefined,
    credentials.password,
    credentials.username,
    destinationDir,
    askpass,
  );
  if (!branchExists) {
    const existingCommit = await runGit(
      destinationDir,
      ['rev-list', '-n', '1', '--all'],
      credentials.password,
      credentials.username,
      askpass,
    );
    await runGit(
      destinationDir,
      ['checkout', existingCommit ? '-B' : '--orphan', branch],
      credentials.password,
      credentials.username,
      askpass,
    );
  }
  return !branchExists;
}

async function writeDestinationFiles(
  destinationRoot: string,
  files: FinalizedFile[],
): Promise<void> {
  await Promise.all(
    files.map(async file => {
      const destinationFile = resolve(destinationRoot, file.relativePath);
      if (!isChildPath(destinationRoot, destinationFile)) {
        throw new Error(
          'AAP configuration file escapes the destination workspace',
        );
      }
      await mkdir(dirname(destinationFile), { recursive: true });
      const content = await mergeDestinationYaml(destinationFile, file.content);
      await writeFile(destinationFile, content);
    }),
  );
}

export type PublishAapConfigActionOptions = {
  git?: GitRunner;
  hostProviderMap?: Map<string, ScmProviderName>;
};

/** Publishes the module-owned AAP files directly to a destination branch. */
export function createPublishAapConfigAction(
  config: Config,
  options?: PublishAapConfigActionOptions,
) {
  const hostProviderMap = options?.hostProviderMap ?? buildScmHostMap(config);
  const runGit = options?.git ?? git;
  return createTemplateAction({
    id: 'x2a:aapConfig:publish',
    description:
      'Publish generated AAP Config-as-Code files to a Git repository.',
    schema: {
      input: z => {
        const branch = () =>
          z
            .string()
            .min(1)
            .regex(/^(?!-)[^:]+$/, {
              message: 'Branch must not start with "-" or contain ":"',
            });
        const optionalName = () =>
          z.preprocess(
            value =>
              value === null ||
              (typeof value === 'string' && value.trim() === '')
                ? undefined
                : value,
            z.string().trim().min(1).optional(),
          );
        return z.object({
          sourceRepository: z.string(),
          sourceBranch: branch(),
          sourceCommit: z.string().regex(/^[0-9a-f]{7,64}$/i),
          artifactPath: z.string().min(1),
          inventory: optionalName(),
          scmCredentialName: optionalName(),
          executionEnvironmentName: optionalName(),
          destinationRepository: z.string(),
          destinationBranch: branch(),
          destinationPath: z.string().min(1),
          projectName: z.string().min(1),
          projectDirName: z.string().min(1),
          moduleName: z.string().min(1),
          sourceToken: z.string().min(1),
          destinationToken: z.string().min(1),
        });
      },
      output: {
        destinationRepository: z =>
          z.string({ description: 'The destination repository URL' }),
        destinationBranch: z =>
          z.string({ description: 'The destination repository branch' }),
        destinationCommitSha: z =>
          z.string({ description: 'The destination commit SHA' }),
        destinationCommitUrl: z =>
          z.string({ description: 'The destination commit URL' }),
        changed: z =>
          z.boolean({ description: 'Whether a new commit was created' }),
      },
    },
    async handler(ctx) {
      const input = ctx.input;
      const sourceUrl = repositoryUrl(input.sourceRepository, hostProviderMap);
      const destinationUrl = repositoryUrl(
        input.destinationRepository,
        hostProviderMap,
      );
      const sourceCredentials = gitCredentials(
        resolveScmProvider(sourceUrl.toString(), hostProviderMap),
        input.sourceToken,
      );
      const destinationProvider = resolveScmProvider(
        destinationUrl.toString(),
        hostProviderMap,
      );
      const destinationCredentials = gitCredentials(
        destinationProvider,
        input.destinationToken,
      );
      const artifactPath = relativePath(input.artifactPath, 'artifactPath');
      const destinationPath = relativePath(
        input.destinationPath,
        'destinationPath',
      );
      const projectDirName = relativePath(
        input.projectDirName,
        'projectDirName',
      );
      if (projectDirName.includes('/')) {
        throw new Error('projectDirName must be a single path segment');
      }
      const workspace = await mkdtemp(join(tmpdir(), 'x2a-aap-config-'));
      const sourceDir = join(workspace, 'source');
      const destinationDir = join(workspace, 'destination');
      const askpass = join(workspace, 'askpass.sh');
      await writeFile(
        askpass,
        '#!/bin/sh\ncase "$1" in *Username*) printf "%s\\n" "$GIT_USERNAME" ;; *) printf "%s\\n" "$GIT_TOKEN" ;; esac\n',
        { mode: 0o700 },
      );

      try {
        await checkoutSourceCommit(
          runGit,
          sourceUrl.toString(),
          input.sourceBranch,
          input.sourceCommit,
          sourceDir,
          sourceCredentials,
          askpass,
        );
        const sourceRoot = resolve(sourceDir, artifactPath);
        const sourceRootInfo = await lstat(sourceRoot);
        if (!sourceRootInfo.isDirectory() || sourceRootInfo.isSymbolicLink()) {
          throw new Error(
            'artifactPath must identify an AAP configuration directory',
          );
        }
        const sourceDirReal = await realpath(sourceDir);
        const sourceRootReal = await realpath(sourceRoot);
        if (!isChildPath(sourceDirReal, sourceRootReal)) {
          throw new Error('artifactPath escapes the source workspace');
        }
        const finalized = await finalizeDraft(sourceRoot, {
          projectDirName,
          inventory: input.inventory,
          scmCredentialName: input.scmCredentialName,
          executionEnvironmentName: input.executionEnvironmentName,
        });
        await validateSourceFiles(sourceDir, finalized.sourcePaths);

        const createdDestinationBranch = await prepareDestinationRepository(
          runGit,
          destinationUrl.toString(),
          input.destinationBranch,
          destinationDir,
          destinationCredentials,
          askpass,
        );
        if (createdDestinationBranch) {
          ctx.logger.info(
            `Created destination branch ${input.destinationBranch}`,
          );
        }

        const destinationRoot = resolve(destinationDir, destinationPath);
        if (!isChildPath(destinationDir, destinationRoot)) {
          throw new Error('destination path escapes the destination workspace');
        }
        // The destination path may live inside an existing shared CaC
        // repository, so generated resources are merged into existing files.
        await mkdir(destinationRoot, { recursive: true });
        await writeDestinationFiles(destinationRoot, finalized.files);
        const stagedPaths = finalized.files.map(file =>
          posix.join(destinationPath, file.relativePath),
        );
        await runGit(
          destinationDir,
          ['add', '--', ...stagedPaths],
          destinationCredentials.password,
          destinationCredentials.username,
          askpass,
        );
        const status = await runGit(
          destinationDir,
          ['status', '--porcelain'],
          destinationCredentials.password,
          destinationCredentials.username,
          askpass,
        );
        if (status) {
          await runGit(
            destinationDir,
            [
              '-c',
              'user.name=X2A',
              '-c',
              'user.email=x2a@redhat.com',
              'commit',
              '-m',
              `x2a: publish AAP config for ${input.projectName}/${input.moduleName}`,
            ],
            destinationCredentials.password,
            destinationCredentials.username,
            askpass,
          );
          await runGit(
            destinationDir,
            ['push', '--set-upstream', 'origin', input.destinationBranch],
            destinationCredentials.password,
            destinationCredentials.username,
            askpass,
          );
        }
        const commit = await runGit(
          destinationDir,
          ['rev-parse', 'HEAD'],
          destinationCredentials.password,
          destinationCredentials.username,
          askpass,
        );
        const destinationBase = destinationUrl
          .toString()
          .replace(/\.git$/, '')
          .replace(/\/$/, '');
        const provider = destinationProvider.name;
        let commitPath: string;
        if (provider === 'github') {
          commitPath = `/commit/${commit}`;
        } else if (provider === 'bitbucket') {
          commitPath = `/commits/${commit}`;
        } else {
          commitPath = `/-/commit/${commit}`;
        }
        ctx.output('destinationRepository', destinationUrl.toString());
        ctx.output('destinationBranch', input.destinationBranch);
        ctx.output('destinationCommitSha', commit);
        ctx.output('destinationCommitUrl', `${destinationBase}${commitPath}`);
        ctx.output('changed', Boolean(status));
      } finally {
        await rm(workspace, { recursive: true, force: true });
      }
    },
  });
}
