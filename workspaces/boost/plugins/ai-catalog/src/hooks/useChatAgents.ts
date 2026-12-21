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

import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { useEffect, useState } from 'react';
import { CHAT_AGENT_TYPE } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';
import { getAgentInference, isChatAgent } from '../utils/entityFields';

export type ChatAgent = {
  ref: string;
  title: string;
  description?: string;
  inference?: ReturnType<typeof getAgentInference>;
};

function getChatAgents(entities: Entity[]): ChatAgent[] {
  return entities
    .filter(isChatAgent)
    .map(entity => ({
      ref: stringifyEntityRef(entity),
      title: entity.metadata.title?.trim() || entity.metadata.name,
      description: entity.metadata.description,
      inference: getAgentInference(entity),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function useChatAgents(initialAgentRef: string) {
  const catalog = useApi(catalogApiRef);
  const [agentRef, select] = useState(initialAgentRef);
  const [agents, setAgents] = useState<ChatAgent[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    catalog
      .getEntities({
        filter: { kind: 'AiResource', 'spec.type': CHAT_AGENT_TYPE },
        fields: [
          'kind',
          'metadata.name',
          'metadata.namespace',
          'metadata.title',
          'metadata.description',
          'spec.type',
          'spec.inferenceProvider',
        ],
      })
      .then(
        result => {
          if (!active) return;
          setAgents(getChatAgents(result.items));
          setStatus('ready');
        },
        () => {
          if (active) setStatus('error');
        },
      );
    return () => {
      active = false;
    };
  }, [catalog, retryCount]);

  const selected = agents.find(agent => agent.ref === agentRef);
  return {
    agents,
    selected,
    select,
    missing: !!agentRef && status === 'ready' && !selected,
    loading: status === 'loading',
    error: status === 'error',
    retry: () => setRetryCount(value => value + 1),
  };
}

export type ChatAgents = ReturnType<typeof useChatAgents>;
