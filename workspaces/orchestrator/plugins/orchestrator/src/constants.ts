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

export const VALUE_UNAVAILABLE = '---' as const;
export const AVAILABLE = 'Available';
export const UNAVAILABLE = 'Unavailable';

export const SHORT_REFRESH_INTERVAL = 5000;
export const LONG_REFRESH_INTERVAL = 15000;
export const DEFAULT_TABLE_PAGE_SIZE = 20;

/**
 * RHDH product docs — Orchestrator · “Learn more” on duplicate workflow ID alert.
 * Build and deploy Serverless Workflows — unique workflow ID requirements.
 */
export const ENFORCING_UNIQUE_WORKFLOW_IDS_DOC_URL =
  'https://docs.redhat.com/en/documentation/red_hat_developer_hub/1.9/html-single/orchestrator_in_red_hat_developer_hub/index#unique-workflow-id-requirements-to-prevent-duplicates_build-and-deploy-serverless-workflows';

/** RHDH docs — build and deploy Serverless Workflows (empty state CTA). */
export const BUILD_WORKFLOWS_DOC_URL =
  'https://docs.redhat.com/en/documentation/red_hat_developer_hub/latest/html/orchestrator_in_red_hat_developer_hub/build-and-deploy-serverless-workflows_orchestrator-in-rhdh';

/**
 * Scaffolder templates page filtered to workflow templates (empty runs state
 * CTA). Filters by the `orchestrator` tag rather than `spec.type=workflow`:
 * the Templates page drops a type filter when the catalog has no `workflow`
 * type facet, which left users on an unfiltered page. Orchestrator templates
 * carry tags ['orchestrator', 'infrastructure'].
 */
export const RUN_WORKFLOW_SCAFFOLDER_URL =
  '/create/templates?filters[kind]=template&filters[tags]=orchestrator&filters[user]=all';
