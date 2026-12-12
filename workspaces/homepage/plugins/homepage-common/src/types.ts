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

/**
 * @public
 */
export interface DefaultWidgetVisibility {
  users?: string[];
  groups?: string[];
  permissions?: string[];
}

/**
 * @public
 */
export interface DefaultWidgetNode {
  id?: string;
  ref?: string;
  props?: Record<string, unknown>;
  layout?: unknown;
  tags?: string[];
  if?: DefaultWidgetVisibility;
  unless?: DefaultWidgetVisibility;
  children?: DefaultWidgetNode[];
}

/**
 * @public
 */
export interface VisibleDefaultWidget {
  id: string;
  ref: string;
  props?: Record<string, unknown>;
  layout?: unknown;
}

/**
 * @public
 */
export interface DefaultWidgetsResponse {
  items?: VisibleDefaultWidget[];
  /** Requested widget refs with no entry in the default configuration. */
  unconfiguredRefs?: string[];
}
