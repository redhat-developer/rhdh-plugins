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

import { z } from 'zod';
import {
  PullRequestBadges,
  PullRequestCIStates,
  ScmUserAccountTypes,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';

export const scmUserSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  accountType: z.nativeEnum(ScmUserAccountTypes),
  displayName: z.string().optional(),
  avatarUrl: z.string().optional(),
});

export const pullRequestBaseSchema = z.object({
  id: z.string().min(1),
  provider: z.string().min(1),
  host: z.string().min(1),
  url: z.string().url(),
  title: z.string(),
  repo: z.string().min(1),
  number: z.number().int().positive(),
  updatedAt: z.string().datetime(),
  badge: z.nativeEnum(PullRequestBadges),
  author: scmUserSchema,
});

const pullRequestIdMatchesParts = {
  message: "must be 'host/owner/repo#number' and match host, repo and number",
  path: ['id'],
};

export const pullRequestSchema = pullRequestBaseSchema.refine(
  pullRequest =>
    pullRequest.id ===
    `${pullRequest.host}/${pullRequest.repo}#${pullRequest.number}`,
  pullRequestIdMatchesParts,
);

export const pullRequestDetailsSchema = pullRequestBaseSchema
  .extend({
    description: z.string(),
    ciStatus: z.object({
      state: z.nativeEnum(PullRequestCIStates),
    }),
    comments: z.array(
      z.object({
        id: z.string().min(1),
        author: scmUserSchema,
        body: z.string(),
        createdAt: z.string().datetime(),
        updatedAt: z.string().datetime().optional(),
      }),
    ),
    commentsTruncated: z.boolean(),
  })
  .refine(
    details =>
      details.id === `${details.host}/${details.repo}#${details.number}`,
    pullRequestIdMatchesParts,
  );
