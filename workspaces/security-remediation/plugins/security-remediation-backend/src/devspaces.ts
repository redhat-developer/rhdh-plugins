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

import { trimTrailingSlashes } from './trimTrailingSlashes';

import type { Entity } from '@backstage/catalog-model';

export const DEVSPACES_REPO_ANNOTATION =
  'security-remediation.io/devspaces-repo';
export const DEVSPACES_DEVFILE_ANNOTATION =
  'security-remediation.io/devspaces-devfile';
export const SOURCE_LOCATION_ANNOTATION = 'backstage.io/source-location';

function annotation(entity: Entity, key: string): string | undefined {
  return entity.metadata.annotations?.[key]?.trim() || undefined;
}

/**
 * Resolves the Git repository a component is developed in.
 *
 * The explicit Dev Spaces annotation wins over the standard catalog source
 * location. Tree and blob URLs are reduced to the repository root because a
 * Dev Spaces factory URL clones the repository, not a single file.
 */
export function repositoryUrlFromEntity(entity: Entity): string | undefined {
  const candidate =
    annotation(entity, DEVSPACES_REPO_ANNOTATION) ??
    annotation(entity, SOURCE_LOCATION_ANNOTATION);
  if (!candidate) {
    return undefined;
  }

  const raw = candidate.startsWith('url:')
    ? candidate.slice('url:'.length)
    : candidate;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return undefined;
  }

  parsed.pathname = parsed.pathname.replace(
    /\/(?:-\/)?(?:tree|blob)\/[^/]+(?:\/.*)?$/,
    '',
  );
  parsed.search = '';
  parsed.hash = '';

  const normalized = parsed.toString().replace(/\/$/, '');
  return normalized || undefined;
}

/** Optional devfile path for repositories that keep it outside the root. */
export function devfilePathFromEntity(entity: Entity): string | undefined {
  const path = annotation(entity, DEVSPACES_DEVFILE_ANNOTATION);
  return path?.replace(/^\/+/, '') || undefined;
}

export interface DevSpacesUrlOptions {
  baseUrl: string;
  repositoryUrl: string;
  editor: string;
  devfilePath?: string;
}

/**
 * Builds an OpenShift Dev Spaces factory URL for a repository.
 *
 * Omitting the `new` parameter lets Dev Spaces reuse an existing workspace
 * created from the same repository URL, creating one only when necessary.
 */
export function buildDevSpacesUrl(options: DevSpacesUrlOptions): string {
  const baseUrl = trimTrailingSlashes(options.baseUrl);
  const params = [`che-editor=${encodeURIComponent(options.editor)}`];
  if (options.devfilePath) {
    params.push(`devfilePath=${encodeURIComponent(options.devfilePath)}`);
  }
  return `${baseUrl}#${options.repositoryUrl}?${params.join('&')}`;
}
