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
import { ModelCatalog } from '@redhat-ai-dev/model-catalog-types';

/**
 * ModelCatalogKeys is the object used by the bridge to return the list of keys corresponding to each model catalog entry in the bridge
 * @public
 */
export interface ModelCatalogKeys {
  uris: string[];
}

/**
 * Error for a non-2xx bridge response. The message keeps the HTTP status text
 * and `status` carries the numeric status code.
 */
function httpError(res: Response): Error & { status: number } {
  return Object.assign(new Error(res.statusText), { status: res.status });
}

/**
 * fetchModelCatalogKeys retrieves the keys for each of the model catalog entries in the model catalog bridge service
 * @public
 */
export async function fetchModelCatalogKeys(
  baseUrl: string,
  token: { token: string },
): Promise<string[]> {
  const res = await fetch(`${baseUrl}/list`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token.token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    throw httpError(res);
  }

  const modelCatalogKeys: ModelCatalogKeys = await res.json();
  return modelCatalogKeys.uris;
}

/**
 * fetchModelCatalogFromKey fetches a model catalog JSON object from the bridge based on a given key
 * @public
 */
export async function fetchModelCatalogFromKey(
  baseUrl: string,
  modelCatalogKey: string,
  token?: { token: string },
): Promise<ModelCatalog> {
  let tok = '';
  if (token) {
    tok = token?.token;
  }
  const url = `${baseUrl}/models/${modelCatalogKey}`;
  console.log(`Fetching model catalog key ${url}`);
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${tok}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    throw httpError(res);
  }

  const modelCatalog: ModelCatalog = await res.json();
  return modelCatalog;
}
