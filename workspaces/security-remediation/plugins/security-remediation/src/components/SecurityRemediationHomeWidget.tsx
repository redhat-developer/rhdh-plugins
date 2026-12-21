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
import { Alert, Button, ButtonLink, Flex, Link, Text } from '@backstage/ui';
import type {
  SecurityRemediationCoverage,
  SecurityRemediationCoverageRow,
  SecurityRemediationSummary,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { securityRemediationApiRef } from '../api';
import { formatTimestamp } from '../utils/format';
import styles from './SecurityRemediationHomeWidget.module.css';

const RECENT_COMPONENT_LIMIT = 2;

type ConfirmedRow = SecurityRemediationCoverageRow & { sbomId: string };

interface RecentComponent {
  row: ConfirmedRow;
  summary?: SecurityRemediationSummary;
}

interface WidgetState {
  loading: boolean;
  coverage?: SecurityRemediationCoverage;
  recent: RecentComponent[];
  error?: Error;
}

function ingestedAt(row: SecurityRemediationCoverageRow): number {
  const value = Date.parse(row.sbomIngestedAt ?? '');
  return Number.isFinite(value) ? value : 0;
}

function isConfirmed(row: SecurityRemediationCoverageRow): row is ConfirmedRow {
  return row.state === 'connected' && Boolean(row.sbomId);
}

function recentConnectedRows(
  coverage: SecurityRemediationCoverage,
): ConfirmedRow[] {
  return coverage.rows
    .filter(isConfirmed)
    .sort(
      (a, b) =>
        ingestedAt(b) - ingestedAt(a) || a.entityRef.localeCompare(b.entityRef),
    )
    .slice(0, RECENT_COMPONENT_LIMIT);
}

function entityHref(entityRef: string): string {
  const [kind, rest] = entityRef.split(':');
  const [namespace, name] = (rest ?? '').split('/');
  return `/catalog/${encodeURIComponent(namespace)}/${encodeURIComponent(
    kind,
  )}/${encodeURIComponent(name)}/security-remediation`;
}

function severeCount(summary: SecurityRemediationSummary): number {
  return summary.findings.filter(
    finding => finding.severity === 'critical' || finding.severity === 'high',
  ).length;
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className={styles.metric}>
      <Text variant="body-small" color="secondary">
        {label}
      </Text>
      <Text variant="title-large" weight="bold">
        {value}
      </Text>
      <Text variant="body-x-small" color="secondary">
        {detail}
      </Text>
    </div>
  );
}

