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
import request from 'supertest';
import { AuthorizeResult } from '@backstage/plugin-permission-common';

import {
  createApp,
  createDatabase,
  createDatabaseAndService,
  createTestJob,
  createTestModule,
  createTestProject,
  LONG_TEST_TIMEOUT,
  mockInputProject,
  mockProject2,
  nonExistentId,
  supportedDatabaseIds,
  tearDownDatabases,
} from '../__testUtils__';

describe('createRouter – modules', () => {
  afterEach(async () => {
    await tearDownDatabases();
  });

  describe('GET /projects/:projectId/modules', () => {
    it.each(supportedDatabaseIds)(
      'should return 200 and empty array when project has no modules - %p',
      async databaseId => {
        const { client } = await createDatabase(databaseId);
        const app = await createApp(client);

        const createResponse = await request(app)
          .post('/projects')
          .send(mockInputProject);
        expect(createResponse.status).toBe(200);
        const projectId = createResponse.body.id;

        const response = await request(app)
          .get(`/projects/${projectId}/modules`)
          .send();

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body).toHaveLength(0);
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return each module with status field from service enrichment - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        await createTestModule(x2aDatabase, project.id, {
          name: 'Module A',
          sourcePath: '/a',
        });

        const response = await request(app)
          .get(`/projects/${project.id}/modules`)
          .send();

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        expect(response.body[0]).toHaveProperty('status');
        expect(response.body[0].status).toBe('pending');
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when project does not exist - %p',
      async databaseId => {
        const { client } = await createDatabase(databaseId);
        const app = await createApp(client);

        const response = await request(app)
          .get(`/projects/${nonExistentId}/modules`)
          .send();

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotFoundError',
            message: expect.stringContaining('not found'),
          },
        });
      },
    );

    it.each(supportedDatabaseIds)(
      'should include last analyze/migrate/publish job per module when jobs exist - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);

        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id, {
          name: 'Analyzed Module',
          sourcePath: '/analyzed',
        });

        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'analyze',
          status: 'success',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'migrate',
          status: 'running',
        });

        const response = await request(app)
          .get(`/projects/${project.id}/modules`)
          .send();

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        const mod = response.body[0];
        expect(mod.name).toBe('Analyzed Module');
        expect(mod.analyze).toBeDefined();
        expect(mod.analyze.status).toBe('success');
        expect(mod.migrate).toBeDefined();
        expect(mod.migrate.status).toBe('running');
        expect(mod.publish).toBeUndefined();
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should never return callbackToken in analyze, migrate or publish jobs - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);

        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id, {
          name: 'Module With Jobs',
          sourcePath: '/with-jobs',
        });

        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'analyze',
          status: 'success',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'migrate',
          status: 'running',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'publish',
          status: 'pending',
        });

        const response = await request(app)
          .get(`/projects/${project.id}/modules`)
          .send();

        expect(response.status).toBe(200);
        expect(response.body).toHaveLength(1);
        const mod = response.body[0];

        expect(mod.analyze).toBeDefined();
        expect(mod.analyze).not.toHaveProperty('callbackToken');

        expect(mod.migrate).toBeDefined();
        expect(mod.migrate).not.toHaveProperty('callbackToken');

        expect(mod.publish).toBeDefined();
        expect(mod.publish).not.toHaveProperty('callbackToken');
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 403 when user has neither x2a.user nor x2a admin permissions - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const project = await createTestProject(x2aDatabase);
        await createTestModule(x2aDatabase, project.id);

        const app = await createApp(
          client,
          AuthorizeResult.DENY,
          undefined,
          undefined,
          AuthorizeResult.DENY,
        );

        const response = await request(app)
          .get(`/projects/${project.id}/modules`)
          .send();

        expect(response.status).toBe(403);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotAllowedError',
            message: 'The user is not allowed to read projects.',
          },
        });
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when user without admin view accesses another user project - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const user1Project = await createTestProject(
          x2aDatabase,
          mockInputProject,
          'user:default/user1',
        );
        await createTestModule(x2aDatabase, user1Project.id);

        const user2CredentialsHeader =
          mockCredentials.user.header('user:default/user2');
        const app = await createApp(
          client,
          AuthorizeResult.ALLOW,
          AuthorizeResult.DENY,
          undefined,
          AuthorizeResult.DENY,
        );

        const response = await request(app)
          .get(`/projects/${user1Project.id}/modules`)
          .set('Authorization', user2CredentialsHeader)
          .send();

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotFoundError',
            message: 'Project not found for the "user:default/user2" user.',
          },
        });
      },
      LONG_TEST_TIMEOUT,
    );
  });

  describe('PATCH /projects/:projectId/modules/:moduleId', () => {
    const customProfileConfig = {
      modelProfiles: {
        'test-fast': {
          label: 'Test Fast',
          credentials: { LLM_MODEL: 'fast-model' },
        },
      },
    };

    it.each(supportedDatabaseIds)(
      'should update a module model profile - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(
          client,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          customProfileConfig,
        );
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${module.id}`)
          .send({ modelProfileId: 'test-fast' });

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id: module.id,
          modelProfileId: 'test-fast',
        });
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should reset a module to inherit its project profile - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${module.id}`)
          .send({ modelProfileId: null });

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id: module.id,
        });
        expect(response.body).not.toHaveProperty('modelProfileId');
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when project does not exist - %p',
      async databaseId => {
        const { client } = await createDatabaseAndService(databaseId);
        const app = await createApp(client);

        const response = await request(app)
          .patch(`/projects/${nonExistentId}/modules/${nonExistentId}`)
          .send({ modelProfileId: 'default' });

        expect(response.status).toBe(404);
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 for a missing module even with an unknown profile - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${nonExistentId}`)
          .send({ modelProfileId: 'missing-profile' });

        expect(response.status).toBe(404);
        expect(response.body.error.message).toBe(
          `Module "${nonExistentId}" not found.`,
        );
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 for another project module even with an unknown profile - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project1 = await createTestProject(x2aDatabase);
        const project2 = await createTestProject(x2aDatabase, mockProject2);
        const moduleOfProject2 = await createTestModule(
          x2aDatabase,
          project2.id,
        );

        const response = await request(app)
          .patch(`/projects/${project1.id}/modules/${moduleOfProject2.id}`)
          .send({ modelProfileId: 'missing-profile' });

        expect(response.status).toBe(404);
        expect(response.body.error.message).toBe(
          `Module "${moduleOfProject2.id}" does not belong to project "${project1.id}".`,
        );
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 400 when model profile ID is invalid - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${module.id}`)
          .send({ modelProfileId: 'Invalid_Profile' });

        expect(response.status).toBe(400);
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 400 when request contains unknown fields - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${module.id}`)
          .send({ modelProfileId: 'default', unexpected: 'value' });

        expect(response.status).toBe(400);
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 400 when model profile is unknown - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${module.id}`)
          .send({ modelProfileId: 'missing-profile' });

        expect(response.status).toBe(400);
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 403 when user cannot update the project - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);
        const app = await createApp(
          client,
          AuthorizeResult.DENY,
          AuthorizeResult.DENY,
          undefined,
          AuthorizeResult.DENY,
        );

        const response = await request(app)
          .patch(`/projects/${project.id}/modules/${module.id}`)
          .send({ modelProfileId: 'default' });

        expect(response.status).toBe(403);
      },
      LONG_TEST_TIMEOUT,
    );
  });

  describe('GET /projects/:projectId/modules/:moduleId', () => {
    it.each(supportedDatabaseIds)(
      'should return 200 and module when project and module exist - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id, {
          name: 'Single Module',
          sourcePath: '/single',
        });

        const response = await request(app)
          .get(`/projects/${project.id}/modules/${module.id}`)
          .send();

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          id: module.id,
          name: 'Single Module',
          sourcePath: '/single',
          projectId: project.id,
        });
        expect(response.body.analyze).toBeUndefined();
        expect(response.body.migrate).toBeUndefined();
        expect(response.body.publish).toBeUndefined();
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should include last analyze/migrate/publish jobs when jobs exist - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id, {
          name: 'Module With Jobs',
          sourcePath: '/with-jobs',
        });

        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'analyze',
          status: 'success',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'migrate',
          status: 'running',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'publish',
          status: 'pending',
        });

        const response = await request(app)
          .get(`/projects/${project.id}/modules/${module.id}`)
          .send();

        expect(response.status).toBe(200);
        expect(response.body.name).toBe('Module With Jobs');
        expect(response.body.analyze).toBeDefined();
        expect(response.body.analyze.status).toBe('success');
        expect(response.body.migrate).toBeDefined();
        expect(response.body.migrate.status).toBe('running');
        expect(response.body.publish).toBeDefined();
        expect(response.body.publish.status).toBe('pending');
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should never return callbackToken in analyze, migrate or publish jobs - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'analyze',
          status: 'success',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'migrate',
          status: 'success',
        });
        await createTestJob(x2aDatabase, {
          projectId: project.id,
          moduleId: module.id,
          phase: 'publish',
          status: 'success',
        });

        const response = await request(app)
          .get(`/projects/${project.id}/modules/${module.id}`)
          .send();

        expect(response.status).toBe(200);
        expect(response.body.analyze).toBeDefined();
        expect(response.body.analyze).not.toHaveProperty('callbackToken');
        expect(response.body.migrate).toBeDefined();
        expect(response.body.migrate).not.toHaveProperty('callbackToken');
        expect(response.body.publish).toBeDefined();
        expect(response.body.publish).not.toHaveProperty('callbackToken');
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when project does not exist - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const response = await request(app)
          .get(`/projects/${nonExistentId}/modules/${module.id}`)
          .send();

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotFoundError',
            message: expect.stringContaining('not found'),
          },
        });
      },
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when module does not exist - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project = await createTestProject(x2aDatabase);

        const response = await request(app)
          .get(`/projects/${project.id}/modules/${nonExistentId}`)
          .send();

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotFoundError',
            message: expect.stringContaining('not found'),
          },
        });
      },
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when module belongs to different project - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const app = await createApp(client);
        const project1 = await createTestProject(x2aDatabase);
        const project2 = await createTestProject(x2aDatabase, mockProject2);
        const moduleOfProject2 = await createTestModule(
          x2aDatabase,
          project2.id,
          { name: 'Other Project Module', sourcePath: '/other' },
        );

        const response = await request(app)
          .get(`/projects/${project1.id}/modules/${moduleOfProject2.id}`)
          .send();

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotFoundError',
            message: expect.stringMatching(
              /does not belong to project|not found/,
            ),
          },
        });
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 403 when user has neither x2a.user nor x2a admin permissions - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const project = await createTestProject(x2aDatabase);
        const module = await createTestModule(x2aDatabase, project.id);

        const app = await createApp(
          client,
          AuthorizeResult.DENY,
          undefined,
          undefined,
          AuthorizeResult.DENY,
        );

        const response = await request(app)
          .get(`/projects/${project.id}/modules/${module.id}`)
          .send();

        expect(response.status).toBe(403);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotAllowedError',
            message: 'The user is not allowed to read projects.',
          },
        });
      },
      LONG_TEST_TIMEOUT,
    );

    it.each(supportedDatabaseIds)(
      'should return 404 when user without admin view accesses another user project - %p',
      async databaseId => {
        const { client, x2aDatabase } =
          await createDatabaseAndService(databaseId);
        const user1Project = await createTestProject(
          x2aDatabase,
          mockInputProject,
          'user:default/user1',
        );
        const user1Module = await createTestModule(
          x2aDatabase,
          user1Project.id,
        );

        const user2CredentialsHeader =
          mockCredentials.user.header('user:default/user2');
        const app = await createApp(
          client,
          AuthorizeResult.ALLOW,
          AuthorizeResult.DENY,
          undefined,
          AuthorizeResult.DENY,
        );

        const response = await request(app)
          .get(`/projects/${user1Project.id}/modules/${user1Module.id}`)
          .set('Authorization', user2CredentialsHeader)
          .send();

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
          error: {
            name: 'NotFoundError',
            message: 'Project not found for the "user:default/user2" user.',
          },
        });
      },
      LONG_TEST_TIMEOUT,
    );
  });
});
