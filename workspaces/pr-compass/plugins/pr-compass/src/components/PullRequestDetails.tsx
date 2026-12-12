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

import { ButtonLink, Text } from '@backstage/ui';
import type { PullRequest } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  PullRequestStatus,
  relativeTime,
  RepositoryLink,
} from './pullRequestDisplay';
import { SidePanel } from './SidePanel';
import styles from './PullRequestPanels.module.css';

export function PullRequestDetails({
  pr,
  onClose,
}: {
  pr: PullRequest;
  onClose: () => void;
}) {
  const author = pr.author.displayName || pr.author.username;
  return (
    <SidePanel
      title={
        <>
          {pr.title} #{pr.number}
          <Text
            as="span"
            variant="body-small"
            className={styles.detailRepository}
          >
            <RepositoryLink host={pr.host} name={pr.repo} />
          </Text>
        </>
      }
      isOpen
      onOpenChange={open => {
        if (!open) onClose();
      }}
      footer={
        <ButtonLink href={pr.url} target="_blank" rel="noopener noreferrer">
          Open in GitHub
        </ButtonLink>
      }
    >
      <dl className={styles.prDetails}>
        <dt>Status</dt>
        <dd>
          <PullRequestStatus badge={pr.badge} />
        </dd>
        <dt>Source</dt>
        <dd>{pr.host === 'github.com' ? 'GitHub' : `GitHub · ${pr.host}`}</dd>
        <dt>Author</dt>
        <dd>{author}</dd>
        <dt>Last updated</dt>
        <dd>
          <time
            dateTime={pr.updatedAt}
            title={new Date(pr.updatedAt).toLocaleString()}
          >
            {relativeTime(pr.updatedAt)}
          </time>
        </dd>
      </dl>
    </SidePanel>
  );
}
