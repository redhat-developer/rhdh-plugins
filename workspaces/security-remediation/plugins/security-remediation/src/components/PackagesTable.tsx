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
import {
  rankRemediationBuilds,
  type SecurityRemediationPackage,
  type PackageVerdict,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { fixTargets, primaryRemediation } from '../utils/remediation';
import { FixDialog } from './FixDialog';

type Row = SecurityRemediationPackage & { id: string };

function RemediationCell({ row }: { row: Row }) {
  const [showAdvisory, setShowAdvisory] = useState(false);
  const builds = row.remediation?.builds ?? [];
  const primary = primaryRemediation(row);
  // Rank advisory versions like builds, so the in-place backport leads.
  const advisoryVersions = rankRemediationBuilds(
    row.version,
    row.advisoryFixedVersions ?? [],
  );
  const shownVersion = primary ?? advisoryVersions[0];
  const moreAdvisory = primary ? [] : advisoryVersions.slice(1);
  const others = builds.filter(build => build !== primary);

  return (
    <Cell>
      <Flex direction="column" gap="1" align="start">
        {!primary && shownVersion ? (
          <Text variant="body-small" color="secondary">
            Advisory fixed version
          </Text>
        ) : null}
        <Text
          variant="body-medium"
          color={shownVersion ? 'primary' : 'secondary'}
        >
          {shownVersion || '—'}
        </Text>
        {!primary && shownVersion ? (
          <Text variant="body-small" color="secondary">
            Not a confirmed remediated build
          </Text>
        ) : null}
        {moreAdvisory.length > 0 ? (
          <>
            <Button
              variant="tertiary"
              aria-expanded={showAdvisory}
              onPress={() => setShowAdvisory(value => !value)}
            >
              {showAdvisory ? 'Hide versions' : `${moreAdvisory.length} more`}
            </Button>
            {showAdvisory
              ? moreAdvisory.map(version => (
                  <Text key={version} variant="body-small" color="secondary">
                    {version}
                  </Text>
                ))
              : null}
          </>
        ) : null}
        {row.remediation?.repository ? (
          <Text variant="body-small" color="secondary">
            {row.remediation.repository}
          </Text>
        ) : null}
        {others.length > 0 ? (
          <Text variant="body-small" color="secondary">
            {others.length} more available
          </Text>
        ) : null}
      </Flex>
    </Cell>
  );
}

function FixActionCell({ row }: { row: Row }) {
  const [open, setOpen] = useState(false);
  const targets = fixTargets(row);

  if (targets.length === 0) {
    return (
      <Cell>
        <Text variant="body-small" color="secondary">
          —
        </Text>
      </Cell>
    );
  }

  return (
    <Cell>
      <Button
        variant="secondary"
        aria-label={`Fix ${row.name}`}
        onPress={() => setOpen(true)}
      >
        Fix
      </Button>
      {open ? <FixDialog pkg={row} onClose={() => setOpen(false)} /> : null}
    </Cell>
  );
}

const VERDICT_LABEL: Record<PackageVerdict, string> = {
  clean: 'Clean',
  affected: 'Affected',
  'remediated-available': 'Fix available',
  'no-remediated-build': 'No confirmed build',
  unknown: 'Unknown',
};

const VERDICT_COLOR: Record<
  PackageVerdict,
  'danger' | 'warning' | 'success' | 'secondary'
> = {
  clean: 'success',
  affected: 'danger',
  'remediated-available': 'success',
  'no-remediated-build': 'warning',
  unknown: 'secondary',
};

const columns: ColumnConfig<Row>[] = [
  {
    id: 'name',
    label: 'Package',
    isRowHeader: true,
    cell: row => (
      <CellText
        title={row.name}
        description={
          row.version
            ? `${row.ecosystem ?? ''} ${row.version}`.trim()
            : undefined
        }
      />
    ),
  },
  {
    id: 'verdict',
    label: 'Status',
    cell: row => (
      <Cell>
        <Text
          color={VERDICT_COLOR[row.verdict]}
          weight="bold"
          variant="body-small"
        >
          {VERDICT_LABEL[row.verdict]}
        </Text>
      </Cell>
    ),
  },
  {
    id: 'recommended',
    label: 'Remediated build',
    cell: row => <RemediationCell row={row} />,
  },
  {
    id: 'licenses',
    label: 'Licenses',
    cell: row => (
      <CellText
        title={row.licenses.length > 0 ? row.licenses.join(', ') : '—'}
      />
    ),
  },
  {
    id: 'action',
    label: 'Action',
    cell: row => <FixActionCell row={row} />,
  },
];

/** Filterable package inventory table. */
export function PackagesTable({
  packages,
}: {
  packages: SecurityRemediationPackage[];
}) {
  const rows: Row[] = packages.map(pkg => ({ ...pkg, id: pkg.purl }));

  const { tableProps, search } = useTable({
    mode: 'complete',
    data: rows,
    paginationOptions: { type: 'page', pageSize: 10 },
  });

  return (
    <Card>
      <CardHeader>
        <Flex justify="between" align="center" gap="2">
          <Text variant="title-small" weight="bold">
            Packages
          </Text>
          <SearchField
            aria-label="Filter packages"
            placeholder="Filter packages"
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
              No packages match the current filter.
            </Text>
          }
        />
      </CardBody>
    </Card>
  );
}
