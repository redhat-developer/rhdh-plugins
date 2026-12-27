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

import type {
  BackstageCredentials,
  BackstageUserPrincipal,
} from '@backstage/backend-plugin-api';
import type {
  Project,
  Module,
  Job,
  JobStatusEnum,
  MigrationPhase,
  SourceTechnology,
  Artifact,
  Telemetry,
  ProjectsGet,
  PortfolioSummary,
  RuleSnapshot,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import {
  RuleEntity,
  AdversarialAgentEntity,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import type { CreateJobInput } from './types';

/**
 * Public API surface of the X2A database service.
 *
 * The implementation lives in `x2a-backend` (`X2ADatabaseService` class).
 * This interface is the contract that consumer plugins (e.g. `x2a-mcp-extras`) depend on.
 *
 * @public
 */
export interface X2ADatabaseServiceApi {
  createProject(
    input: {
      name: string;
      ownedByGroup?: string;
      description: string;
      sourceRepoUrl: string;
      targetRepoUrl: string;
      sourceRepoBranch: string;
      targetRepoBranch: string;
      modelProfileId?: string | null;
    },
    options: {
      credentials: BackstageCredentials<BackstageUserPrincipal>;
    },
  ): Promise<Project>;

  listProjects(
    query: ProjectsGet['query'],
    options: {
      credentials: BackstageCredentials<BackstageUserPrincipal>;
      canViewAll?: boolean;
      groupsOfUser: string[];
    },
  ): Promise<{
    projects: Project[];
    totalCount: number;
    portfolio: PortfolioSummary;
  }>;

  getProject(
    args: { projectId: string; skipEnrichment?: boolean },
    options: {
      credentials: BackstageCredentials<BackstageUserPrincipal>;
      canViewAll?: boolean;
      groupsOfUser: string[];
    },
  ): Promise<Project | undefined>;

  updateProject(
    args: { projectId: string },
    input: {
      name?: string;
      ownedBy?: string;
      description?: string;
      modelProfileId?: string | null;
    },
    options: {
      credentials: BackstageCredentials<BackstageUserPrincipal>;
      canWriteAll?: boolean;
      groupsOfUser: string[];
    },
  ): Promise<Project | undefined>;

  deleteProject(
    args: { projectId: string },
    options: {
      credentials: BackstageCredentials<BackstageUserPrincipal>;
      canWriteAll?: boolean;
      groupsOfUser: string[];
    },
  ): Promise<number>;

  createModule(module: {
    name: string;
    sourcePath: string;
    projectId: string;
    technology?: SourceTechnology;
    modelProfileId?: string | null;
  }): Promise<Module>;

  getModule(args: {
    id: string;
    skipEnrichment?: boolean;
  }): Promise<Module | undefined>;

  listModules(args: {
    projectId: string;
    includeRemoved?: boolean;
  }): Promise<Module[]>;

  deleteModule(args: { id: string }): Promise<number>;

  softDeleteModule(args: { id: string }): Promise<number>;

  restoreModule(args: { id: string }): Promise<number>;

  updateModule(args: {
    id: string;
    sourcePath?: string;
    technology?: Module['technology'];
    modelProfileId?: string | null;
  }): Promise<number>;

  createJob(job: CreateJobInput): Promise<Job>;

  getJob(args: { id: string }): Promise<Job | undefined>;

  getJobWithLog(args: {
    id: string;
  }): Promise<(Job & { log?: string | null }) | undefined>;

  getJobLogs(args: { jobId: string }): Promise<string | undefined>;

  listJobsForProject(args: { projectId: string }): Promise<Job[]>;

  listJobsForModule(args: {
    projectId: string;
    moduleId: string;
  }): Promise<Job[]>;

  listJobs(args: {
    projectId: string;
    moduleId?: string;
    phase?: MigrationPhase;
    lastJobOnly?: boolean;
  }): Promise<Job[]>;

  updateJob(update: {
    id: string;
    log?: string | null;
    finishedAt?: Date | null;
    status?: JobStatusEnum;
    errorDetails?: string | null;
    k8sJobName?: string | null;
    artifacts?: Artifact[];
    telemetry?: Telemetry | null;
    commitId?: string;
  }): Promise<Job | undefined>;

  deleteJob(args: { id: string }): Promise<number>;

  markJobsAsStale(jobIds: string[]): Promise<void>;

  // Rules

  createRule(input: {
    title: string;
    description: string;
    required?: boolean;
  }): Promise<RuleEntity>;

  updateRule(args: {
    id: string;
    title: string;
    description: string;
    required: boolean;
  }): Promise<RuleEntity | undefined>;

  getRule(args: { id: string }): Promise<RuleEntity | undefined>;

  listRules(): Promise<RuleEntity[]>;

  deleteRule(args: { id: string }): Promise<number>;

  validateAcceptedRules(ruleIds: string[]): Promise<void>;

  attachRulesToProject(args: {
    projectId: string;
    ruleIds: string[];
  }): Promise<void>;

  getAcceptedRulesForProject(args: {
    projectId: string;
  }): Promise<RuleSnapshot[]>;

  // Adversarial Agents

  createAdversarialAgent(input: {
    name: string;
    prompt: string;
    phases: string[];
    critical: boolean;
    createdBy: string;
  }): Promise<AdversarialAgentEntity>;

  listAdversarialAgents(filters?: {
    phase?: string;
    ids?: string[];
  }): Promise<AdversarialAgentEntity[]>;

  getAdversarialAgent(opts: {
    id: string;
  }): Promise<AdversarialAgentEntity | undefined>;

  updateAdversarialAgent(opts: {
    id: string;
    name: string;
    prompt: string;
    phases: string[];
    critical: boolean;
  }): Promise<AdversarialAgentEntity | undefined>;

  deleteAdversarialAgent(opts: { id: string }): Promise<number>;
}
