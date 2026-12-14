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

import type { StepTypeIconShape } from './stepTypeCatalog';
import styles from './StepTypeIcon.module.css';
import { STEP_SHAPE_GEOMETRY, type StepShapeKind } from './stepTypeShapes';

export type StepTypeIconProps = {
  shape: StepTypeIconShape;
  /** Stroke color. */
  color: string;
  /** Accessible name (type label). */
  label: string;
  /** Details / Add-step icons are 14×14. */
  size?: number;
};

/** Outline stroke via currentColor so PF/BUI tokens resolve reliably. */
const strokeProps = {
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 1.4,
  vectorEffect: 'non-scaling-stroke' as const,
};

const geometryBody = (
  shape: StepShapeKind,
): { viewBox: string; body: ReactNode } => {
  const geo = STEP_SHAPE_GEOMETRY[shape];
  if (geo.element === 'circle') {
    return {
      viewBox: geo.viewBox,
      body: <circle cx={geo.cx} cy={geo.cy} r={geo.r} {...strokeProps} />,
    };
  }
  if (geo.element === 'path') {
    return {
      viewBox: geo.viewBox,
      body: <path d={geo.path} {...strokeProps} />,
    };
  }
  if (geo.element === 'callback') {
    return {
      viewBox: geo.viewBox,
      body: (
        <g>
          <rect x="8" y="6" width="184" height="108" rx="6" {...strokeProps} />
          <line x1="32" y1="6" x2="32" y2="114" {...strokeProps} />
          <line x1="168" y1="6" x2="168" y2="114" {...strokeProps} />
        </g>
      ),
    };
  }
  return {
    viewBox: geo.viewBox,
    body: <polygon points={geo.points} {...strokeProps} />,
  };
};

/**
 * Outlined SWF state glyphs (stroke, not fill).
 */
export const StepTypeIcon = ({
  shape,
  color,
  label,
  size = 14,
}: StepTypeIconProps) => {
  const svgProps = {
    width: size,
    height: size,
    className: styles.icon,
    'aria-hidden': true as const,
  };

  let body: ReactNode;
  let viewBox = '0 0 200 120';

  switch (shape) {
    case 'callback':
    case 'event':
    case 'inject':
    case 'switch':
    case 'parallel':
    case 'foreach':
    case 'sleep': {
      const geo = geometryBody(shape);
      viewBox = geo.viewBox;
      body = geo.body;
      break;
    }
    case 'operation':
      viewBox = '0 0 14 14';
      body = (
        <rect
          x="1.2"
          y="3.2"
          width="11.6"
          height="7.6"
          rx="2"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.3}
        />
      );
      break;
    default:
      body = null;
  }

  return (
    <span className={styles.wrap} title={label} style={{ color }}>
      <svg {...svgProps} viewBox={viewBox}>
        {body}
      </svg>
    </span>
  );
};
