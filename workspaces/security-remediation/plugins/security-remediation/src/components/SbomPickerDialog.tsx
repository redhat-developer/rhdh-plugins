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
import { useDebounce } from 'react-use';

import { useApi } from '@backstage/core-plugin-api';
import {
  Dialog,
  DialogBody,
  DialogHeader,
  List,
  ListRow,
  SearchField,
  Text,
} from '@backstage/ui';
import type { SbomListItem } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { securityRemediationApiRef } from '../api';
import { formatTimestamp } from '../utils/format';

interface SbomPickerDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (sbom: SbomListItem) => void;
}

/** Dialog listing the SBOMs known to TPA. */
export function SbomPickerDialog({
  open,
  onClose,
  onSelect,
}: SbomPickerDialogProps) {
  const client = useApi(securityRemediationApiRef);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [items, setItems] = useState<SbomListItem[]>([]);
  const [loading, setLoading] = useState(false);

  useDebounce(() => setDebouncedQuery(query), 250, [query]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    client
      .listSboms(debouncedQuery)
      .then(result => {
        if (!cancelled) setItems(result);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, debouncedQuery, open]);

  return (
    <Dialog
      isOpen={open}
      onOpenChange={isOpen => !isOpen && onClose()}
      width={720}
    >
      <DialogHeader>
        <Text variant="title-small" weight="bold">
          Select an SBOM
        </Text>
      </DialogHeader>
      <DialogBody>
        <SearchField
          aria-label="Search SBOMs"
          placeholder="Search SBOMs"
          value={query}
          onChange={setQuery}
        />
        {loading ? (
          <Text variant="body-small" color="secondary">
            Loading SBOMs…
          </Text>
        ) : (
          <List
            aria-label="SBOMs"
            onAction={key => {
              const selected = items.find(item => item.id === String(key));
              if (selected) {
                onSelect(selected);
              }
            }}
            renderEmptyState={() => (
              <Text variant="body-small" color="secondary">
                No SBOMs found in TPA.
              </Text>
            )}
          >
            {items.map(item => (
              <ListRow
                key={item.id}
                id={item.id}
                description={`${formatTimestamp(item.ingestedAt)} · ${
                  item.packageCount ?? 0
                } packages`}
              >
                {item.name ?? item.id}
              </ListRow>
            ))}
          </List>
        )}
      </DialogBody>
    </Dialog>
  );
}
