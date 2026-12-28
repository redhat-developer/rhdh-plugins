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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { useApi } from '@backstage/core-plugin-api';
import { usePermission } from '@backstage/plugin-permission-react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  Container,
  Flex,
  Grid,
  Link,
  Table,
  Text,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';
import {
  securityRemediationSbomReadPermission,
  type SecurityRemediationCoverage,
  type SecurityRemediationCoverageRow,
  type SecurityRemediationOrphanSbom,
  type SecurityRemediationRisk,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { securityRemediationApiRef } from '../api';
import { SBOM_INGEST_DOCS_URL, SOURCE_CONFIG_DOCS_URL } from '../constants';
import { formatTimestamp } from '../utils/format';
import { humanizeSourceError, sourceLabel } from '../utils/sourceError';
import {
  CoverageComponentTable,
  RiskChips,
  ecosystemLabel,
  type CoverageComponentRow,
} from './CoverageComponentTable';
import { CoverageBindingHelpDialog } from './CoverageBindingHelpDialog';
import { CoverageConfirmDialog } from './CoverageConfirmDialog';
import { CoverageMetadataDialog } from './CoverageMetadataDialog';
import { CoverageSourceState } from './CoverageSourceState';
import { SourceConfigHelpDialog } from './SourceConfigHelpDialog';

type CoverageFilter =
  | 'all'
  | 'confirmed'
  | 'needs-verification'
  | 'not-covered'
  | 'unclassified';

function matchesFilter(
  row: SecurityRemediationCoverageRow,
  filter: CoverageFilter,
): boolean {
  switch (filter) {
    case 'confirmed':
      return row.state === 'connected';
    case 'needs-verification':
      return row.state === 'unbound' || row.state === 'ambiguous';
    case 'not-covered':
      return (
        row.state === 'not-connected' ||
        row.state === 'broken-binding' ||
        row.state === 'unknown-ecosystem'
      );
    case 'unclassified':
      return row.ecosystem === 'unknown';
    default:
      return true;
  }
}

const COMPONENT_LABEL_KEYS = [
  'component',
  'backstage.io/component',
  'backstage-component',
  'security-remediation.io/component',
];

function CoverageBar({
  connected,
  unconfirmed,
  notCovered,
}: {
  connected: number;
  unconfirmed: number;
  notCovered: number;
}) {
  const total = connected + unconfirmed + notCovered;
  if (total === 0) {
    return null;
  }
  const segment = (value: number, color: string) => (
    <div
      style={{
        width: `${(value / total) * 100}%`,
        background: color,
        height: '100%',
      }}
    />
  );
  return (
    <div
      aria-label={`${connected} confirmed, ${unconfirmed} need confirmation, ${notCovered} not covered`}
      style={{
        display: 'flex',
        height: 10,
        width: '100%',
        borderRadius: 999,
        overflow: 'hidden',
        background: '#d2d2d2',
      }}
    >
      {segment(connected, '#3e8635')}
      {segment(unconfirmed, '#f0ab00')}
      {segment(notCovered, '#c9190b')}
    </div>
  );
}

const FILTER_LABEL: Record<CoverageFilter, string> = {
  all: 'all components',
  confirmed: 'confirmed',
  'needs-verification': 'needs confirmation',
  'not-covered': 'not covered',
  unclassified: 'unclassified',
};

const LEGEND_COLOR = {
  confirmed: '#3e8635',
  'needs-verification': '#f0ab00',
  'not-covered': '#c9190b',
} as const;

function CoverageLegend({
  confirmed,
  unconfirmed,
  notCovered,
  filter,
  onToggle,
}: {
  confirmed: number;
  unconfirmed: number;
  notCovered: number;
  filter: CoverageFilter;
  onToggle: (next: CoverageFilter) => void;
}) {
  const items = [
    { id: 'confirmed' as const, label: 'Confirmed', count: confirmed },
    {
      id: 'needs-verification' as const,
      label: 'Needs confirmation',
      count: unconfirmed,
    },
    { id: 'not-covered' as const, label: 'Not covered', count: notCovered },
  ];
  return (
    <Flex gap="2" style={{ flexWrap: 'wrap' }} align="center">
      {items.map(item => {
        const isActive = filter === item.id;
        const content = (
          <Flex gap="1" align="center">
            <div
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background:
                  item.count === 0 ? '#d2d2d2' : LEGEND_COLOR[item.id],
                flexShrink: 0,
              }}
            />
            <Text variant="body-small" weight="bold">
              {isActive ? 'Show all components' : item.label}
            </Text>
            {isActive ? null : <Text variant="body-small">{item.count}</Text>}
          </Flex>
        );
        if (item.count === 0) {
          return (
            <Flex key={item.id} gap="1" align="center">
              {content}
            </Flex>
          );
        }
        return (
          <Button
            key={item.id}
            variant="tertiary"
            size="small"
            aria-pressed={isActive}
            aria-label={
              isActive ? 'Show all components' : `${item.label} ${item.count}`
            }
            onPress={() => onToggle(item.id)}
          >
            {content}
          </Button>
        );
      })}
    </Flex>
  );
}

