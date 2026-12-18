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

import { Card, CardBody, Flex, Text } from '@backstage/ui';

import { DevSpacesButton } from './DevSpacesButton';

/** Prominent component-level entry point for the Dev Spaces fix flow. */
export function RemediationCallout({
  actionable,
  devspacesUrl,
}: {
  actionable: number;
  devspacesUrl?: string;
}) {
  if (!devspacesUrl || actionable <= 0) {
    return null;
  }

  return (
    <Card>
      <CardBody>
        <Flex
          justify="between"
          align="center"
          gap="3"
          style={{ flexWrap: 'wrap' }}
        >
          <Flex direction="column" gap="1">
            <Text variant="title-small" weight="bold">
              Lightwell remediation available
            </Text>
            <Text variant="body-small" color="secondary">
              {actionable === 1
                ? '1 package has a Lightwell-remediated build.'
                : `${actionable} packages have Lightwell-remediated builds.`}{' '}
              Open Dev Spaces to apply the fix and run the tests.
            </Text>
          </Flex>
          <DevSpacesButton href={devspacesUrl} />
        </Flex>
      </CardBody>
    </Card>
  );
}
