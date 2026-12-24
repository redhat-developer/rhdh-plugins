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

import { AnalyticsEvent } from '@backstage/core-plugin-api';

/**
 * The analytics event the Scaffolder sends when a user creates a task from a
 * template. On ingestion, its `value` is set to the template's estimated time
 * saved, in minutes.
 *
 * The time_saved and top_templates insights and the time-saved notifications
 * all count these events, so they share this one definition.
 */
export const SCAFFOLDER_TASK_CREATED = {
  pluginId: 'scaffolder',
  action: 'create',
  subject: 'Task has been created',
} as const;

/** Whether an incoming analytics event is a Scaffolder task creation. */
export const isScaffolderTaskCreatedEvent = (event: AnalyticsEvent): boolean =>
  event.action === SCAFFOLDER_TASK_CREATED.action &&
  event.subject === SCAFFOLDER_TASK_CREATED.subject &&
  event.context?.pluginId === SCAFFOLDER_TASK_CREATED.pluginId;

/**
 * Column filter that matches stored Scaffolder task creation events, for
 * `knex.where()`. Pass the table name or alias when the query joins other
 * tables.
 */
export const scaffolderTaskCreatedFilter = (
  table?: string,
): Record<string, string> => {
  const column = (name: string) => (table ? `${table}.${name}` : name);
  return {
    [column('action')]: SCAFFOLDER_TASK_CREATED.action,
    [column('subject')]: SCAFFOLDER_TASK_CREATED.subject,
    [column('plugin_id')]: SCAFFOLDER_TASK_CREATED.pluginId,
  };
};

/**
 * SQL for the total estimated minutes saved by the matched events. Events
 * without an estimate count as zero.
 */
export const timeSavedMinutesSql = (valueColumn: string = 'value'): string =>
  `COALESCE(SUM(CAST(${valueColumn} AS DOUBLE PRECISION)), 0)`;
