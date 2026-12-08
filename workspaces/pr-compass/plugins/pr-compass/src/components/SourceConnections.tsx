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

import { useState } from 'react';
import { useApi } from '@backstage/frontend-plugin-api';
import { Button, Text } from '@backstage/ui';
import {
  SourceErrorCodes,
  type Source,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { prCompassApiRef, type ConnectionStatus } from '../api/prCompassApi';
import { SidePanel } from './SidePanel';
import styles from './PullRequestPanels.module.css';

type ConnectionAttempt = {
  sourceId: string;
  status: 'connecting' | 'failed';
};

const actionLabels = {
  connect: 'Connect GitHub',
  reconnect: 'Reconnect',
  retry: 'Retry',
};

function sourceNotice(
  title: string,
  error: NonNullable<ConnectionStatus['error']>,
): {
  title: string;
  action?: keyof typeof actionLabels;
  description?: string;
} {
  switch (error) {
    case SourceErrorCodes.SCM_SESSION_REQUIRED:
      return { title: `${title} is disconnected.`, action: 'connect' };
    case SourceErrorCodes.UNAUTHORIZED:
      return {
        title: `${title} rejected your GitHub session.`,
        action: 'reconnect',
        description:
          'If GitHub keeps rejecting the session, renew this host’s OAuth session in Developer Hub.',
      };
    case 'SHARED_CREDENTIAL':
      return {
        title: `Configure a separate GitHub OAuth provider for ${title}. Multiple hosts returned the same credential.`,
      };
    case 'CREDENTIAL_LOOKUP_FAILED':
      return {
        title: `Developer Hub couldn’t obtain credentials for ${title}. Check this host’s SCM authentication configuration.`,
        action: 'retry',
      };
    case SourceErrorCodes.FORBIDDEN:
      return {
        title: `You don’t have permission to read pull requests from ${title}.`,
      };
    case SourceErrorCodes.RATE_LIMITED:
      return {
        title: `${title} reached its rate limit. Retry later.`,
        action: 'retry',
      };
    default:
      return {
        title: `Couldn’t load pull requests from ${title}.`,
        action: 'retry',
      };
  }
}

export function SourceConnections({
  isOpen,
  onOpenChange,
  sources,
  statuses,
  reload,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  sources: Source[];
  statuses: ConnectionStatus[];
  reload: () => void;
}) {
  const api = useApi(prCompassApiRef);
  const [attempt, setAttempt] = useState<ConnectionAttempt>();

  async function connect(source: Source) {
    setAttempt({ sourceId: source.id, status: 'connecting' });
    try {
      await api.connect(source);
      setAttempt(undefined);
      reload();
    } catch {
      setAttempt({ sourceId: source.id, status: 'failed' });
    }
  }

  return (
    <SidePanel
      title="Source connections"
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <ul className={styles.connectionList}>
        {sources.map(source => {
          const status = statuses.find(item => item.sourceId === source.id);
          const notice =
            status?.error && sourceNotice(source.title, status.error);
          const action = status ? notice?.action : 'retry';
          const connecting = attempt?.status === 'connecting';
          const isCurrent = attempt?.sourceId === source.id;

          return (
            <li key={source.id}>
              <Text as="span" weight="bold">
                {source.title}
              </Text>
              {source.title !== source.host && (
                <Text as="span" color="secondary" variant="body-small">
                  {source.host}
                </Text>
              )}
              <Text as="span">
                {notice?.title ??
                  (status ? 'Connected' : 'Connection status unavailable')}
              </Text>
              {status?.truncated && (
                <Text as="span" color="secondary">
                  This source reached its pull request limit.
                </Text>
              )}
              {notice?.description && (
                <Text as="span" color="secondary">
                  {notice.description}
                </Text>
              )}
              {isCurrent && attempt?.status === 'failed' && (
                <Text as="span" role="alert">
                  The GitHub connection was not completed. Try again.
                </Text>
              )}
              {action && (
                <Button
                  size="small"
                  variant="secondary"
                  isPending={connecting && isCurrent}
                  isDisabled={action !== 'retry' && connecting && !isCurrent}
                  onPress={
                    action === 'retry' ? reload : () => void connect(source)
                  }
                >
                  {actionLabels[action]}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </SidePanel>
  );
}