function StatBlock({
  value,
  label,
  extra,
}: {
  value: ReactNode;
  label: string;
  extra?: ReactNode;
}) {
  return (
    <Flex direction="column" gap="1" style={{ minWidth: 140 }}>
      <Text variant="title-large" weight="bold">
        {value}
      </Text>
      <Text variant="body-small" color="secondary">
        {label}
      </Text>
      {extra}
    </Flex>
  );
}

function BreakdownRow({
  title,
  count,
  detail,
  actionLabel,
  isActive,
  onPress,
}: {
  title: string;
  count: number;
  detail: string;
  actionLabel: string;
  isActive: boolean;
  onPress: () => void;
}) {
  return (
    <Flex direction="column" gap="1">
      <Flex justify="between" align="center" gap="3">
        <Flex gap="3" style={{ alignItems: 'baseline', minWidth: 0 }}>
          <Text
            variant="title-small"
            weight="bold"
            style={{ width: 40, textAlign: 'right', flexShrink: 0 }}
          >
            {count}
          </Text>
          <Text variant="body-medium" weight="bold">
            {title}
          </Text>
        </Flex>
        {count > 0 ? (
          <Button
            variant="tertiary"
            size="small"
            aria-pressed={isActive}
            onPress={onPress}
          >
            {actionLabel}
          </Button>
        ) : null}
      </Flex>
      <Text variant="body-small" color="secondary" style={{ paddingLeft: 52 }}>
        {detail}
      </Text>
    </Flex>
  );
}

function SourceLink({
  label,
  href,
  external = false,
}: {
  label?: string;
  href?: string;
  external?: boolean;
}) {
  if (!label) {
    return <Text variant="body-medium">—</Text>;
  }
  if (!href) {
    return <Text variant="body-medium">{label}</Text>;
  }
  return (
    <Link
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {label}
    </Link>
  );
}

function riskScore(risk?: SecurityRemediationRisk): number {
  if (!risk) {
    return 0;
  }
  return risk.critical * 4 + risk.high * 2 + risk.medium;
}

const orphanColumns: ColumnConfig<SecurityRemediationOrphanSbom>[] = [
  {
    id: 'name',
    label: 'SBOM',
    isRowHeader: true,
    cell: row => (
      <CellText
        title={row.name ?? row.id}
        description={row.documentId ?? row.id}
      />
    ),
  },
  {
    id: 'ingested',
    label: 'Ingested',
    cell: row => (
      <CellText
        title={formatTimestamp(row.ingestedAt)}
        description={
          row.builds && row.builds > 1 ? `${row.builds} builds` : undefined
        }
      />
    ),
  },
  {
    id: 'packages',
    label: 'Packages',
    cell: row => <CellText title={String(row.packageCount ?? 0)} />,
  },
  {
    id: 'risk',
    label: 'Risk',
    cell: row => (
      <Cell>
        <RiskChips risk={row.risk} />
      </Cell>
    ),
  },
];

type EcosystemRow = {
  id: string;
  ecosystem: string;
  total: number;
  matched: number;
  risk: SecurityRemediationRisk;
};

