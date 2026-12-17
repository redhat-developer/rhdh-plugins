/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 */

import { ConfigReader } from '@backstage/config';
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createPublishAapConfigAction,
  finalizeDraft,
} from './publishAapConfigAction';

function draftFiles(): Record<string, string> {
  return {
    'controller_projects.yml': [
      'controller_projects:',
      '  - name: x2a_nginx',
      '    organization: Platform',
      '    scm_url: https://github.com/example/project.git',
      '    scm_credential: generated-scm',
      '',
    ].join('\n'),
    'controller_inventories.yml': [
      'controller_inventories:',
      '  - name: project_inventory',
      '    organization: Platform',
      '',
    ].join('\n'),
    'controller_inventory_sources.yml': [
      'controller_inventory_sources:',
      '  - name: project_inventory_source',
      '    inventory: project_inventory',
      '    source_project: x2a_nginx',
      '    source_path: ansible/inventory/hosts.yml',
      '',
    ].join('\n'),
    'controller_job_templates.yml': [
      'controller_templates:',
      '  - name: x2a_nginx',
      '    project: x2a_nginx',
      '    playbook: ansible/run_nginx.yml',
      '    inventory: project_inventory',
      '    execution_environment: generated-ee',
      '    credentials:',
      '      - generated-job-credential',
      '',
    ].join('\n'),
    'controller_credentials.yml': [
      'controller_credentials:',
      '  - name: generated-job-credential',
      '',
    ].join('\n'),
    'controller_credential_types.yml': [
      'controller_credential_types:',
      '  - name: generated-credential-type',
      '    injectors:',
      '      extra_vars:',
      '        token: !unsafe "{{ token }}"',
      '',
    ].join('\n'),
    'controller_credential_input_sources.yml': [
      'controller_credential_input_sources:',
      '  - target_credential: generated-job-credential',
      '',
    ].join('\n'),
  };
}

async function createDraft(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'x2a-draft-test-'));
  await Promise.all(
    Object.entries(draftFiles()).map(([filename, content]) =>
      writeFile(join(directory, filename), content),
    ),
  );
  return directory;
}

describe('finalizeDraft', () => {
  function file(
    result: Awaited<ReturnType<typeof finalizeDraft>>,
    name: string,
  ) {
    return result.files.find(item => item.relativePath === name)?.content ?? '';
  }

  it('finalizes paths and preserves generated values', async () => {
    const directory = await createDraft();

    const result = await finalizeDraft(directory, {
      projectDirName: 'project',
      inventory: '',
      scmCredentialName: '',
      executionEnvironmentName: null,
    });

    expect(file(result, 'controller_projects.yml')).toContain(
      'scm_credential: generated-scm',
    );
    expect(file(result, 'controller_inventory_sources.yml')).toContain(
      'source_path: project/ansible/inventory/hosts.yml',
    );
    expect(file(result, 'controller_job_templates.yml')).toContain(
      'playbook: project/ansible/run_nginx.yml',
    );
    expect(file(result, 'controller_job_templates.yml')).toContain(
      'inventory: project_inventory',
    );
    expect(file(result, 'controller_job_templates.yml')).toContain(
      'execution_environment: generated-ee',
    );
    expect(file(result, 'controller_job_templates.yml')).toContain(
      '- generated-job-credential',
    );
    expect(file(result, 'controller_credentials.yml')).toContain(
      'generated-job-credential',
    );
  });

  it('overwrites the inventory and optional AAP names', async () => {
    const directory = await createDraft();

    const result = await finalizeDraft(directory, {
      projectDirName: 'project',
      inventory: 'Production',
      scmCredentialName: 'scm-prod',
      executionEnvironmentName: 'ee-prod',
    });

    expect(file(result, 'controller_projects.yml')).toContain(
      'scm_credential: scm-prod',
    );
    expect(file(result, 'controller_job_templates.yml')).toContain(
      'inventory: Production',
    );
    expect(file(result, 'controller_job_templates.yml')).toContain(
      'execution_environment: ee-prod',
    );
  });
});

const config = new ConfigReader({
  integrations: {
    github: [{ host: 'github.com' }],
    gitlab: [{ host: 'gitlab.com' }],
    bitbucketCloud: [{ host: 'bitbucket.org' }],
  },
});

const commitSha = '0123456789abcdef0123456789abcdef01234567';
const artifactPath =
  'project/ansible/collections/ansible_collections/x2a/project/roles/nginx/aap-configuration';
