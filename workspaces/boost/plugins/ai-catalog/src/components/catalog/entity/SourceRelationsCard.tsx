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

import { EntityRefLink, useEntity } from '@backstage/plugin-catalog-react';
import { Card, CardBody, CardHeader, Flex, Text } from '@backstage/ui';
import {
  RELATION_SOURCED_FROM,
  RELATION_SOURCE_OF,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';
import { useTranslation } from '../../../hooks/useTranslation';

/** Navigable source provenance on both assets and passive source Locations. */
export const SourceRelationsCard = () => {
  const { entity } = useEntity();
  const { t } = useTranslation();
  const isLocation = entity.kind.toLowerCase() === 'location';
  const relationType = isLocation ? RELATION_SOURCE_OF : RELATION_SOURCED_FROM;
  const refs = [
    ...new Set(
      (entity.relations ?? [])
        .filter(r => r.type === relationType)
        .map(r => r.targetRef),
    ),
  ].sort((left, right) => left.localeCompare(right, 'en'));
  if (refs.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <Text variant="title-small">
          {t(
            isLocation
              ? 'catalog.card.sourceAssetsTitle'
              : 'catalog.card.sourceTitle',
          )}
        </Text>
      </CardHeader>
      <CardBody>
        <Flex direction="column" gap="2">
          {refs.map(ref => (
            <EntityRefLink key={ref} entityRef={ref} hideIcon />
          ))}
        </Flex>
      </CardBody>
    </Card>
  );
};
