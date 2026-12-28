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

import type { EntityAlertType } from './EntityAlertTypes';

const severityRank: Record<EntityAlertType, number> = {
  critical: 3,
  warning: 2,
  info: 1,
};

/**
 * Picks the higher-severity alert when multiple cues target the same tab
 * (critical outranks warning, which outranks info).
 *
 * @public
 */
export function mergeEntityAlertSeverity(
  current: EntityAlertType | undefined,
  next: EntityAlertType,
): EntityAlertType {
  if (!current) {
    return next;
  }
  return severityRank[next] > severityRank[current] ? next : current;
}
