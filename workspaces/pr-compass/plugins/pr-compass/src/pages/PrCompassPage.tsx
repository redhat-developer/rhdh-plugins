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

import { useEffect, useState, type ReactNode } from 'react';
import { useApi } from '@backstage/frontend-plugin-api';
import { Text } from '@backstage/ui';
import type { Source } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { prCompassApiRef } from '../api/prCompassApi';
import {
  LoadingPullRequests,
  PullRequests,
  Notice,
  RequestError,
} from '../components/PullRequests';
import { RepositorySources } from '../components/pullRequestDisplay';
import styles from '../components/PullRequests.module.css';

type SourceState =
  | { status: 'loading' }
  | { status: 'ready'; data: Source[] }
  | { status: 'error'; error: unknown };

export function PrCompassPage() {
  const api = useApi(prCompassApiRef);
  const [sources, setSources] = useState<SourceState>({
    status: 'loading',
  });
  const [sourceRevision, setSourceRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setSources({ status: 'loading' });
    api.getSources(controller.signal).then(
      data => {
        if (!controller.signal.aborted) setSources({ status: 'ready', data });
      },
      error => {
        if (!controller.signal.aborted) setSources({ status: 'error', error });
      },
    );
    return () => controller.abort();
  }, [api, sourceRevision]);

  let content: ReactNode;
  if (sources.status === 'loading') {
    content = <LoadingPullRequests />;
  } else if (sources.status === 'error') {
    content = (
      <RequestError
        error={sources.error}
        retry={() => setSourceRevision(n => n + 1)}
      />
    );
  } else if (sources.data.length) {
    content = (
      <RepositorySources.Provider value={sources.data}>
        <PullRequests sources={sources.data} />
      </RepositorySources.Provider>
    );
  } else {
    content = (
      <Notice>
        <Text>No GitHub source is configured for PR Compass.</Text>
        <Text color="secondary">
          Ask an administrator to enable a GitHub integration and pull request
          provider.
        </Text>
      </Notice>
    );
  }

  return <main className={styles.page}>{content}</main>;
}