const ecosystemColumns: ColumnConfig<EcosystemRow>[] = [
  {
    id: 'ecosystem',
    label: 'Ecosystem',
    isRowHeader: true,
    cell: row => <CellText title={ecosystemLabel(row.ecosystem)} />,
  },
  {
    id: 'covered',
    label: 'With SBOM',
    cell: row => <CellText title={`${row.matched} of ${row.total}`} />,
  },
  {
    id: 'coverage',
    label: 'Coverage',
    cell: row => {
      const pct =
        row.total > 0 ? Math.round((row.matched / row.total) * 100) : 0;
      return (
        <Cell>
          <Flex align="center" gap="2">
            <div style={{ width: 72 }}>
              <CoverageBar
                connected={row.matched}
                unconfirmed={0}
                notCovered={Math.max(0, row.total - row.matched)}
              />
            </div>
            <Text variant="body-small">{pct}%</Text>
          </Flex>
        </Cell>
      );
    },
  },
  {
    id: 'risk',
    label: 'Risk',
    cell: row => (
      <Cell>
        <RiskChips risk={row.risk} />
      </Cell>
    ),
  },
];

function OrphanTable({
  orphans,
}: {
  orphans: SecurityRemediationOrphanSbom[];
}) {
  const { tableProps } = useTable({
    mode: 'complete',
    data: orphans,
    paginationOptions: {
      type: 'page',
      pageSize: 10,
      showPageSizeOptions: false,
    },
  });

  return (
    <Card>
      <CardHeader>
        <Flex direction="column" gap="1">
          <Text variant="title-small" weight="bold">
            Unclaimed SBOMs
          </Text>
          <Text variant="body-small" color="secondary">
            SBOMs in the source that no catalog component claims. High-risk
            unclaimed SBOMs are invisible to developers until they are attached.
          </Text>
        </Flex>
      </CardHeader>
      <CardBody>
        <Table columnConfig={orphanColumns} {...tableProps} />
      </CardBody>
    </Card>
  );
}

