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

import {
  createDatabase,
  supportedDatabaseIds,
  tearDownDatabases,
} from '../../__testUtils__';
import {
  up,
  down,
} from '../../../migrations/2026122000_add_model_profile_columns';

const PROJECT_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const MODULE_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const JOB_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

describe('migration 2026122000_add_model_profile_columns', () => {
  afterEach(async () => {
    await tearDownDatabases();
  });

  it.each(supportedDatabaseIds)(
    'round-trips model profile columns without losing existing data - %p',
    async databaseId => {
      const { client } = await createDatabase(databaseId);

      await client('projects').insert({
        id: PROJECT_ID,
        name: 'Test Project',
        dir_name: 'test-project',
        source_repo_url: 'https://github.com/source/repo',
        source_repo_branch: 'main',
        target_repo_url: 'https://github.com/target/repo',
        target_repo_branch: 'main',
        owned_by: 'test-user',
        model_profile_id: 'deep-analysis',
      });

      await client('modules').insert({
        id: MODULE_ID,
        project_id: PROJECT_ID,
        name: 'Test Module',
        source_path: 'cookbooks/test',
        model_profile_id: 'semantic-review',
      });

      await client('jobs').insert({
        id: JOB_ID,
        project_id: PROJECT_ID,
        module_id: MODULE_ID,
        status: 'success',
        phase: 'analyze',
        started_at: new Date('2026-01-01T00:00:00Z'),
        model_profile_id: 'deep-analysis',
        model_config_snapshot: JSON.stringify({
          profileId: 'deep-analysis',
          label: 'Deep analysis',
          model: 'configured-model',
          envKeys: [],
          credentialKeys: [],
        }),
      });

      await down(client);
      await up(client);

      const [project] = await client('projects')
        .where({ id: PROJECT_ID })
        .select('name', 'model_profile_id');
      const [module] = await client('modules')
        .where({ id: MODULE_ID })
        .select('name', 'model_profile_id');
      const [job] = await client('jobs')
        .where({ id: JOB_ID })
        .select('status', 'phase', 'model_profile_id', 'model_config_snapshot');

      expect(project).toMatchObject({
        name: 'Test Project',
        model_profile_id: null,
      });
      expect(module).toMatchObject({
        name: 'Test Module',
        model_profile_id: null,
      });
      expect(job).toMatchObject({
        status: 'success',
        phase: 'analyze',
        model_profile_id: null,
        model_config_snapshot: null,
      });
    },
  );
});
