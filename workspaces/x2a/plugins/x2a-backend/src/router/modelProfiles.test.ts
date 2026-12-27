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

import { mockCredentials } from '@backstage/backend-test-utils';
import type { Express } from 'express';
import type { Knex } from 'knex';
import request from 'supertest';
import type { MigrationPhase } from '@red-hat-developer-hub/backstage-plugin-x2a-common';
import type {
  ModelConfigSnapshot,
  X2AConfig,
} from '@red-hat-developer-hub/backstage-plugin-x2a-node';

import {
  createApp,
  createDatabaseAndService,
  LONG_TEST_TIMEOUT,
  mockInputProject,
  supportedDatabaseIds,
  tearDownDatabases,
} from '../__testUtils__';
import { X2ADatabaseService } from '../services/X2ADatabaseService';

const snapshots: Record<string, ModelConfigSnapshot> = {
  default: {
    profileId: 'default',
    label: 'System default',
    model: 'default-model',
    envKeys: [],
    credentialKeys: ['LLM_MODEL', 'AWS_REGION', 'AWS_BEARER_TOKEN_BEDROCK'],
  },
  fast: {
    profileId: 'fast',
    label: 'Fast',
    model: 'fast-effective-model',
    envKeys: ['LLM_MODEL'],
    credentialKeys: ['OPENAI_API_KEY'],
  },
  deep: {
    profileId: 'deep',
    label: 'Deep analysis',
    model: 'deep-model',
    envKeys: ['LLM_MAX_TOKENS'],
    credentialKeys: ['AWS_REGION', 'AWS_BEARER_TOKEN_BEDROCK'],
  },
};

const modelEnvironments: Record<string, Record<string, string>> = {
  default: {
    LLM_MODEL: 'default-model',
    AWS_REGION: 'us-east-1',
    AWS_BEARER_TOKEN_BEDROCK: 'test-default-token',
  },
  fast: {
    LLM_MODEL: 'fast-effective-model',
    OPENAI_API_KEY: 'test-openai-key',
  },
  deep: {
    LLM_MODEL: 'deep-model',
    AWS_REGION: 'us-west-2',
    AWS_BEARER_TOKEN_BEDROCK: 'test-deep-token',
    LLM_MAX_TOKENS: '32000',
  },
};

const selections = [
  {
    name: 'falls back to default when neither selection is set',
    projectProfileId: null,
    moduleProfileId: null,
    expected: 'default',
  },
  {
    name: 'inherits the project profile',
    projectProfileId: 'deep',
    moduleProfileId: null,
    expected: 'deep',
  },
  {
    name: 'uses the module override',
    projectProfileId: 'deep',
    moduleProfileId: 'fast',
    expected: 'fast',
  },
  {
    name: 'honors an explicit default override',
    projectProfileId: 'deep',
    moduleProfileId: 'default',
    expected: 'default',
  },
  {
    name: 'uses a valid override even when the project profile was removed',
    projectProfileId: 'removed',
    moduleProfileId: 'fast',
    expected: 'fast',
  },
];