/** Homepage snapshot of catalog-to-SBOM connections and recent findings. */
export function SecurityRemediationHomeWidget() {
  const client = useApi(securityRemediationApiRef);
  const [request, setRequest] = useState(0);
  const [state, setState] = useState<WidgetState>({
    loading: true,
    recent: [],
  });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, recent: [] });

    async function load() {
      try {
        const coverage = await client.getCoverage();
        const rows = recentConnectedRows(coverage);
        const results = await Promise.allSettled(
          rows.map(row => client.getSummary(row.entityRef, row.sbomId)),
        );
        if (!cancelled) {
          setState({
            loading: false,
            coverage,
            recent: rows.map((row, index) => ({
              row,
              summary:
                results[index].status === 'fulfilled'
                  ? results[index].value
                  : undefined,
            })),
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            loading: false,
            recent: [],
            error: error instanceof Error ? error : new Error(String(error)),
          });
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [client, request]);

  const { coverage, recent, error, loading } = state;
  const sourceUnavailable =
    coverage?.sources.some(source => source.status === 'unavailable') ?? false;
  const inventoryEmpty =
    coverage !== undefined && !sourceUnavailable && coverage.totals.sboms === 0;
  const componentRows = coverage?.rows ?? [];
  const totals = coverage?.totals;
  // Same definitions as the coverage page: `matched` is confirmed plus the
  // matches that still need confirmation; `connected` is strictly confirmed.
  const matched =
    totals?.matched ??
    componentRows.filter(
      row =>
        row.state === 'connected' ||
        row.state === 'unbound' ||
        row.state === 'ambiguous',
    ).length;
  const confirmed =
    totals?.connected ??
    componentRows.filter(row => row.state === 'connected').length;
  const needsConfirmation = Math.max(0, matched - confirmed);
  const findingsFailed = recent.some(item => !item.summary);
  const highCritical = recent.reduce(
    (sum, item) => sum + (item.summary ? severeCount(item.summary) : 0),
    0,
  );

  return (
    <Flex direction="column" gap="4" className={styles.widget}>
      {loading ? (
        <Alert
          isPending
          title="Loading Security remediation component health"
        />
      ) : null}
      {error ? (
        <Alert
          status="danger"
          title="Could not load Security remediation component health"
          description={error.message}
          customActions={
            <Button
              variant="secondary"
              size="small"
              onPress={() => setRequest(current => current + 1)}
            >
              Retry
            </Button>
          }
        />
      ) : null}

      {coverage && sourceUnavailable ? (
        <Alert
          status="warning"
          title="SBOM source unavailable"
          description="Coverage and findings could not be loaded from Trustify/TPA."
          customActions={
            <ButtonLink
              href="/security-remediation/coverage"
              variant="secondary"
            >
              View coverage
            </ButtonLink>
          }
        />
      ) : null}

      {coverage && inventoryEmpty ? (
        <Alert
          status="info"
          title="No SBOMs ingested yet"
          description="Coverage and findings appear once Trustify/TPA has SBOMs."
          customActions={
            <ButtonLink
              href="/security-remediation/coverage"
              variant="secondary"
            >
              View coverage
            </ButtonLink>
          }
        />
      ) : null}

      {coverage && !sourceUnavailable && !inventoryEmpty ? (
        <>
          <div className={styles.metrics}>
            <Metric
              label="SBOM coverage"
              value={`${matched} / ${componentRows.length}`}
              detail={
                needsConfirmation > 0
                  ? `${confirmed} confirmed · ${needsConfirmation} to confirm`
                  : `${confirmed} confirmed`
              }
            />
            <Metric
              label="High / critical findings"
              value={
                findingsFailed || recent.length === 0
                  ? '—'
                  : String(highCritical)
              }
              detail={
                recent.length === 0
                  ? 'No confirmed SBOMs to inspect'
                  : `In ${recent.length} most recent confirmed ${
                      recent.length === 1 ? 'SBOM' : 'SBOMs'
                    }`
              }
            />
          </div>

          {coverage.inventory?.truncated ? (
            <Alert
              status="warning"
              title="SBOM inventory incomplete"
              description="Connection counts and recent findings may be incomplete."
            />
          ) : null}
          {findingsFailed ? (
            <Alert
              status="warning"
              title="Some findings could not be loaded"
              description="Vulnerability results are unavailable for one or more recent components."
            />
          ) : null}

          <Flex justify="between" align="center" gap="2">
            <Text variant="body-large" weight="bold">
              Recent ingestions
            </Text>
            <Link href="/security-remediation/coverage">View coverage</Link>
          </Flex>

          {recent.length > 0 ? (
            <ul className={styles.list}>
              {recent.map(({ row, summary }) => (
                <li key={row.entityRef} className={styles.listItem}>
                  <div className={styles.componentDetails}>
                    <Link href={entityHref(row.entityRef)}>
                      {row.title ?? row.name}
                    </Link>
                    <Text variant="body-x-small" color="secondary">
                      SBOM ingested {formatTimestamp(row.sbomIngestedAt)}
                    </Text>
                  </div>
                  <Text
                    variant="body-small"
                    color={
                      summary && severeCount(summary) > 0
                        ? 'danger'
                        : 'secondary'
                    }
                  >
                    {!summary
                      ? 'Findings unavailable'
                      : `${severeCount(summary)} high/critical of ${
                          summary.findings.length
                        } findings`}
                  </Text>
                </li>
              ))}
            </ul>
          ) : (
            <Text variant="body-small" color="secondary">
              No catalog components have a confirmed SBOM binding yet.
            </Text>
          )}
        </>
      ) : null}
    </Flex>
  );
}
