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

import { CatalogTable } from '@backstage/plugin-catalog';
import type { EntityListContextProps } from '@backstage/plugin-catalog-react';
import { CatalogColumnBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

function effectiveKind(context: EntityListContextProps): string | undefined {
  return (
    context.entities[0]?.kind?.toLocaleLowerCase('en-US') ??
    context.filters.kind?.value
  );
}

function showTypeColumn(context: EntityListContextProps): boolean {
  return context.filters.type === undefined;
}

/**
 * Built-in Catalog index columns as NFS extensions. Default-enabled; PE can
 * disable (`: false`), reorder, or tune display options via `app.extensions`.
 * Each column uses kind-aware visibility aligned with
 * `CatalogTable.defaultColumnsFunc`.
 *
 * @internal
 */
export const catalogColumnBuiltinExtensions = [
  CatalogColumnBlueprint.make({
    name: 'title',
    params: {
      columnFactory: () =>
        CatalogTable.columns.createTitleColumn({ hidden: true }),
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'name',
    params: {
      columnFactory: context =>
        CatalogTable.columns.createNameColumn({
          defaultKind: effectiveKind(context),
        }),
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'system',
    params: {
      columnFactory: context => {
        const kind = effectiveKind(context);
        if (
          kind === 'user' ||
          kind === 'domain' ||
          kind === 'system' ||
          kind === 'group' ||
          kind === 'template' ||
          kind === 'location'
        ) {
          return undefined;
        }
        return CatalogTable.columns.createSystemColumn();
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'owner',
    params: {
      columnFactory: context => {
        const kind = effectiveKind(context);
        if (kind === 'user' || kind === 'location') {
          return undefined;
        }
        return CatalogTable.columns.createOwnerColumn();
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'type',
    params: {
      columnFactory: context => {
        const kind = effectiveKind(context);
        if (kind === 'user' || kind === 'domain' || kind === 'system') {
          return undefined;
        }
        if (
          kind === 'group' ||
          kind === 'template' ||
          kind === 'location' ||
          !kind
        ) {
          return CatalogTable.columns.createSpecTypeColumn({
            hidden: !showTypeColumn(context),
          });
        }
        // default / component etc.
        return CatalogTable.columns.createSpecTypeColumn({
          hidden: !showTypeColumn(context),
        });
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'lifecycle',
    params: {
      columnFactory: context => {
        const kind = effectiveKind(context);
        if (
          kind === 'user' ||
          kind === 'domain' ||
          kind === 'system' ||
          kind === 'group' ||
          kind === 'template' ||
          kind === 'location'
        ) {
          return undefined;
        }
        return CatalogTable.columns.createSpecLifecycleColumn();
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'namespace',
    params: {
      columnFactory: context => {
        const kind = effectiveKind(context);
        if (
          kind === 'user' ||
          kind === 'domain' ||
          kind === 'system' ||
          kind === 'group' ||
          kind === 'template' ||
          kind === 'location'
        ) {
          return undefined;
        }
        if (
          context.entities.every(
            entity => entity.metadata.namespace === 'default',
          )
        ) {
          return undefined;
        }
        return CatalogTable.columns.createNamespaceColumn();
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'targets',
    params: {
      columnFactory: context => {
        if (effectiveKind(context) !== 'location') {
          return undefined;
        }
        return CatalogTable.columns.createSpecTargetsColumn();
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'description',
    params: {
      columnFactory: context => {
        if (effectiveKind(context) === 'location') {
          return undefined;
        }
        return CatalogTable.columns.createMetadataDescriptionColumn();
      },
    },
  }),
  CatalogColumnBlueprint.make({
    name: 'tags',
    params: {
      columnFactory: context => {
        if (effectiveKind(context) === 'location') {
          return undefined;
        }
        return CatalogTable.columns.createTagsColumn();
      },
    },
  }),
];
