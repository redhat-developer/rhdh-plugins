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

/** Durable source observations and a delivery range; native marks stay upstream-owned. */
exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('skills_provider_native_views'))) {
    await knex.schema.createTable('skills_provider_native_views', table => {
      table.string('provider_id').notNullable();
      table.string('view_id').notNullable();
      table.text('view_json').notNullable();
      table.primary(['provider_id', 'view_id']);
    });
  }
  if (!(await knex.schema.hasTable('skills_provider_native_pending'))) {
    await knex.schema.createTable('skills_provider_native_pending', table => {
      table.string('provider_id').primary();
      table.text('page_json').notNullable();
    });
  }
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('skills_provider_native_pending');
  await knex.schema.dropTableIfExists('skills_provider_native_views');
};
