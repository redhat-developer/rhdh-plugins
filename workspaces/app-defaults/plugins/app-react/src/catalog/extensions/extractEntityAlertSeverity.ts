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

import { isValidElement, type ReactElement } from 'react';

import { EntityAlert } from './EntityAlert';
import type { EntityAlertProps, EntityAlertType } from './EntityAlertTypes';

const isEntityAlertType = (value: unknown): value is EntityAlertType =>
  value === 'critical' || value === 'warning' || value === 'info';

const severityFromElement = (
  element: ReactElement,
): EntityAlertType | undefined => {
  const props = element.props as Partial<EntityAlertProps>;
  if (!isEntityAlertType(props.type)) {
    return undefined;
  }
  if (element.type === EntityAlert || typeof props.plugin === 'string') {
    return props.type;
  }
  return undefined;
};

/**
 * Reads {@link EntityAlert} severity from a loader result element.
 *
 * If the loader returns a thin wrapper component around {@link EntityAlert},
 * that function component is invoked once to locate the inner alert props.
 *
 * @public
 */
export function extractEntityAlertSeverity(
  element: ReactElement | null | undefined,
): EntityAlertType | undefined {
  if (!element || !isValidElement(element)) {
    return undefined;
  }

  const direct = severityFromElement(element);
  if (direct) {
    return direct;
  }

  if (typeof element.type === 'function' && element.type !== EntityAlert) {
    try {
      const rendered = (
        element.type as (props: unknown) => ReactElement | null
      )(element.props);
      return extractEntityAlertSeverity(rendered ?? undefined);
    } catch {
      return undefined;
    }
  }

  return undefined;
}
