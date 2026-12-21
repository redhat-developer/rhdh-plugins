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

import ToolCall from '@patternfly/chatbot/dist/dynamic/ToolCall';
import { Alert } from '@patternfly/react-core';

import type { ChatTurnData } from '../../../hooks/useChatRun';
import { useTranslation } from '../../../hooks/useTranslation';
import { ChatMessage } from './ChatMessage';
import styles from './ChatTranscript.module.css';

export function ChatTurn({ turn }: { turn: ChatTurnData }) {
  const { t } = useTranslation();
  return (
    <div className={styles.turn}>
      <ChatMessage sender="user" content={turn.query} />
      {turn.simulated && (
        <div role="status" className={styles.activity}>
          <p className={styles.runStatus}>
            {t('chat.submitted')} {t('chat.simulatedReply')}
          </p>
          <ToolCall
            titleText={t('chat.previewToolComplete')}
            isLoading={turn.status === 'running' && !turn.answer}
            loadingText={t('chat.previewToolRunning')}
            actions={[]}
          />
        </div>
      )}
      {(turn.answer || turn.status === 'running') && (
        <ChatMessage
          sender="bot"
          name={turn.agent}
          content={turn.answer}
          timestamp={turn.timestamp}
          running={turn.status === 'running'}
        />
      )}
      {turn.status === 'submitted' && (
        <p className={styles.runStatus} role="status">
          {t('chat.submitted')}
        </p>
      )}
      {turn.status === 'error' && (
        <Alert isInline variant="danger" title={t('chat.runError')} />
      )}
    </div>
  );
}
