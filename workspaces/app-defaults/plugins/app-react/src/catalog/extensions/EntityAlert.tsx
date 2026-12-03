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

import { Alert } from '@backstage/ui';

import type { EntityAlertProps, EntityAlertType } from './EntityAlertTypes';

export type { EntityAlertProps, EntityAlertType } from './EntityAlertTypes';

const toAlertStatus = (
  type: EntityAlertType,
): 'danger' | 'warning' | 'info' => {
  switch (type) {
    case 'critical':
      return 'danger';
    case 'warning':
      return 'warning';
    case 'info':
      return 'info';
    default: {
      // EntityAlertType is a closed union; keep exhaustiveness checked.
      const _exhaustive: never = type;
      return _exhaustive;
    }
  }
};

/**
 * Shared Overview alert UI that matches catalog system warnings
 * (`EntityRelationWarning`, `EntityOrphanWarning`) by using `@backstage/ui`
 * Alert.
 *
 * Title format: `{plugin}: {title}`.
 *
 * @example
 * ```tsx
 * <EntityAlert
 *   plugin="Scorecard"
 *   type="critical"
 *   title="2 metrics failing"
 *   description="GitHub open PRs and code coverage are below threshold."
 * />
 * ```
 *
 * @public
 */
export function EntityAlert(props: EntityAlertProps) {
  const { plugin, title, type, description } = props;
  return (
    <Alert
      status={toAlertStatus(type)}
      icon
      title={`${plugin}: ${title}`}
      description={description}
    />
  );
}