const destinationPath = 'controller_configs/nginx';

type FakeGit = jest.Mock<
  Promise<string>,
  [cwd: string, args: string[], password: string, username: string]
> & {
  published: {
    files: string[];
    jobTemplate: string;
    unrelatedFile: string;
    contents: Record<string, string>;
  };
};

type JsonSchema = {
  pattern?: string;
  properties?: Record<string, JsonSchema>;
};

function inputProperty(
  action: ReturnType<typeof createPublishAapConfigAction>,
  name: string,
) {
  const schema = action.schema?.input as JsonSchema;
  return schema.properties?.[name];
}

function createFakeGit(options?: {
  destinationBranchExists?: boolean;
  destinationRepositoryEmpty?: boolean;
  remoteBranchError?: Error;
  rejectRawShaFetch?: boolean;
  sourceCommitInitiallyMissing?: boolean;
  sourceCommitMissingAfterFetch?: boolean;
  status?: string;
  setupDestination?: (destination: string) => Promise<void>;
  omitSourceInventory?: boolean;
  omitGeneratedScmCredential?: boolean;
}) {
  const destinationBranchExists = options?.destinationBranchExists ?? true;
  const status = options?.status ?? 'A  controller_configs/nginx/config.yml';
  let sourceBranchFetched = false;
  const published = {
    files: [] as string[],
    jobTemplate: '',
    unrelatedFile: '',
    contents: {},
  };
  const fakeGit = jest.fn(
    async (
      _cwd: string,
      args: string[],
      _password: string,
      _username: string,
    ): Promise<string> => {
      if (args[0] === 'ls-remote') {
        if (options?.remoteBranchError) throw options.remoteBranchError;
        if (!destinationBranchExists) {
          throw Object.assign(new Error('branch not found'), { code: 2 });
        }
        return commitSha;
      }
      if (args[0] === 'fetch') {
        if (options?.rejectRawShaFetch && args.at(-1) === commitSha) {
          throw new Error('raw SHA fetch rejected');
        }
        sourceBranchFetched = true;
        return '';
      }
      if (args[0] === 'cat-file') {
        if (
          options?.sourceCommitInitiallyMissing &&
          (!sourceBranchFetched || options.sourceCommitMissingAfterFetch)
        ) {
          throw Object.assign(new Error('commit not found'), { code: 128 });
        }
        return '';
      }
      if (args[0] === 'clone') {
        const repository = args.at(-2)!;
        const destination = args.at(-1)!;
        await mkdir(destination, { recursive: true });
        if (repository.includes('/source')) {
          const sourceRoot = join(destination, artifactPath);
          await mkdir(sourceRoot, { recursive: true });
          const drafts = draftFiles();
          if (options?.omitGeneratedScmCredential) {
            drafts['controller_projects.yml'] = drafts[
              'controller_projects.yml'
            ].replace('    scm_credential: generated-scm\n', '');
          }
          await Promise.all(
            Object.entries(drafts).map(([filename, content]) =>
              writeFile(join(sourceRoot, filename), content),
            ),
          );
          await mkdir(join(destination, 'project/ansible'), {
            recursive: true,
          });
          await writeFile(
            join(destination, 'project/ansible/run_nginx.yml'),
            '- import_playbook: roles/nginx/tasks/main.yml\n',
          );
          if (!options?.omitSourceInventory) {
            await mkdir(join(destination, 'project/ansible/inventory'), {
              recursive: true,
            });
            await writeFile(
              join(destination, 'project/ansible/inventory/hosts.yml'),
              'all: {}\n',
            );
          }
        } else {
          await options?.setupDestination?.(destination);
        }
        return '';
      }
      if (args[0] === 'status') {
        try {
          published.files = await readdir(join(_cwd, destinationPath));
          published.jobTemplate = await readFile(
            join(_cwd, join(destinationPath, 'controller_job_templates.yml')),
            'utf8',
          );
          try {
            published.unrelatedFile = await readFile(
              join(_cwd, join(destinationPath, 'unrelated.yml')),
              'utf8',
            );
          } catch {
            published.unrelatedFile = '';
          }
          published.contents = Object.fromEntries(
            await Promise.all(
              Object.keys(draftFiles()).map(async filename => [
                filename,
                await readFile(
                  join(_cwd, join(destinationPath, filename)),
                  'utf8',
                ),
              ]),
            ),
          );
        } catch {
          published.files = [];
          published.jobTemplate = '';
          published.unrelatedFile = '';
        }
        return status;
      }
      if (args[0] === 'rev-list') {
        return options?.destinationRepositoryEmpty ? '' : commitSha;
      }
      if (args[0] === 'rev-parse') return commitSha;
      return '';
    },
  ) as FakeGit;
  fakeGit.published = published;
  return fakeGit;
}

