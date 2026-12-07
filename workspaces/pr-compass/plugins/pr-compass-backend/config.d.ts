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
  /** Configuration for the PR Compass plugin. */
  prCompass?: {
    /**
     * Maximum number of pull requests fetched across all sources. The maximum
     * is divided equally, rounding down, across the sources being queried. Must be an integer
     * of at least 1. Defaults to 100.
     */
    maxPullRequests?: number;
  };
}