/** Catalog-to-SBOM coverage report. */
export function CoveragePage() {
  const client = useApi(securityRemediationApiRef);
  const readPermission = usePermission({
    permission: securityRemediationSbomReadPermission,
  });
  const canRead = readPermission.allowed;
  const [coverage, setCoverage] = useState<SecurityRemediationCoverage>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<CoverageFilter>('all');
  const [selectedEntityRef, setSelectedEntityRef] = useState<string>();
  const [confirmRow, setConfirmRow] = useState<CoverageComponentRow>();
  const [helpOpen, setHelpOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const orphanRef = useRef<HTMLDivElement>(null);
  const componentTableRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (refresh = false) => {
      setLoading(true);
      setError(undefined);
      try {
        setCoverage(await client.getCoverage(refresh));
      } catch (loadError) {
        const normalized =
          loadError instanceof Error ? loadError : new Error(String(loadError));
        if (typeof loadError === 'object' && loadError) {
          Object.assign(normalized, loadError);
        }
        setError(normalized);
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    if (readPermission.loading || !canRead) {
      return;
    }
    void load(true);
  }, [load, canRead, readPermission.loading]);

  const rows = useMemo<CoverageComponentRow[]>(
    () => (coverage?.rows ?? []).map(row => ({ ...row, id: row.entityRef })),
    [coverage],
  );
  const unavailableSources =
    coverage?.sources.filter(source => source.status === 'unavailable') ?? [];
  const sourceUnavailable = unavailableSources.length > 0;
  const inventoryEmpty =
    coverage !== undefined && !sourceUnavailable && coverage.totals.sboms === 0;
  const authRequired =
    (error as { code?: string } | undefined)?.code === 'AUTH_REQUIRED';
  const totals = coverage?.totals;
  const targetComponents = totals?.components ?? rows.length;
  const matched = totals?.matched ?? 0;
  const confirmed = totals?.connected ?? 0;
  const unbound = totals?.unbound ?? 0;
  const ambiguous = totals?.ambiguous ?? 0;
  const missing = totals?.notConnected ?? 0;
  const broken = totals?.brokenBinding ?? 0;
  const unknownEcosystemCount = totals?.unknownEcosystem ?? 0;
  const unconfirmed = unbound + ambiguous;
  const unclassifiedCount = rows.filter(
    row => row.ecosystem === 'unknown',
  ).length;
  const unclassifiedNotCovered = rows.filter(
    row =>
      row.ecosystem === 'unknown' &&
      row.state !== 'connected' &&
      row.state !== 'unbound' &&
      row.state !== 'ambiguous',
  ).length;
  const ecosystemBreakdown = useMemo(
    () =>
      Object.entries(coverage?.totals.byEcosystem ?? {})
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([ecosystem, total]) => {
          const ecoRows = rows.filter(row => row.ecosystem === ecosystem);
          return {
            ecosystem,
            total,
            matched: ecoRows.filter(
              row =>
                row.state === 'connected' ||
                row.state === 'unbound' ||
                row.state === 'ambiguous',
            ).length,
            risk: ecoRows.reduce<SecurityRemediationRisk>(
              (acc, row) => ({
                critical: acc.critical + (row.risk?.critical ?? 0),
                high: acc.high + (row.risk?.high ?? 0),
                medium: acc.medium + (row.risk?.medium ?? 0),
                low: acc.low + (row.risk?.low ?? 0),
                none: 0,
                unknown: 0,
              }),
              { critical: 0, high: 0, medium: 0, low: 0, none: 0, unknown: 0 },
            ),
          };
        }),
    [rows, coverage],
  );
  const ecosystemRows = useMemo<EcosystemRow[]>(
    () => ecosystemBreakdown.map(item => ({ ...item, id: item.ecosystem })),
    [ecosystemBreakdown],
  );
  const notCovered = Math.max(0, targetComponents - matched);
  const visibleRows = useMemo(
    () =>
      rows
        .filter(row => matchesFilter(row, filter))
        .sort(
          (a, b) =>
            riskScore(b.risk) - riskScore(a.risk) ||
            a.name.localeCompare(b.name),
        ),
    [rows, filter],
  );
  const { tableProps: ecosystemTableProps } = useTable({
    mode: 'complete',
    data: ecosystemRows,
    paginationOptions: {
      type: 'page',
      pageSize: 10,
      showPageSizeOptions: false,
    },
  });

  const inventoryIncomplete = coverage?.inventory?.truncated ?? false;
  let matchedPct = 'N/A';
  if (targetComponents > 0) {
    matchedPct = inventoryIncomplete
      ? 'Incomplete'
      : `${Math.round((matched / targetComponents) * 100)}%`;
  }
  const toggleFilter = (next: CoverageFilter) => {
    const clearing = filter === next;
    setFilter(clearing ? 'all' : next);
    if (!clearing) {
      componentTableRef.current?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      });
      componentTableRef.current?.focus({ preventScroll: true });
    }
  };
  const labelKeys = coverage?.labelKeys ?? [];
  const hasComponentLabel = COMPONENT_LABEL_KEYS.some(key =>
    labelKeys.includes(key),
  );
  const lastSbom = coverage?.sourceSummary?.lastSbom;
  const lastSbomLabel = lastSbom?.name ?? lastSbom?.id;
  const lastAdvisory = coverage?.sourceSummary?.advisories?.lastIngested;
  const advisoryTotal = coverage?.sourceSummary?.advisories?.total;
  let metaLabel = 'Catalog-to-SBOM coverage';
  if (coverage) {
    metaLabel = `Generated ${formatTimestamp(coverage.generatedAt)} · ${
      coverage.totals.components
    } components · ${coverage.totals.sboms} SBOM entries`;
  }
  if (sourceUnavailable) {
    metaLabel = `Coverage unavailable · ${targetComponents} catalog components`;
  }
  if (error && !coverage) {
    metaLabel = 'Coverage unavailable';
  }

  if (!readPermission.loading && !canRead) {
    return (
      <Container py="4">
        <CoverageSourceState
          variant="auth"
          title="No access to SBOM data"
          description="Your account is not a member of the group allowed to read SBOM data for this instance. Ask an administrator to add you to the security team."
        />
      </Container>
    );
  }

  return (
    <Container py="4">
      <Flex direction="column" gap="4">
        <Flex justify="between" align="center" gap="2">
          <Text variant="body-small" color="secondary">
            {metaLabel}
          </Text>
          <Button
            variant="secondary"
            onPress={() => void load(true)}
            isDisabled={loading}
          >
            Refresh
          </Button>
        </Flex>

        {error && coverage ? (
          <Alert
            status="warning"
            title="Could not refresh coverage"
            description={`${error.message} Showing the last loaded report.`}
            customActions={
              <Button variant="secondary" onPress={() => void load(true)}>
                Retry
              </Button>
            }
          />
        ) : null}

        {error && !coverage ? (
          <CoverageSourceState
            variant={authRequired ? 'auth' : 'backend'}
            title={
              authRequired
                ? 'Sign-in required'
                : 'Security remediation backend unavailable'
            }
            description={
              authRequired
                ? 'Your session does not include the token needed to read SBOM data.'
                : 'The coverage report could not be loaded. The backend may be down, or security-remediation.tpa may not be configured.'
            }
            detail={error.message}
            onRetry={() => void load(true)}
            onConfigure={authRequired ? undefined : () => setConfigOpen(true)}
            docsHref={authRequired ? undefined : SOURCE_CONFIG_DOCS_URL}
            docsLabel={
              authRequired ? undefined : 'Read the configuration guide'
            }
          />
        ) : null}

        {coverage && sourceUnavailable ? (
          <CoverageSourceState
            variant="unavailable"
            title="Coverage unavailable"
            description="The SBOM source could not be queried, so coverage is unknown — not 0%. Check that Trustify/TPA is running and reachable from the backend."
            detail={unavailableSources
              .map(
                source =>
                  `${sourceLabel(source)} — ${humanizeSourceError(
                    source.error,
                  )}`,
              )
              .join(' · ')}
            onRetry={() => void load(true)}
            onConfigure={() => setConfigOpen(true)}
            docsHref={SOURCE_CONFIG_DOCS_URL}
            docsLabel="Read the configuration guide"
          />
        ) : null}

        {coverage && inventoryEmpty ? (
          <CoverageSourceState
            variant="empty"
            title="No SBOMs have been ingested yet"
            description={`Trustify/TPA is reachable but has no SBOMs, so none of the ${targetComponents} catalog components can be covered yet. Upload an SBOM from a component tab or publish them from CI.`}
            onRetry={() => void load(true)}
            docsHref={SBOM_INGEST_DOCS_URL}
            docsLabel="How SBOMs reach coverage"
          />
        ) : null}

        {loading && !coverage ? (
          <Alert isPending title="Loading coverage" />
        ) : null}

        {coverage && !sourceUnavailable && !inventoryEmpty ? (
          <>
            <Card>
              <CardBody>
                <Flex direction="column" gap="2">
                  <Flex justify="between" align="center" gap="2">
                    <Text variant="title-small" weight="bold">
                      {targetComponents === 0
                        ? 'No components in the catalog'
                        : `${matched} of ${targetComponents} components have an SBOM`}
                    </Text>
                    <Text variant="body-small" color="secondary">
                      {matchedPct}
                    </Text>
                  </Flex>
                  <Text variant="body-small" color="secondary">
                    {confirmed} confirmed · {unconfirmed} need confirmation ·{' '}
                    {notCovered} not covered
                    {inventoryIncomplete ? ' · inventory incomplete' : ''}
                  </Text>
                  <CoverageBar
                    connected={confirmed}
                    unconfirmed={unconfirmed}
                    notCovered={notCovered}
                  />
                  {targetComponents > 0 ? (
                    <CoverageLegend
                      confirmed={confirmed}
                      unconfirmed={unconfirmed}
                      notCovered={notCovered}
                      filter={filter}
                      onToggle={toggleFilter}
                    />
                  ) : null}
                  <Flex justify="between" align="center" gap="2">
                    <Text variant="body-small" color="secondary">
                      A confirmed binding comes from a catalog annotation, an
                      SBOM component label, or a component purl. Name-only and
                      ambiguous matches need confirmation.
                    </Text>
                    <Flex gap="2">
                      <Button
                        variant="tertiary"
                        size="small"
                        onPress={() => setHelpOpen(true)}
                      >
                        How bindings work
                      </Button>
                    </Flex>
                  </Flex>
                </Flex>
              </CardBody>
            </Card>

            {coverage.inventory?.truncated ? (
              <Alert
                status="warning"
                title="Coverage may be incomplete"
                description={`Only ${coverage.inventory.sbomEntries} SBOM entries were checked; matches, coverage counts and orphan totals may be incomplete.`}
              />
            ) : null}

            <Grid.Root columns={{ initial: '1', lg: '2' }} gap="4">
              <Grid.Item>
                <Card style={{ height: '100%' }}>
                  <CardHeader>
                    <Text variant="title-small" weight="bold">
                      SBOM evidence
                    </Text>
                  </CardHeader>
                  <CardBody>
                    <Flex direction="column" gap="3">
                      <Flex gap="6" style={{ flexWrap: 'wrap' }}>
                        <StatBlock
                          value={coverage.totals.sboms}
                          label={`SBOMs in ${coverage.totals.documents} documents`}
                        />
                        <StatBlock
                          value={coverage.totals.labeledSboms}
                          label="carry a component label"
                        />
                        <StatBlock
                          value={coverage.totals.orphanSboms}
                          label={
                            coverage.totals.orphanSboms > 0
                              ? 'unclaimed'
                              : 'every SBOM is claimed'
                          }
                          extra={
                            coverage.totals.orphanSboms > 0 ? (
                              <Flex
                                gap="2"
                                align="center"
                                style={{ flexWrap: 'wrap' }}
                              >
                                <RiskChips risk={coverage.totals.orphanRisk} />
                                <Button
                                  variant="tertiary"
                                  size="small"
                                  onPress={() => {
                                    orphanRef.current?.scrollIntoView?.({
                                      behavior: 'smooth',
                                      block: 'start',
                                    });
                                    orphanRef.current?.focus({
                                      preventScroll: true,
                                    });
                                  }}
                                >
                                  View unclaimed
                                </Button>
                              </Flex>
                            ) : undefined
                          }
                        />
                      </Flex>
                      {!hasComponentLabel && unconfirmed > 0 ? (
                        <Text variant="body-small" color="secondary">
                          No SBOM carries a component label; name-only matches
                          stay unconfirmed.
                        </Text>
                      ) : null}
                      <div style={{ borderTop: '1px solid #d2d2d2' }} />
                      <Flex direction="column" gap="2">
                        <Text
                          variant="body-small"
                          weight="bold"
                          color="secondary"
                        >
                          Freshness
                        </Text>
                        <Flex
                          gap="2"
                          align="center"
                          style={{ flexWrap: 'wrap' }}
                        >
                          <Text variant="body-small" color="secondary">
                            Last SBOM
                          </Text>
                          <SourceLink
                            label={lastSbomLabel}
                            href={lastSbom?.url}
                          />
                          <Text variant="body-small" color="secondary">
                            {lastSbom?.ingestedAt
                              ? formatTimestamp(lastSbom.ingestedAt)
                              : 'no ingest recorded'}
                          </Text>
                        </Flex>
                        <Flex
                          gap="2"
                          align="center"
                          style={{ flexWrap: 'wrap' }}
                        >
                          <Text variant="body-small" color="secondary">
                            Last advisory
                          </Text>
                          <SourceLink
                            label={lastAdvisory?.identifier}
                            href={lastAdvisory?.url}
                            external
                          />
                          <Text variant="body-small" color="secondary">
                            {lastAdvisory?.ingestedAt
                              ? formatTimestamp(lastAdvisory.ingestedAt)
                              : 'no ingest recorded'}
                          </Text>
                          <Text variant="body-small" color="secondary">
                            · {advisoryTotal ?? '—'} advisories
                          </Text>
                        </Flex>
                      </Flex>
                    </Flex>
                  </CardBody>
                </Card>
              </Grid.Item>

              <Grid.Item>
                <Card style={{ height: '100%' }}>
                  <CardHeader>
                    <Text variant="title-small" weight="bold">
                      Coverage breakdown
                    </Text>
                  </CardHeader>
                  <CardBody>
                    <Flex direction="column" gap="3">
                      <BreakdownRow
                        title="Needs confirmation"
                        count={unconfirmed}
                        detail={`${unbound} name-only · ${ambiguous} ambiguous`}
                        actionLabel="Review matches"
                        isActive={filter === 'needs-verification'}
                        onPress={() => toggleFilter('needs-verification')}
                      />
                      <BreakdownRow
                        title="Not covered"
                        count={notCovered}
                        detail={`${missing} missing · ${broken} broken · ${unknownEcosystemCount} no ecosystem`}
                        actionLabel="Review gaps"
                        isActive={filter === 'not-covered'}
                        onPress={() => toggleFilter('not-covered')}
                      />
                      {unclassifiedCount > 0 ? (
                        <BreakdownRow
                          title="Unclassified components"
                          count={unclassifiedCount}
                          detail={`${unclassifiedNotCovered} not covered`}
                          actionLabel="Review unclassified"
                          isActive={filter === 'unclassified'}
                          onPress={() => toggleFilter('unclassified')}
                        />
                      ) : null}
                      <div style={{ borderTop: '1px solid #d2d2d2' }} />
                      <Flex gap="2" align="center">
                        <Text variant="body-small" color="secondary">
                          Risk across covered components:
                        </Text>
                        <RiskChips risk={coverage.totals.risk} />
                      </Flex>
                    </Flex>
                  </CardBody>
                </Card>
              </Grid.Item>
            </Grid.Root>

            <Card>
              <CardHeader>
                <Flex justify="between" align="start" gap="2">
                  <Flex direction="column" gap="1">
                    <Text variant="title-small" weight="bold">
                      Coverage by ecosystem
                    </Text>
                    <Text variant="body-small" color="secondary">
                      Each component counts once, using its newest resolved
                      SBOM. Unclaimed SBOMs are excluded.
                    </Text>
                  </Flex>
                  <Text variant="body-small" color="secondary">
                    {ecosystemBreakdown.length === 1
                      ? '1 ecosystem'
                      : `${ecosystemBreakdown.length} ecosystems`}
                  </Text>
                </Flex>
              </CardHeader>
              <CardBody>
                <Table
                  columnConfig={ecosystemColumns}
                  {...ecosystemTableProps}
                  emptyState={
                    <Text variant="body-small" color="secondary">
                      No ecosystem metadata on any component
                    </Text>
                  }
                />
              </CardBody>
            </Card>

            <CoverageComponentTable
              rows={visibleRows}
              filter={filter}
              filterLabel={FILTER_LABEL[filter]}
              onClearFilter={() => setFilter('all')}
              tableRef={componentTableRef}
              onConfirm={setConfirmRow}
              onAddMetadata={setSelectedEntityRef}
            />

            {coverage.orphans.length > 0 ? (
              <div
                ref={orphanRef}
                role="region"
                aria-label="Unclaimed SBOMs"
                tabIndex={-1}
                style={{ scrollMarginTop: 16 }}
              >
                <OrphanTable orphans={coverage.orphans} />
              </div>
            ) : null}
          </>
        ) : null}
        <CoverageMetadataDialog
          entityRef={selectedEntityRef}
          onClose={() => setSelectedEntityRef(undefined)}
        />
        <CoverageConfirmDialog
          row={confirmRow}
          onClose={() => setConfirmRow(undefined)}
        />
        <CoverageBindingHelpDialog
          isOpen={helpOpen}
          onClose={() => setHelpOpen(false)}
        />
        <SourceConfigHelpDialog
          isOpen={configOpen}
          onClose={() => setConfigOpen(false)}
        />
      </Flex>
    </Container>
  );
}
