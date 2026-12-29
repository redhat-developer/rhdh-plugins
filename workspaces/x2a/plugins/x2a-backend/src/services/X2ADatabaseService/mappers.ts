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
  Project,
  Module,
  Job,
  JobStatusEnum,
  Artifact,
  ArtifactKind,
  MigrationPhase,
  SourceTechnology,
  Telemetry,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';
import type { ModelConfigSnapshot } from '@red-hat-developer-hub/backstage-plugin-x2a-node';

export function mapRowToProject(row: Record<string, unknown>): Project {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string,
    sourceRepoUrl: row.source_repo_url as string,
    targetRepoUrl: row.target_repo_url as string,
    sourceRepoBranch: row.source_repo_branch as string,
    targetRepoBranch: row.target_repo_branch as string,
    ownedBy: row.owned_by as string,
    createdAt: new Date(row.created_at as string | Date),
    dirName: (row.dir_name as string) || undefined,
    modelProfileId: (row.model_profile_id as string) ?? undefined,
    acceptedRules: parseAcceptedRules(row.accepted_rules as string | undefined),
  };
}

function parseAcceptedRules(
  raw: string | undefined,
): Array<{ id: string; title: string; description: string }> | undefined {
  if (!raw) {
    return undefined;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function mapRowToModule(row: Record<string, unknown>): Module {
  return {
    id: row.id as string,
    name: row.name as string,
    sourcePath: row.source_path as string,
    technology: (row.technology as SourceTechnology) || undefined,
    projectId: row.project_id as string,
    modelProfileId: (row.model_profile_id as string) ?? undefined,
    removedAt: row.removed_at
      ? new Date(row.removed_at as string | Date)
      : undefined,
  };
}

export function mapRowToJob(
  row: Record<string, unknown>,
): Job & { callbackToken?: string } {
  return {
    id: row.id as string,
    projectId: row.project_id as string,
    moduleId: (row.module_id as string) ?? undefined,
    startedAt: row.started_at
      ? new Date(row.started_at as string | Date)
      : new Date(),
    finishedAt: row.finished_at
      ? new Date(row.finished_at as string | Date)
      : undefined,
    status: (row.status || 'pending') as JobStatusEnum,
    phase: row.phase as MigrationPhase,
    errorDetails: (row.error_details as string | undefined) ?? undefined,
    k8sJobName: (row.k8s_job_name as string) ?? undefined,
    callbackToken: (row.callback_token as string | undefined) ?? undefined,
    modelProfileId: (row.model_profile_id as string) ?? undefined,
    modelConfigSnapshot: parseModelConfigSnapshot(
      row.model_config_snapshot as string | undefined,
    ),
    commitId: (row.commit_id as string | undefined) ?? undefined,
    telemetry: parseTelemetry(
      (row.telemetry as string | undefined) ?? undefined,
    ),
  };
}

function parseModelConfigSnapshot(
  raw: string | undefined,
): ModelConfigSnapshot | undefined {
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as ModelConfigSnapshot;
  } catch {
    console.error('Failed to parse model config snapshot JSON:', raw);
    return undefined;
  }
}

export function parseTelemetry(raw: string | undefined): Telemetry | undefined {
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as Telemetry;
  } catch (error) {
    console.error('Failed to parse telemetry JSON:', error);
    return undefined;
  }
}

export function mapRowToArtifact(row: Record<string, unknown>): Artifact {
  return {
    id: row.id as string,
    type: ArtifactKind.from(row.type as string).value,
    value: row.value as string,
  };
}
