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

import { Box } from '@backstage/ui';
import {
  RiAlertLine,
  RiErrorWarningLine,
  RiInformationLine,
} from '@remixicon/react';

import type { EntityAlertType } from './EntityAlertTypes';

const TAB_ATTENTION_ICON_PX = 14;

/** Same tokens RHDH applies to `.bui-AlertIcon` (PatternFly status borders). */
const TAB_ATTENTION_COLOR: Record<EntityAlertType, string> = {
  critical: 'var(--bui-border-danger)',
  warning: 'var(--bui-border-warning)',
  info: 'var(--bui-border-info)',
};

const TAB_ATTENTION_LABEL: Record<EntityAlertType, string> = {
  critical: 'Critical',
  warning: 'Warning',
  info: 'Info',
};

/**
 * Severity icon shown beside an entity tab label until BUI
 * `HeaderNavTab.indicator` lands upstream.
 *
 * Glyphs and colors match `@backstage/ui` Alert (`icon`) as used by
 * {@link EntityAlert} after the RHDH PatternFly override (`.bui-AlertIcon`
 * uses `--bui-border-danger` / `--bui-border-warning` / `--bui-border-info`):
 * critical → danger `RiAlertLine`, warning → `RiErrorWarningLine`,
 * info → `RiInformationLine`.
 *
 * @internal
 */
export function EntityAlertTabAttentionIcon(props: { type: EntityAlertType }) {
  const iconProps = {
    size: TAB_ATTENTION_ICON_PX,
    'aria-hidden': true as const,
  };

  let icon;
  switch (props.type) {
    case 'critical':
      icon = <RiAlertLine {...iconProps} />;
      break;
    case 'warning':
      icon = <RiErrorWarningLine {...iconProps} />;
      break;
    case 'info':
      icon = <RiInformationLine {...iconProps} />;
      break;
    default: {
      const _exhaustive: never = props.type;
      return _exhaustive;
    }
  }

  return (
    <Box
      aria-label={TAB_ATTENTION_LABEL[props.type]}
      as="span"
      data-testid={`entity-tab-attention-${props.type}`}
      display="flex"
      ml="0.5"
      style={{
        alignItems: 'center',
        color: TAB_ATTENTION_COLOR[props.type],
        display: 'inline-flex',
        height: TAB_ATTENTION_ICON_PX,
        lineHeight: 1,
        verticalAlign: 'text-bottom',
        width: TAB_ATTENTION_ICON_PX,
      }}
    >
      {icon}
    </Box>
  );
}
