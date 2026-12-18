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
import { useEffect, useRef, type Ref } from 'react';

import type { ColumnConfig } from '@backstage/ui';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  Flex,
  SearchField,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import type {
  SecurityRemediationBindingSource,
  SecurityRemediationCoverageRow,
  SecurityRemediationCoverageState,
  SecurityRemediationRisk,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { formatTimestamp } from '../utils/format';
import { SeverityIcon } from './SeverityIcon';

export type CoverageComponentRow = SecurityRemediationCoverageRow & {
  id: string;
};

/** Display names for common ecosystems; unknown values fall back to the purl type. */
const ECOSYSTEM_LABEL: Record<string, string> = {
  maven: 'Maven',
  pypi: 'PyPI',
  npm: 'npm',
  go: 'Go',
  gem: 'RubyGems',
  nuget: 'NuGet',
  composer: 'Composer',
  cargo: 'Cargo',
  docker: 'Docker',
};

export function ecosystemLabel(value: string): string {
  return ECOSYSTEM_LABEL[value] ?? value;
}

const BINDING_LABEL: Record<SecurityRemediationBindingSource, string> = {
  annotation: 'Catalog pin',
  label: 'SBOM label',
  purl: 'Component purl',
  'root-name': 'Root package name',
  'sbom-name': 'SBOM name',
};

const STATE_LABEL: Record<SecurityRemediationCoverageState, string> = {
  connected: 'Connected',
  ambiguous: 'Ambiguous',
  unbound: 'Resolved, unconfirmed',
  'not-connected': 'Not connected',
  'broken-binding': 'Broken binding',
  'unknown-ecosystem': 'No ecosystem',
};

const STATE_COLOR: Record<
  SecurityRemediationCoverageState,
  'success' | 'warning' | 'danger' | 'secondary'
> = {
  connected: 'success',
  ambiguous: 'warning',
  unbound: 'secondary',
  'not-connected': 'danger',
  'broken-binding': 'danger',
  'unknown-ecosystem': 'secondary',
};

const RISK_LEVELS = [
  { key: 'critical' as const, label: 'critical' },
  { key: 'high' as const, label: 'high' },
  { key: 'medium' as const, label: 'medium' },
  { key: 'low' as const, label: 'low' },
];

/** Severity summary with one icon per severity that has findings. */
export function RiskChips({ risk }: { risk?: SecurityRemediationRisk }) {
  if (!risk) {
    return (
      <Text variant="body-small" color="secondary">
        —
      </Text>
    );
  }
  const chips = RISK_LEVELS.map(item => ({
    ...item,
    count: risk[item.key],
  })).filter(item => item.count > 0);
  if (chips.length === 0) {
    return (
      <Text variant="body-small" color="secondary">
        Clean
      </Text>
    );
  }
  return (
    <Flex gap="2" align="center" style={{ flexWrap: 'wrap' }}>
      {chips.map(({ key, label, count }) => (
        <Flex
          key={key}
          gap="1"
          align="center"
          role="img"
          aria-label={`${count} ${label}`}
          title={`${count} ${label}`}
        >
          <SeverityIcon severity={key} size={16} />
          <Text variant="body-small" weight="bold">
            {count}
          </Text>
        </Flex>
      ))}
    </Flex>
  );
}

function entityHref(entityRef: string): string | undefined {
  const [kind, rest] = entityRef.split(':');
  const [namespace, name] = (rest ?? '').split('/');
  if (!kind || !namespace || !name) {
    return undefined;
  }
  return `/catalog/${namespace}/${kind}/${name}`;
}

const COLUMNS: ColumnConfig<CoverageComponentRow>[] = [
  {
    id: 'component',
    label: 'Component',
    isRowHeader: true,
    cell: row => (
      <CellText
        title={row.title ?? row.name}
        description={row.entityRef}
        href={entityHref(row.entityRef)}
      />
    ),
  },
  {
    id: 'ecosystem',
    label: 'Ecosystem',
    cell: row => (
      <CellText
        title={
          row.ecosystem === 'unknown' ? '—' : ecosystemLabel(row.ecosystem)
        }
      />
    ),
  },
  {
    id: 'state',
    label: 'Status',
    cell: row => (
      <Cell>
        <Text color={STATE_COLOR[row.state]} weight="bold" variant="body-small">
          {STATE_LABEL[row.state]}
        </Text>
      </Cell>
    ),
  },
  {
    id: 'binding',
    label: 'Binding',
    cell: row => (
      <CellText
        title={row.binding ? BINDING_LABEL[row.binding] : '—'}
        description={
          row.confidence ? `${row.confidence} confidence` : undefined
        }
      />
    ),
  },
  {
    id: 'sbom',
    label: 'SBOM',
    cell: row => (
      <CellText
        title={row.sbomName ?? row.sbomId ?? '—'}
        description={
          [
            row.sbomCount && row.sbomCount > 1
              ? `${row.sbomCount} builds`
              : undefined,
            row.sbomIngestedAt
              ? `latest ${formatTimestamp(row.sbomIngestedAt)}`
              : undefined,
          ]
            .filter(Boolean)
            .join(' · ') || undefined
        }
      />
    ),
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
  {
    id: 'packages',
    label: 'Packages',
    cell: row => <CellText title={String(row.sbomPackageCount ?? '—')} />,
  },
  {
    id: 'reason',
    label: 'Why',
    cell: row => <CellText title={row.reason ?? '—'} />,
  },
];

export interface CoverageComponentTableProps {
  rows: CoverageComponentRow[];
  /** Active metric filter; changing it clears the component search. */
  filter: string;
  /** Human label for the active filter, shown next to the reset action. */
  filterLabel?: string;
  /** Resets the metric filter back to all components. */
  onClearFilter?: () => void;
  tableRef?: Ref<HTMLDivElement>;
  onConfirm: (row: CoverageComponentRow) => void;
  onAddMetadata: (entityRef: string) => void;
}

/** Component rows of the coverage report with their own search and paging. */
export function CoverageComponentTable({
  rows,
  filter,
  filterLabel,
  onClearFilter,
  tableRef,
  onConfirm,
  onAddMetadata,
}: CoverageComponentTableProps) {
  const { tableProps, search } = useTable({
    mode: 'complete',
    data: rows,
    paginationOptions: { type: 'page', pageSize: 20 },
  });

  const previousFilter = useRef(filter);
  useEffect(() => {
    if (previousFilter.current !== filter) {
      previousFilter.current = filter;
      search.onChange('');
    }
  }, [filter, search]);

  const columns: ColumnConfig<CoverageComponentRow>[] = [
    ...COLUMNS,
    {
      id: 'action',
      label: 'Action',
      cell: row => {
        if (row.state === 'unbound' || row.state === 'ambiguous') {
          return (
            <Cell>
              <Button
                variant="tertiary"
                size="small"
                aria-label={`Confirm SBOM for ${row.name}`}
                onPress={() => onConfirm(row)}
              >
                Confirm
              </Button>
            </Cell>
          );
        }
        if (row.ecosystem === 'unknown') {
          return (
            <Cell>
              <Button
                variant="tertiary"
                size="small"
                aria-label={`Add metadata for ${row.name}`}
                onPress={() => onAddMetadata(row.entityRef)}
              >
                Add metadata
              </Button>
            </Cell>
          );
        }
        return <CellText title="—" />;
      },
    },
  ];

  return (
    <div
      ref={tableRef}
      role="region"
      aria-label="Components"
      tabIndex={-1}
      style={{ scrollMarginTop: 16 }}
    >
      <Card>
        <CardHeader>
          <Flex justify="between" align="center" gap="2">
            <Flex gap="2" align="center" style={{ flexWrap: 'wrap' }}>
              <Text variant="title-small" weight="bold">
                Components
              </Text>
              {filter !== 'all' ? (
                <Flex gap="2" align="center">
                  <Text variant="body-small" color="secondary">
                    Showing {filterLabel ?? filter}
                  </Text>
                  <Button
                    variant="tertiary"
                    size="small"
                    onPress={onClearFilter}
                  >
                    Clear filter
                  </Button>
                </Flex>
              ) : null}
            </Flex>
            <SearchField
              aria-label="Filter components"
              placeholder="Filter components"
              value={search.value}
              onChange={search.onChange}
              style={{ maxWidth: 320 }}
            />
          </Flex>
        </CardHeader>
        <CardBody>
          <Table
            columnConfig={columns}
            {...tableProps}
            emptyState={
              <Text variant="body-small" color="secondary">
                {filter === 'all'
                  ? 'No components match the current filter.'
                  : 'No components match this metric and search.'}
              </Text>
            }
          />
        </CardBody>
      </Card>
    </div>
  );
}