describe.each(supportedDatabaseIds)(
  'model profile execution – %p',
  databaseId => {
    let client: Knex;
    let x2aDatabase: X2ADatabaseService;
    let app: Express;
    let createJob: jest.Mock;

    beforeEach(async () => {
      ({ client, x2aDatabase } = await createDatabaseAndService(databaseId));
      const config: X2AConfig = {
        kubernetes: {
          namespace: 'test-namespace',
          image: 'test-image',
          imageTag: 'test',
          ttlSecondsAfterFinished: 86400,
          resources: {
            requests: { cpu: '100m', memory: '128Mi' },
            limits: { cpu: '200m', memory: '256Mi' },
          },
        },
        credentials: {
          llm: {
            LLM_MODEL: 'default-model',
            AWS_REGION: 'us-east-1',
            AWS_BEARER_TOKEN_BEDROCK: 'test-default-token',
          },
        },
        modelProfiles: {
          fast: {
            label: 'Fast',
            model: 'fast-configured-model',
            credentials: { OPENAI_API_KEY: 'test-openai-key' },
            env: { LLM_MODEL: '  fast-effective-model  ' },
          },
          deep: {
            label: 'Deep analysis',
            model: 'deep-model',
            credentials: {
              AWS_REGION: 'us-west-2',
              AWS_BEARER_TOKEN_BEDROCK: 'test-deep-token',
            },
            env: { LLM_MAX_TOKENS: 32000 },
          },
        },
      };
      createJob = jest.fn().mockResolvedValue({ k8sJobName: 'test-job' });
      app = await createApp(
        client,
        undefined,
        undefined,
        { createJob },
        undefined,
        undefined,
        config,
      );
    }, LONG_TEST_TIMEOUT);

    afterEach(async () => {
      await tearDownDatabases();
    });

    async function createProjectAndModule(
      projectProfileId?: string | null,
      moduleProfileId?: string | null,
    ) {
      const project = await x2aDatabase.createProject(
        { ...mockInputProject, modelProfileId: projectProfileId },
        { credentials: mockCredentials.user() },
      );
      const module = await x2aDatabase.createModule({
        name: 'Test Module',
        sourcePath: 'cookbooks/test',
        projectId: project.id,
        modelProfileId: moduleProfileId,
      });
      return { project, module };
    }

    async function runPhase(
      phase: MigrationPhase,
      projectId: string,
      moduleId: string,
    ) {
      const auth = {
        sourceRepoAuth: { token: 'test-source-token' },
        targetRepoAuth: { token: 'test-target-token' },
      };
      if (phase === 'init') {
        return request(app).post(`/projects/${projectId}/run`).send(auth);
      }
      if (phase === 'adversarial-analyze' || phase === 'adversarial-migrate') {
        const agentPhase =
          phase === 'adversarial-analyze' ? 'analyze' : 'migrate';
        const agent = await x2aDatabase.createAdversarialAgent({
          name: 'Migration reviewer',
          prompt:
            'Review the migrated Ansible playbooks for correctness and report any behavior that differs from the original source automation.',
          phases: [agentPhase],
          critical: false,
          createdBy: 'user:default/mock',
        });
        return request(app)
          .post(`/projects/${projectId}/adversarial-run`)
          .send({ ...auth, phase: agentPhase, moduleId, agentIds: [agent.id] });
      }
      return request(app)
        .post(`/projects/${projectId}/modules/${moduleId}/run`)
        .send({ ...auth, phase });
    }

    async function expectStoredProfile(jobId: string, profileId: string) {
      const job = await x2aDatabase.getJob({ id: jobId });
      expect(job).toMatchObject({
        modelProfileId: profileId,
        modelConfigSnapshot: snapshots[profileId],
      });
      const row = await client('jobs').where('id', jobId).first();
      expect(row.model_profile_id).toBe(profileId);
      expect(JSON.parse(row.model_config_snapshot)).toEqual(
        snapshots[profileId],
      );
    }

    it('lists profile metadata without exposing credentials or environment values', async () => {
      const response = await request(app).get('/model-profiles');

      expect(response.status).toBe(200);
      expect(response.body.items).toEqual([
        {
          id: 'default',
          label: 'System default',
          description: 'Built-in X2A model configuration',
          displayModel: 'default-model',
        },
        { id: 'fast', label: 'Fast', displayModel: 'fast-effective-model' },
        { id: 'deep', label: 'Deep analysis', displayModel: 'deep-model' },
      ]);
      expect(createJob).not.toHaveBeenCalled();
    });

    describe('init', () => {
      it.each([
        { projectProfileId: undefined, expected: 'default' },
        { projectProfileId: null, expected: 'default' },
        { projectProfileId: 'deep', expected: 'deep' },
      ])(
        'uses $expected for project selection $projectProfileId and ignores module overrides',
        async ({ projectProfileId, expected }) => {
          const { project, module } = await createProjectAndModule(
            projectProfileId,
            'fast',
          );
          const response = await runPhase('init', project.id, module.id);

          expect(response.status).toBe(200);
          expect(createJob).toHaveBeenCalledTimes(1);
          expect(createJob).toHaveBeenCalledWith(
            expect.objectContaining({
              jobId: response.body.jobId,
              phase: 'init',
              modelEnvironment: modelEnvironments[expected],
            }),
          );
          await expectStoredProfile(response.body.jobId, expected);
        },
        LONG_TEST_TIMEOUT,
      );
    });

    describe.each([
      'analyze',
      'migrate',
      'publish',
      'adversarial-analyze',
      'adversarial-migrate',
    ] as const)('%s', phase => {
      it.each(selections)(
        '$name',
        async ({ projectProfileId, moduleProfileId, expected }) => {
          const { project, module } = await createProjectAndModule(
            projectProfileId,
            moduleProfileId,
          );
          const response = await runPhase(phase, project.id, module.id);

          expect(response.status).toBe(
            phase.startsWith('adversarial-') ? 202 : 200,
          );
          expect(createJob).toHaveBeenCalledTimes(1);
          expect(createJob).toHaveBeenCalledWith(
            expect.objectContaining({
              jobId: response.body.jobId,
              projectId: project.id,
              moduleId: module.id,
              phase,
              modelEnvironment: modelEnvironments[expected],
            }),
          );
          await expectStoredProfile(response.body.jobId, expected);
        },
        LONG_TEST_TIMEOUT,
      );
    });

    describe('missing stored profiles', () => {
      it.each([
        { phase: 'init', projectProfileId: 'removed', moduleProfileId: null },
        {
          phase: 'analyze',
          projectProfileId: 'removed',
          moduleProfileId: null,
        },
        {
          phase: 'analyze',
          projectProfileId: 'deep',
          moduleProfileId: 'removed',
        },
        {
          phase: 'adversarial-analyze',
          projectProfileId: 'removed',
          moduleProfileId: null,
        },
        {
          phase: 'adversarial-analyze',
          projectProfileId: 'deep',
          moduleProfileId: 'removed',
        },
      ] as const)(
        '$phase rejects project=$projectProfileId module=$moduleProfileId before job creation',
        async ({ phase, projectProfileId, moduleProfileId }) => {
          const { project, module } = await createProjectAndModule(
            projectProfileId,
            moduleProfileId,
          );
          const response = await runPhase(phase, project.id, module.id);

          expect(response.status).toBe(400);
          expect(response.body.error.message).toContain(
            'Model profile "removed" was not found',
          );
          expect(createJob).not.toHaveBeenCalled();
          const jobs = await client('jobs').where('project_id', project.id);
          expect(jobs).toHaveLength(0);
        },
        LONG_TEST_TIMEOUT,
      );
    });

    describe('job provenance', () => {
      it.each(['init', 'analyze', 'adversarial-analyze'] as const)(
        '%s retains its snapshot when the project profile changes',
        async phase => {
          const { project, module } = await createProjectAndModule('fast');
          const response = await runPhase(phase, project.id, module.id);
          expect(response.status).toBe(
            phase === 'adversarial-analyze' ? 202 : 200,
          );
          await expectStoredProfile(response.body.jobId, 'fast');

          await request(app)
            .patch(`/projects/${project.id}`)
            .send({ modelProfileId: 'deep' })
            .expect(200);

          await expectStoredProfile(response.body.jobId, 'fast');
          await x2aDatabase.updateJob({
            id: response.body.jobId,
            status: 'success',
          });
          const next = await runPhase(phase, project.id, module.id);
          expect(next.status).toBe(phase === 'adversarial-analyze' ? 202 : 200);
          await expectStoredProfile(next.body.jobId, 'deep');
          await expectStoredProfile(response.body.jobId, 'fast');
        },
        LONG_TEST_TIMEOUT,
      );

      it(
        'retains snapshots when a running module changes its override',
        async () => {
          const { project, module } = await createProjectAndModule(
            'deep',
            'fast',
          );
          const response = await runPhase('analyze', project.id, module.id);
          expect(response.status).toBe(200);

          await request(app)
            .patch(`/projects/${project.id}/modules/${module.id}`)
            .send({ modelProfileId: null })
            .expect(200);

          await expectStoredProfile(response.body.jobId, 'fast');
          await x2aDatabase.updateJob({
            id: response.body.jobId,
            status: 'success',
          });
          const next = await runPhase('migrate', project.id, module.id);
          expect(next.status).toBe(200);
          await expectStoredProfile(next.body.jobId, 'deep');
          await expectStoredProfile(response.body.jobId, 'fast');
        },
        LONG_TEST_TIMEOUT,
      );
    });
  },
);
