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

import { stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { useEffect, useState } from 'react';
import { CHAT_AGENT_TYPE } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';
import { getAgentInference, isChatAgent } from '../../utils/entityFields';

export type ChatAgent = {
  ref: string;
  title: string;
  description?: string;
  inference?: ReturnType<typeof getAgentInference>;
};

export function useChatAgents() {
  const catalog = useApi(catalogApiRef);
  const [agents, setAgents] = useState<ChatAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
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
          setAgents(
            result.items
              .filter(isChatAgent)
              .map(entity => ({
                ref: stringifyEntityRef(entity),
                title: entity.metadata.title?.trim() || entity.metadata.name,
                description: entity.metadata.description,
                inference: getAgentInference(entity),
              }))
              .sort((a, b) => a.title.localeCompare(b.title)),
          );
          setLoading(false);
        },
        () => {
          if (!active) return;
          setError(true);
          setLoading(false);
        },
      );
    return () => {
      active = false;
    };
  }, [catalog, revision]);

  return {
    agents,
    loading,
    error,
    retry: () => setRevision(value => value + 1),
  };
}
