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

import { createContext, useContext } from 'react';
import { ButtonLink, Link, Text } from '@backstage/ui';
import {
  PullRequestBadges,
  type PullRequestBadge,
  type Source,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiGitPullRequestLine,
  RiGithubLine,
  RiLoader4Line,
} from '@remixicon/react';
import styles from './PullRequests.module.css';

export const badgeLabels = {
  all: {
    label: 'All pull requests',
    shortLabel: 'All',
    icon: RiGitPullRequestLine,
  },
  [PullRequestBadges.NeedsReview]: {
    label: 'Needs your input',
    shortLabel: 'Needs input',
    icon: RiErrorWarningLine,
  },
  [PullRequestBadges.InProgress]: {
    label: 'In progress',
    shortLabel: 'In progress',
    icon: RiLoader4Line,
  },
  [PullRequestBadges.MergeReady]: {
    label: 'Merge-ready',
    shortLabel: 'Merge-ready',
    icon: RiCheckboxCircleLine,
  },
};
export const tabKeys: Array<'all' | PullRequestBadge> = [
  'all',
  ...Object.values(PullRequestBadges),
];

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const duration = (unit: string) =>
  new Intl.NumberFormat(undefined, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
  });
const durations = {
  minute: duration('minute'),
  hour: duration('hour'),
  day: duration('day'),
};

function elapsedTime(timestamp: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(timestamp)) / 60_000),
  );
  if (!Number.isFinite(minutes)) return undefined;
  if (minutes < 60) return { amount: minutes, unit: 'minute' } as const;
  if (minutes < 1_440)
    return { amount: Math.floor(minutes / 60), unit: 'hour' } as const;
  return { amount: Math.floor(minutes / 1_440), unit: 'day' } as const;
}

export function relativeTime(timestamp: string) {
  const age = elapsedTime(timestamp);
  if (!age) return 'unknown';
  if (age.amount === 0) return 'just now';
  return relative.format(-age.amount, age.unit);
}

export function activityAge(timestamp: string) {
  const age = elapsedTime(timestamp);
  if (!age) return '—';
  return durations[age.unit].format(age.amount);
}

export const RepositorySources = createContext<Source[]>([]);

export function RepositoryLink({
  host,
  name,
  label = name,
  iconOnly = false,
}: {
  host: string;
  name: string;
  label?: string;
  iconOnly?: boolean;
}) {
  const sources = useContext(RepositorySources);
  const baseUrl =
    sources.find(source => source.host === host)?.baseUrl ?? `https://${host}`;
  const path = name.split('/').map(encodeURIComponent).join('/');
  const link = {
    href: `${baseUrl.replace(/\/+$/, '')}/${path}`,
    target: '_blank',
    rel: 'noopener noreferrer',
  };
  return iconOnly ? (
    <ButtonLink
      {...link}
      className={styles.githubAction}
      size="small"
      variant="tertiary"
      aria-label={`Open ${name} on ${host} (new tab)`}
    >
      <RiGithubLine aria-hidden />
    </ButtonLink>
  ) : (
    <Link {...link} className={styles.repositoryLink}>
      {label}
    </Link>
  );
}

export function PullRequestStatus({ badge }: { badge: PullRequestBadge }) {
  const { label, icon: Icon } = badgeLabels[badge];
  return (
    <div className={styles.status}>
      <Icon className={styles[badge]} aria-hidden />
      <Text as="span" variant="body-small">
        {label}
      </Text>
    </div>
  );
}
