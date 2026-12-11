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

import type { ReactNode } from 'react';

/**
 * Severity for Overview entity alerts rendered via {@link EntityAlert}.
 *
 * Maps onto `@backstage/ui` Alert `status` (`critical` → `danger`).
 *
 * @public
 */
export type EntityAlertType = 'critical' | 'warning' | 'info';

/**
 * Props for the shared Overview {@link EntityAlert} component.
 *
 * @public
 */
export type EntityAlertProps = {
  /** Plugin id or display name shown as the title prefix. */
  plugin: string;
  /** Short alert heading (rendered after the plugin prefix). */
  title: string;
  /** Visual severity of the alert. */
  type: EntityAlertType;
  /** Body copy for the alert. */
  description?: ReactNode;
};
