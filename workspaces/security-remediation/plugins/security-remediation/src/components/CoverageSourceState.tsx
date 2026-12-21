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

import { Button, ButtonLink, Card, CardBody, Flex, Text } from '@backstage/ui';
import { RiCloudOffLine, RiInboxLine, RiPlug2Line } from '@remixicon/react';

export type CoverageSourceStateVariant =
  | 'backend'
  | 'auth'
  | 'unavailable'
  | 'empty';

const STATE_ICON = {
  backend: RiCloudOffLine,
  auth: RiCloudOffLine,
  unavailable: RiPlug2Line,
  empty: RiInboxLine,
} as const;

/** Full-page state shown instead of coverage numbers when they are not facts. */
export function CoverageSourceState({
  variant,
  title,
  description,
  detail,
  onRetry,
  onConfigure,
  docsHref,
  docsLabel,
}: {
  variant: CoverageSourceStateVariant;
  title: string;
  description: string;
  detail?: string;
  /** Omitted for states a retry cannot fix, such as a permission denial. */
  onRetry?: () => void;
  onConfigure?: () => void;
  docsHref?: string;
  docsLabel?: string;
}) {
  const Icon = STATE_ICON[variant];
  return (
    <Card>
      <CardBody>
        <Flex direction="column" gap="3" style={{ maxWidth: 760 }}>
          <Icon size={28} color="#6a6e73" aria-hidden="true" />
          <Text variant="title-medium" weight="bold">
            {title}
          </Text>
          <Text variant="body-medium" color="secondary">
            {description}
          </Text>
          {detail ? (
            <Text
              variant="body-small"
              color="secondary"
              style={{ wordBreak: 'break-word' }}
            >
              {detail}
            </Text>
          ) : null}
          <Flex gap="2" align="center" style={{ flexWrap: 'wrap' }}>
            {onConfigure ? (
              <Button variant="primary" onPress={onConfigure}>
                How to configure
              </Button>
            ) : null}
            {onRetry ? (
              <Button
                variant={onConfigure ? 'secondary' : 'primary'}
                onPress={onRetry}
              >
                Retry
              </Button>
            ) : null}
            {docsHref && docsLabel ? (
              <ButtonLink href={docsHref} target="_blank" variant="tertiary">
                {docsLabel}
              </ButtonLink>
            ) : null}
          </Flex>
        </Flex>
      </CardBody>
    </Card>
  );
}
