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

import type { ColumnConfig } from '@backstage/ui';
import {
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  Flex,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import {
  SEVERITY_LABEL,
  type SecurityRemediationFinding,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { SeverityIcon } from './SeverityIcon';
import { affectedPackageNames } from '../utils/purl';

type Row = SecurityRemediationFinding & { id: string };

const columns: ColumnConfig<Row>[] = [
  {
    id: 'cve',
    label: 'CVE',
    isRowHeader: true,
    cell: row => <CellText title={row.cve} href={row.advisoryUrl} />,
  },
  {
    id: 'severity',
    label: 'Severity',
    cell: row => (
      <Cell>
        <Flex align="center" gap="2">
          <SeverityIcon severity={row.severity} size={14} />
          <Text weight="bold" variant="body-small">
            {SEVERITY_LABEL[row.severity]}
          </Text>
        </Flex>
      </Cell>
    ),
  },
  {
    id: 'advisory',
    label: 'Advisory',
    cell: row => <CellText title={row.advisoryId} />,
  },
  {
    id: 'status',
    label: 'Status',
    cell: row => <CellText title={row.status} />,
  },
  {
    id: 'fixed',
    label: 'Fixed in',
    cell: row => {
      const packages = affectedPackageNames(row.affectedPurls);
      const versions = row.fixedVersions.join(', ');

      if (!packages) {
        return <CellText title={versions || '—'} />;
      }

      return (
        <CellText
          title={packages}
          description={versions || 'No fixed version'}
          color={versions ? undefined : 'secondary'}
        />
      );
    },
  },
];

/** Vulnerabilities table for the current SBOM. */
export function FindingsTable({
  findings,
}: {
  findings: SecurityRemediationFinding[];
}) {
  const rows: Row[] = findings.map(finding => ({
    ...finding,
    id: `${finding.advisoryId}:${finding.cve}`,
  }));

  const { tableProps } = useTable({
    mode: 'complete',
    data: rows,
    paginationOptions: { type: 'page', pageSize: 10 },
  });

  return (
    <Card>
      <CardHeader>
        <Text variant="title-small" weight="bold">
          Vulnerabilities
        </Text>
      </CardHeader>
      <CardBody>
        <Table
          columnConfig={columns}
          {...tableProps}
          emptyState={
            <Text variant="body-small" color="secondary">
              No known vulnerabilities affect the packages in this SBOM.
            </Text>
          }
        />
      </CardBody>
    </Card>
  );
}
