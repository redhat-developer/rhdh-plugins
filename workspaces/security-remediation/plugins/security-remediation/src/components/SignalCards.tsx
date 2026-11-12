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

import type { ReactNode } from 'react';

import { Card, CardBody, CardHeader, Flex, Grid, Text } from '@backstage/ui';
import {
  SEVERITY_LABEL,
  SEVERITY_ORDER,
  type SecurityRemediationSeverity,
  type SecurityRemediationSignals,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { formatAge } from '../utils/format';
import { SeverityIcon } from './SeverityIcon';

interface SignalCardProps {
  title: string;
  value: string;
  detail?: ReactNode;
}

const LEGEND_ROWS = SEVERITY_ORDER.reduce<SecurityRemediationSeverity[][]>(
  (rows, severity, index) => {
    if (index % 2 === 0) {
      rows.push([severity]);
    } else {
      rows[rows.length - 1].push(severity);
    }
    return rows;
  },
  [],
);

function SignalDetail({ detail }: { detail?: ReactNode }) {
  if (!detail) {
    return null;
  }
  if (typeof detail === 'string') {
    return (
      <Text variant="body-x-small" color="secondary">
        {detail}
      </Text>
    );
  }
  return <>{detail}</>;
}

function SignalCard({ title, value, detail }: SignalCardProps) {
  return (
    <Grid.Item>
      <Card style={{ height: '100%' }}>
        <CardHeader>
          <Text variant="body-small" color="secondary">
            {title}
          </Text>
        </CardHeader>
        <CardBody>
          <Flex
            direction="column"
            gap="1"
            style={{ height: '100%', justifyContent: 'space-between' }}
          >
            <Text variant="title-large" weight="bold">
              {value}
            </Text>
            <SignalDetail detail={detail} />
          </Flex>
        </CardBody>
      </Card>
    </Grid.Item>
  );
}

/** Four signal cards shown above the vulnerability and package tables. */
export function SignalCards({
  signals,
}: {
  signals: SecurityRemediationSignals;
}) {
  const totalVulnerabilities = Object.values(signals.findings).reduce(
    (sum, count) => sum + count,
    0,
  );

  return (
    <Grid.Root columns={{ initial: '1', md: '2', lg: '4' }} gap="4">
      <SignalCard
        title="Packages"
        value={String(signals.packages)}
        detail="in this SBOM"
      />
      <SignalCard
        title="Vulnerabilities"
        value={String(totalVulnerabilities)}
        detail={
          <Flex direction="column" gap="1">
            {LEGEND_ROWS.map(row => (
              <Flex key={row.join('-')} align="center" gap="4">
                {row.map(severity => (
                  <Flex
                    key={severity}
                    align="center"
                    gap="1"
                    style={{ flex: '1 1 0' }}
                  >
                    <SeverityIcon severity={severity} size={12} />
                    <Text variant="body-x-small">
                      {SEVERITY_LABEL[severity]}: {signals.findings[severity]}
                    </Text>
                  </Flex>
                ))}
              </Flex>
            ))}
          </Flex>
        }
      />
      <SignalCard
        title="Remediated builds"
        value={`${signals.remediation.coveragePct}%`}
        detail={`${signals.remediation.actionable} available · ${signals.remediation.unavailable} without a confirmed build`}
      />
      <SignalCard
        title="SBOM age"
        value={formatAge(signals.freshness.ageHours)}
        detail="runtime: not configured"
      />
    </Grid.Root>
  );
}
