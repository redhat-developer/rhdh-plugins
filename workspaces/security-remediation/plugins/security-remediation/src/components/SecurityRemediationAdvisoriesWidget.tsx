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

import { useEffect, useState } from 'react';

import { useApi } from '@backstage/core-plugin-api';
import { Alert, Flex, Link, Text } from '@backstage/ui';
import type { SecurityRemediationCoverage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { securityRemediationApiRef } from '../api';
import { formatTimestamp } from '../utils/format';
import styles from './SecurityRemediationHomeWidget.module.css';

/** New and latest advisories from the security source. */
export function SecurityRemediationAdvisoriesWidget() {
  const client = useApi(securityRemediationApiRef);
  const [coverage, setCoverage] = useState<SecurityRemediationCoverage>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    client
      .getCoverage()
      .then(result => {
        if (!cancelled) {
          setCoverage(result);
          setLoading(false);
        }
      })
      .catch(loadError => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError
              : new Error(String(loadError)),
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  const advisories = coverage?.sourceSummary?.advisories;
  const latest = advisories?.latestPublished ?? [];

  return (
    <Flex direction="column" gap="4" className={styles.widget}>
      {loading ? <Alert isPending title="Loading advisories" /> : null}
      {error ? (
        <Alert
          status="danger"
          title="Could not load advisories"
          description={error.message}
        />
      ) : null}

      {advisories ? (
        <>
          <div className={styles.metric}>
            <Text variant="body-small" color="secondary">
              New advisories (7d)
            </Text>
            <Text variant="title-large" weight="bold">
              {advisories.recent}
            </Text>
            <Text variant="body-x-small" color="secondary">
              {advisories.total} advisories in source
            </Text>
          </div>

          <Text variant="body-small" color="secondary">
            {advisories.recent === 0
              ? 'No new advisories in the last 7 days.'
              : `${advisories.recent} advisories published in the last 7 days.`}
          </Text>

          {latest.length > 0 ? (
            <>
              <Flex justify="between" align="center" gap="2">
                <Text variant="body-large" weight="bold">
                  Latest advisories
                </Text>
                <Text variant="body-x-small" color="secondary">
                  {latest.length} shown
                </Text>
              </Flex>
              <ul className={styles.list}>
                {latest.slice(0, 5).map(advisory => (
                  <li key={advisory.identifier} className={styles.listItem}>
                    <div className={styles.componentDetails}>
                      {advisory.url ? (
                        <Link
                          href={advisory.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {advisory.identifier}
                        </Link>
                      ) : (
                        <Text variant="body-small" weight="bold">
                          {advisory.identifier}
                        </Text>
                      )}
                      {advisory.title ? (
                        <Text variant="body-x-small" color="secondary">
                          {advisory.title}
                        </Text>
                      ) : null}
                    </div>
                    <Text variant="body-x-small" color="secondary">
                      {formatTimestamp(advisory.publishedAt)}
                    </Text>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Text variant="body-small" color="secondary">
              No advisories have been ingested yet.
            </Text>
          )}
        </>
      ) : null}

      {!loading && !error && !advisories ? (
        <Text variant="body-small" color="secondary">
          Advisory inventory unavailable for this source.
        </Text>
      ) : null}
    </Flex>
  );
}
