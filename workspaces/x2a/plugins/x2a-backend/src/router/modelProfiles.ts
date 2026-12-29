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

import express from 'express';
import { InputError } from '@backstage/errors';

import { ModelProfilesGet } from '../schema/openapi';
import { ModelProfileResolver } from '../services/ModelProfileResolver';
import type { RouterDeps } from './types';
import { useEnforceX2APermissions } from './common';

export function resolveRequestedModelProfile(
  modelProfiles: ModelProfileResolver,
  profileId: string | null | undefined,
) {
  try {
    return modelProfiles.resolveForJob(profileId);
  } catch (error) {
    throw new InputError(
      error instanceof Error ? error.message : 'Invalid model profile',
    );
  }
}

export function registerModelProfileRoutes(
  router: express.Router,
  deps: RouterDeps,
): void {
  const { httpAuth, config, logger, permissionsSvc } = deps;
  const modelProfiles = new ModelProfileResolver(config);

  router.get('/model-profiles', async (req, res) => {
    logger.info('GET /model-profiles request received');

    await useEnforceX2APermissions({
      req,
      readOnly: true,
      permissionsSvc,
      httpAuth,
    });

    const response: ModelProfilesGet['response'] = {
      items: modelProfiles.list(),
    };
    res.json(response);
  });
}
