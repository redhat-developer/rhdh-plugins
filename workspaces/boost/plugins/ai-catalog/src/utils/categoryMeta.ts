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

import type { RemixiconComponentType } from '@remixicon/react';
import { CHAT_AGENT_TYPE } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';
import {
  RiBrainLine,
  RiDatabase2Line,
  RiMagicLine,
  RiRobotLine,
  RiServerLine,
  RiShieldCheckLine,
  RiToolsLine,
} from '@remixicon/react';

export interface CategoryMeta {
  label: string;
  icon: RemixiconComponentType;
  color: string;
}

const categoryMetaMap: Record<string, CategoryMeta> = {
  skill: {
    label: 'Skills',
    icon: RiMagicLine,
    color: 'var(--ai-catalog-color-skill, #4ade80)',
  },
  rule: {
    label: 'Rules',
    icon: RiShieldCheckLine,
    color: 'var(--ai-catalog-color-rule, #c084fc)',
  },
  'mcp-server': {
    label: 'MCP Servers',
    icon: RiServerLine,
    color: 'var(--ai-catalog-color-mcp-server, #38bdf8)',
  },
  agent: {
    label: 'Agents',
    icon: RiRobotLine,
    color: 'var(--ai-catalog-color-agent, #60a5fa)',
  },
  'ai-model-server': {
    label: 'Model Servers',
    icon: RiServerLine,
    color: 'var(--ai-catalog-color-model-server, #f472b6)',
  },
  'ai-tool': {
    label: 'Tools',
    icon: RiToolsLine,
    color: 'var(--ai-catalog-color-tool, #fb923c)',
  },
  'vector-store': {
    label: 'Vector Stores',
    icon: RiDatabase2Line,
    color: 'var(--ai-catalog-color-vector-store, #2dd4bf)',
  },
};

const fallbackMeta: CategoryMeta = {
  label: 'Unknown',
  icon: RiBrainLine,
  color: 'var(--ai-catalog-color-unknown, #6b7280)',
};

export function getCategoryType(specType: string | undefined) {
  const type = specType?.toLowerCase();
  return type === CHAT_AGENT_TYPE ? 'agent' : type;
}

export function getCategoryMeta(specType: string | undefined): CategoryMeta {
  const type = getCategoryType(specType);
  return (type && categoryMetaMap[type]) || fallbackMeta;
}
