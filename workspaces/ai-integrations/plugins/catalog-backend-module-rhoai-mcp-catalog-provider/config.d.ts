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

export interface Config {
  catalog?: {
    providers?: {
      rhoaiMcpCatalog?: {
        rhoaiMcpCatalog?: {
          /** Base URL of the RHOAI model-catalog service or route. @visibility backend */
          baseUrl: string;
          /** Bearer token. Prefer environment substitution or tokenFile. @visibility secret */
          token?: string;
          /** File read for a rotating bearer token. @visibility backend */
          tokenFile?: string;
          /** @visibility backend */
          pageSize?: number;
          /** @visibility backend */
          defaultOwner?: string;
          /** @visibility backend */
          defaultLifecycle?: string;
          /** @visibility backend */
          ingestion?: {
            /** @visibility backend */
            burstInterval?: {
              years?: number;
              months?: number;
              weeks?: number;
              days?: number;
              hours?: number;
              minutes?: number;
              seconds?: number;
              milliseconds?: number;
            };
            /** @visibility backend */
            burstLength?: {
              years?: number;
              months?: number;
              weeks?: number;
              days?: number;
              hours?: number;
              minutes?: number;
              seconds?: number;
              milliseconds?: number;
            };
            /** @visibility backend */
            restLength?: {
              years?: number;
              months?: number;
              weeks?: number;
              days?: number;
              hours?: number;
              minutes?: number;
              seconds?: number;
              milliseconds?: number;
            };
            /** @visibility backend */
            backoff?: Array<{
              years?: number;
              months?: number;
              weeks?: number;
              days?: number;
              hours?: number;
              minutes?: number;
              seconds?: number;
              milliseconds?: number;
            }>;
            /** @visibility backend */
            rejectEmptySourceCollections?: boolean;
            /** @visibility backend */
            rejectRemovalsAbovePercentage?: number;
          };
        };
      };
    };
  };
}
