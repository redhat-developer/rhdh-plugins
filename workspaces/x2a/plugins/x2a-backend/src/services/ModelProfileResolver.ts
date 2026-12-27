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

import type { RootConfigService } from '@backstage/backend-plugin-api';
import type {
  ModelConfigSnapshot,
  ModelProfileConfig,
} from '@red-hat-developer-hub/backstage-plugin-x2a-node';
import {
  DEFAULT_MODEL_PROFILE_ID,
  ModelProfile,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import { DEFAULT_LLM_MODEL } from './constants';

interface ResolvedModelProfile extends ModelProfile {
  credentials: Record<string, string>;
  env: Record<string, string>;
}

const MODEL_PROFILE_ID_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function normalizeValueMap(
  values: Record<string, unknown> | undefined,
  fieldName: string,
  profileId: string,
): Record<string, string> {
  if (values === undefined) {
    return {};
  }
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    throw new Error(
      `Invalid model profile "${profileId}": ${fieldName} must be a map`,
    );
  }

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (typeof value === 'string') {
      result[key] = value;
      continue;
    }
    if (typeof value === 'boolean' || typeof value === 'number') {
      result[key] = String(value);
      continue;
    }
    throw new Error(
      `Invalid model profile "${profileId}": ${fieldName}.${key} must be a string, number, or boolean`,
    );
  }

  return result;
}

function requireNonEmptyCredentialMap(
  credentials: Record<string, string>,
  profileId: string,
): void {
  const nonEmptyCredentials = Object.entries(credentials).filter(
    ([, value]) => value.trim() !== '',
  );

  if (nonEmptyCredentials.length === 0) {
    throw new Error(
      `Invalid model profile "${profileId}": credentials must contain at least one non-empty value`,
    );
  }
}

function toSummary(profile: ResolvedModelProfile): ModelProfile {
  return {
    id: profile.id,
    label: profile.label,
    ...(profile.description ? { description: profile.description } : {}),
    displayModel: profile.displayModel,
  };
}

export class ModelProfileResolver {
  readonly #profiles: Map<string, ResolvedModelProfile>;

  constructor(config: RootConfigService) {
    const defaultCredentials = normalizeValueMap(
      config.getOptional<Record<string, unknown>>('x2a.credentials.llm'),
      'credentials.llm',
      DEFAULT_MODEL_PROFILE_ID,
    );
    const defaultModel =
      defaultCredentials.LLM_MODEL?.trim() || DEFAULT_LLM_MODEL;

    this.#profiles = new Map([
      [
        DEFAULT_MODEL_PROFILE_ID,
        {
          id: DEFAULT_MODEL_PROFILE_ID,
          label: 'System default',
          description: 'Built-in X2A model configuration',
          displayModel: defaultModel,
          credentials: defaultCredentials,
          env: {},
        },
      ],
    ]);

    const profiles =
      config.getOptional<Record<string, ModelProfileConfig>>(
        'x2a.modelProfiles',
      ) ?? {};
    for (const [id, rawProfile] of Object.entries(profiles)) {
      this.#addProfile(id, rawProfile);
    }
  }

  #addProfile(id: string, rawProfile: ModelProfileConfig): void {
    if (!MODEL_PROFILE_ID_PATTERN.test(id)) {
      throw new Error(
        'Invalid model profile ID: use lowercase letters, numbers, and hyphens; maximum length is 63 characters',
      );
    }
    if (id === DEFAULT_MODEL_PROFILE_ID) {
      throw new Error(
        'Invalid model profile configuration: "default" is reserved for the built-in profile',
      );
    }
    if (!rawProfile || typeof rawProfile !== 'object') {
      throw new Error(`Invalid model profile "${id}": profile must be a map`);
    }
    if (typeof rawProfile.model !== 'string' || !rawProfile.model.trim()) {
      throw new Error(
        `Invalid model profile "${id}": model must be a non-empty string`,
      );
    }

    const credentials = normalizeValueMap(
      rawProfile.credentials,
      'credentials',
      id,
    );
    requireNonEmptyCredentialMap(credentials, id);

    const env = normalizeValueMap(rawProfile.env, 'env', id);
    if (env.LLM_MODEL !== undefined) {
      env.LLM_MODEL = env.LLM_MODEL.trim();
      if (!env.LLM_MODEL) {
        throw new Error(
          `Invalid model profile "${id}": env.LLM_MODEL must be a non-empty string`,
        );
      }
    }
    const model = rawProfile.model.trim();
    const label = rawProfile.label?.trim() || id;
    const description = rawProfile.description?.trim();

    const profile: ResolvedModelProfile = {
      id,
      label,
      ...(description ? { description } : {}),
      displayModel: env.LLM_MODEL ?? model,
      credentials,
      env,
    };

    this.#profiles.set(id, profile);
  }

  list(): ModelProfile[] {
    return [...this.#profiles.values()].map(toSummary);
  }

  resolve(profileId: string | null | undefined): ResolvedModelProfile {
    const effectiveProfileId = profileId || DEFAULT_MODEL_PROFILE_ID;
    const profile = this.#profiles.get(effectiveProfileId);

    if (!profile) {
      throw new Error(`Model profile "${effectiveProfileId}" was not found`);
    }

    return profile;
  }

  resolveForJob(profileId: string | null | undefined): {
    modelConfigSnapshot: ModelConfigSnapshot;
    modelEnvironment: Record<string, string>;
  } {
    const profile = this.resolve(profileId);
    return {
      modelConfigSnapshot: {
        profileId: profile.id,
        label: profile.label,
        model: profile.displayModel,
        envKeys: Object.keys(profile.env),
        credentialKeys: Object.keys(profile.credentials),
      },
      modelEnvironment: {
        ...profile.credentials,
        ...profile.env,
        LLM_MODEL: profile.displayModel,
      },
    };
  }
}