function createContext(
  host: string,
  optionalNames: {
    scmCredentialName?: string;
    executionEnvironmentName?: string;
  } = {},
) {
  return createMockActionContext({
    input: {
      sourceRepository: `https://${host}/acme/source.git`,
      sourceBranch: 'main',
      sourceCommit: commitSha,
      artifactPath,
      inventory: 'Production',
      destinationRepository: `https://${host}/acme/destination.git`,
      destinationBranch: 'main',
      destinationPath,
      projectName: 'Project',
      projectDirName: 'project',
      moduleName: 'nginx',
      sourceToken: 'source-token',
      destinationToken: 'destination-token',
      ...optionalNames,
    },
  });
}

describe('x2a:aapConfig:publish', () => {
  it('publishes when optional AAP values are blank or null', async () => {
    const fakeGit = createFakeGit();
    const action = createPublishAapConfigAction(config, { git: fakeGit });
    const context = createContext('github.com', {
      scmCredentialName: '',
    });
    (
      context.input as { executionEnvironmentName?: string | null }
    ).executionEnvironmentName = null;
    (context.input as { inventory?: string | null }).inventory = null;

    await action.handler(context);

    expect(context.output).toHaveBeenCalledWith('changed', true);
  });

  it('does not accept job credential overrides', () => {
    const action = createPublishAapConfigAction(config);
    const schema = action.schema?.input as JsonSchema;

    expect(schema.properties?.jobCredentialNames).toBeUndefined();
  });

  it('publishes every module-owned AAP file and preserves generated credentials', async () => {
    const fakeGit = createFakeGit();
    const action = createPublishAapConfigAction(config, { git: fakeGit });
    const context = createContext('github.com');

    await action.handler(context);

    expect(fakeGit.published.files).toEqual(
      expect.arrayContaining(Object.keys(draftFiles())),
    );
    expect(
      fakeGit.mock.calls.some(
        call =>
          call[1][0] === 'add' &&
          call[1][1] === '--' &&
          call[1]
            .slice(2)
            .includes(join(destinationPath, 'controller_projects.yml')),
      ),
    ).toBe(true);
    expect(fakeGit.published.jobTemplate).toContain(
      '- generated-job-credential',
    );
  });

  it('rejects a missing source inventory before pushing', async () => {
    const fakeGit = createFakeGit({ omitSourceInventory: true });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await expect(action.handler(createContext('github.com'))).rejects.toThrow(
      'Source repository is missing referenced file',
    );
    expect(fakeGit.mock.calls.some(call => call[1][0] === 'push')).toBe(false);
  });

  it('preserves unrelated files in the destination path', async () => {
    const fakeGit = createFakeGit({
      setupDestination: async destination => {
        await mkdir(join(destination, destinationPath), { recursive: true });
        await writeFile(
          join(destination, destinationPath, 'unrelated.yml'),
          'keep: true\n',
        );
      },
    });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('github.com'));

    expect(fakeGit.published.unrelatedFile).toBe('keep: true\n');
  });

  it('merges generated resources into existing destination YAML', async () => {
    const fakeGit = createFakeGit({
      setupDestination: async destination => {
        const directory = join(destination, destinationPath);
        await mkdir(directory, { recursive: true });
        await writeFile(
          join(directory, 'controller_projects.yml'),
          [
            'controller_projects_all:',
            '  - name: config_as_code',
            'controller_projects:',
            '  - name: x2a_nginx',
            '    organization: OldOrg',
            '    scm_credential: old-scm',
            '',
          ].join('\n'),
        );
        await writeFile(
          join(directory, 'controller_inventories.yml'),
          [
            'controller_inventories:',
            '  - name: existing_inventory',
            '  - name: project_inventory',
            '    organization: OldOrg',
            '',
          ].join('\n'),
        );
        await writeFile(
          join(directory, 'controller_job_templates.yml'),
          ['controller_templates_all:', '  - name: aap_config', ''].join('\n'),
        );
        await writeFile(
          join(directory, 'controller_credentials.yml'),
          [
            'controller_credentials:',
            '  - name: existing_credential',
            '    inputs:',
            '      password: !vault |',
            '        existing-secret',
            '',
          ].join('\n'),
        );
      },
    });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('github.com'));

    const projects = fakeGit.published.contents['controller_projects.yml'];
    expect(projects).toContain('controller_projects_all:');
    expect(projects).toContain('name: config_as_code');
    expect(projects).toContain('controller_projects:');
    expect(projects).toContain('name: x2a_nginx');
    expect(projects).toContain('scm_credential: generated-scm');
    expect(projects).not.toContain('scm_credential: old-scm');
    expect(projects).not.toContain('old-x2a-project');

    const inventories =
      fakeGit.published.contents['controller_inventories.yml'];
    expect(inventories).toContain('name: existing_inventory');
    expect(inventories.match(/name: project_inventory/g)).toHaveLength(1);
    expect(inventories).toContain('organization: Platform');

    const jobTemplates =
      fakeGit.published.contents['controller_job_templates.yml'];
    expect(jobTemplates).toContain('controller_templates_all:');
    expect(jobTemplates).toContain('name: aap_config');
    expect(jobTemplates).toContain('name: x2a_nginx');

    const credentials =
      fakeGit.published.contents['controller_credentials.yml'];
    expect(credentials).toContain('name: existing_credential');
    expect(credentials).toContain('!vault');
    expect(
      fakeGit.published.contents['controller_credential_types.yml'],
    ).toContain('!unsafe');
  });

  it('preserves an existing project SCM credential when generated output omits it', async () => {
    const fakeGit = createFakeGit({
      omitGeneratedScmCredential: true,
      setupDestination: async destination => {
        const directory = join(destination, destinationPath);
        await mkdir(directory, { recursive: true });
        await writeFile(
          join(directory, 'controller_projects.yml'),
          [
            'controller_projects:',
            '  - name: x2a_nginx',
            '    organization: OldOrg',
            '    scm_credential: existing-scm',
            '',
          ].join('\n'),
        );
      },
    });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('github.com'));

    const projects = fakeGit.published.contents['controller_projects.yml'];
    expect(projects).toContain('organization: Platform');
    expect(projects).toContain('scm_credential: existing-scm');
    expect(projects).not.toContain('scm_credential: generated-scm');
  });

  it.each(['sourceBranch', 'destinationBranch'])(
    'rejects option-like and refspec values for %s',
    propertyName => {
      const action = createPublishAapConfigAction(config);
      const pattern = inputProperty(action, propertyName)?.pattern;

      expect(pattern).toBeDefined();
      const expression = new RegExp(pattern!);
      expect(expression.test('main')).toBe(true);
      expect(expression.test('-upload-pack=malicious')).toBe(false);
      expect(expression.test('main:refs/heads/other')).toBe(false);
    },
  );

  it.each([
    [
      'github.com',
      'source-token',
      `https://github.com/acme/destination/commit/${commitSha}`,
    ],
    [
      'gitlab.com',
      'oauth2',
      `https://gitlab.com/acme/destination/-/commit/${commitSha}`,
    ],
    [
      'bitbucket.org',
      'x-token-auth',
      `https://bitbucket.org/acme/destination/commits/${commitSha}`,
    ],
  ])(
    'uses provider credentials and commit URLs for %s',
    async (host, expectedSourceUsername, expectedCommitUrl) => {
      const fakeGit = createFakeGit();
      const action = createPublishAapConfigAction(config, { git: fakeGit });
      const context = createContext(host);

      await action.handler(context);

      const sourceCalls = fakeGit.mock.calls.filter(
        call => call[2] === 'source-token',
      );
      expect(sourceCalls.length).toBeGreaterThan(0);
      expect(
        sourceCalls.every(call => call[3] === expectedSourceUsername),
      ).toBe(true);
      const destinationCalls = fakeGit.mock.calls.filter(
        call => call[2] === 'destination-token',
      );
      const expectedDestinationUsername =
        expectedSourceUsername === 'source-token'
          ? 'destination-token'
          : expectedSourceUsername;
      expect(
        destinationCalls.every(call => call[3] === expectedDestinationUsername),
      ).toBe(true);
      expect(context.output).toHaveBeenCalledWith(
        'destinationCommitUrl',
        expectedCommitUrl,
      );
      expect(context.output).toHaveBeenCalledWith('changed', true);
    },
  );

  it('checks out an already-cloned source commit without fetching its SHA', async () => {
    const fakeGit = createFakeGit({ rejectRawShaFetch: true });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('bitbucket.org'));

    expect(
      fakeGit.mock.calls.some(
        call =>
          call[1][0] === 'cat-file' && call[1][2] === `${commitSha}^{commit}`,
      ),
    ).toBe(true);
    expect(
      fakeGit.mock.calls.some(
        call => call[1][0] === 'fetch' && call[1].at(-1) === commitSha,
      ),
    ).toBe(false);
    expect(
      fakeGit.mock.calls.some(
        call =>
          call[1][0] === 'checkout' &&
          call[1][1] === '--detach' &&
          call[1][2] === commitSha,
      ),
    ).toBe(true);
  });

  it('fetches the source branch when the commit is not in the clone', async () => {
    const fakeGit = createFakeGit({ sourceCommitInitiallyMissing: true });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('bitbucket.org'));

    expect(
      fakeGit.mock.calls.some(
        call =>
          call[1][0] === 'fetch' &&
          call[1][1] === '--no-tags' &&
          call[1].at(-1) === 'main',
      ),
    ).toBe(true);
    expect(
      fakeGit.mock.calls.filter(call => call[1][0] === 'cat-file'),
    ).toHaveLength(2);
  });

  it('rejects a source commit that is still missing after fetching the branch', async () => {
    const fakeGit = createFakeGit({
      sourceCommitInitiallyMissing: true,
      sourceCommitMissingAfterFetch: true,
    });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await expect(
      action.handler(createContext('bitbucket.org')),
    ).rejects.toThrow(
      `Source commit ${commitSha} was not found on branch main`,
    );
    expect(
      fakeGit.mock.calls.some(
        call => call[1][0] === 'checkout' && call[1][1] === '--detach',
      ),
    ).toBe(false);
  });

  it('creates the destination branch when it does not exist', async () => {
    const fakeGit = createFakeGit({ destinationBranchExists: false });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('github.com'));

    expect(
      fakeGit.mock.calls.some(
        call => call[1][0] === 'checkout' && call[1][1] === '-B',
      ),
    ).toBe(true);
  });

  it('creates an orphan destination branch when the repository is empty', async () => {
    const fakeGit = createFakeGit({
      destinationBranchExists: false,
      destinationRepositoryEmpty: true,
    });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await action.handler(createContext('github.com'));

    expect(
      fakeGit.mock.calls.some(
        call => call[1][0] === 'checkout' && call[1][1] === '--orphan',
      ),
    ).toBe(true);
    expect(
      fakeGit.mock.calls.some(
        call => call[1][0] === 'checkout' && call[1][1] === '-B',
      ),
    ).toBe(false);
    expect(fakeGit.mock.calls.some(call => call[1][0] === 'push')).toBe(true);
  });

  it.each([
    ['authentication', 128],
    ['network', 'ENETUNREACH'],
  ])(
    'propagates %s errors while checking the destination branch',
    async (_, code) => {
      const fakeGit = createFakeGit({
        remoteBranchError: Object.assign(new Error('remote lookup failed'), {
          code,
        }),
      });
      const action = createPublishAapConfigAction(config, { git: fakeGit });

      await expect(action.handler(createContext('github.com'))).rejects.toThrow(
        'remote lookup failed',
      );
      expect(fakeGit.mock.calls.some(call => call[1][0] === 'push')).toBe(
        false,
      );
    },
  );

  it('does not commit or push an unchanged tree', async () => {
    const fakeGit = createFakeGit({ status: '' });
    const action = createPublishAapConfigAction(config, { git: fakeGit });
    const context = createContext('github.com');

    await action.handler(context);

    expect(fakeGit.mock.calls.some(call => call[1].includes('commit'))).toBe(
      false,
    );
    expect(fakeGit.mock.calls.some(call => call[1][0] === 'push')).toBe(false);
    expect(context.output).toHaveBeenCalledWith('changed', false);
  });

  it('rejects a symlinked destination parent outside the clone', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'x2a-outside-test-'));
    const sentinel = join(outside, 'keep.txt');
    await writeFile(sentinel, 'keep');
    const fakeGit = createFakeGit({
      setupDestination: destination =>
        symlink(outside, join(destination, 'controller_configs'), 'dir'),
    });
    const action = createPublishAapConfigAction(config, { git: fakeGit });

    await expect(action.handler(createContext('github.com'))).rejects.toThrow(
      'destination path escapes the destination workspace',
    );
    await expect(readFile(sentinel, 'utf8')).resolves.toBe('keep');
    await expect(
      readFile(join(outside, 'nginx', 'controller_projects.yml'), 'utf8'),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
