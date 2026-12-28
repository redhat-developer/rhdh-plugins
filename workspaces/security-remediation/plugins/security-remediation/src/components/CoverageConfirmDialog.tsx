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

import { useEffect, useState, type ReactNode } from 'react';

import { ANNOTATION_EDIT_URL } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  Alert,
  Button,
  ButtonLink,
  Dialog,
  DialogBody,
  DialogHeader,
  Flex,
  Text,
} from '@backstage/ui';
import type { SecurityRemediationCoverageRow } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { editUrl } from '../utils/editUrl';

interface CoverageConfirmDialogProps {
  row?: SecurityRemediationCoverageRow;
  onClose: () => void;
}

function CodeBlock({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: '100%',
        padding: 10,
        borderRadius: 6,
        background: '#f5f5f5',
        fontFamily: 'monospace',
        fontSize: 13,
        lineHeight: 1.5,
        overflowWrap: 'anywhere',
      }}
    >
      {children}
    </div>
  );
}

/**
 * Helps resolve a name-only match with an ingest-time label or a component
 * purl, both of which follow new builds. A document pin is offered as a
 * deliberate fallback.
 */
export function CoverageConfirmDialog({
  row,
  onClose,
}: CoverageConfirmDialogProps) {
  const catalogApi = useApi(catalogApiRef);
  const [sourceEditUrl, setSourceEditUrl] = useState<string>();
  const [copyStatus, setCopyStatus] = useState<{
    label: string;
    ok: boolean;
  }>();

  useEffect(() => {
    setCopyStatus(undefined);
    setSourceEditUrl(undefined);
    if (!row) {
      return undefined;
    }

    let cancelled = false;
    catalogApi
      .getEntityByRef(row.entityRef)
      .then(entity => {
        if (!cancelled) {
          setSourceEditUrl(
            editUrl(entity?.metadata.annotations?.[ANNOTATION_EDIT_URL]),
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSourceEditUrl(undefined);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [catalogApi, row]);

  const entityRef = row?.entityRef ?? 'component:default/<name>';
  const purlType =
    row?.ecosystem && row.ecosystem !== 'unknown' ? row.ecosystem : '<type>';
  const sbomLabel = `component=${entityRef}`;
  const purlAnnotation = `security-remediation.io/component-purl: pkg:${purlType}/${
    row?.name ?? '<name>'
  }@<version>`;

  const copy = async (label: string, value: string) => {
    try {
      await window.navigator.clipboard.writeText(value);
      setCopyStatus({ label, ok: true });
    } catch {
      setCopyStatus({ label, ok: false });
    }
  };

  return (
    <Dialog
      isOpen={Boolean(row)}
      onOpenChange={isOpen => !isOpen && onClose()}
      width={760}
    >
      <DialogHeader>
        <Text variant="title-small" weight="bold">
          Confirm SBOM binding
        </Text>
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="3" align="start">
          <Text variant="body-small">
            {row?.name} matched <strong>{row?.sbomName ?? row?.sbomId}</strong>{' '}
            by name only, which is a low-confidence binding. Add an SBOM label
            at ingest or a component purl so the binding follows future builds
            automatically.
          </Text>

          <Text variant="body-small" weight="bold">
            Recommended: component purl
          </Text>
          <CodeBlock>{purlAnnotation}</CodeBlock>
          <Text variant="body-small" color="secondary">
            Add this annotation under metadata.annotations in the component's
            catalog source. Replace &lt;version&gt; with the actual package
            version.
          </Text>
          <Flex gap="2" style={{ flexWrap: 'wrap' }}>
            <Button
              variant="secondary"
              onPress={() => void copy('Component purl', purlAnnotation)}
            >
              Copy component purl
            </Button>
            {sourceEditUrl ? (
              <ButtonLink
                href={sourceEditUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
              >
                Edit source
              </ButtonLink>
            ) : null}
          </Flex>

          <Text variant="body-small" weight="bold">
            Alternative: SBOM label at ingest
          </Text>
          <CodeBlock>{sbomLabel}</CodeBlock>
          <Text variant="body-small" color="secondary">
            Attach this label to the SBOM when it is ingested. The value is the
            component entity ref.
          </Text>
          <Button
            variant="tertiary"
            onPress={() => void copy('SBOM label', sbomLabel)}
          >
            Copy SBOM label
          </Button>

          {copyStatus ? (
            <Alert
              status={copyStatus.ok ? 'success' : 'danger'}
              title={
                copyStatus.ok
                  ? `${copyStatus.label} copied`
                  : `Could not copy the ${copyStatus.label.toLowerCase()}`
              }
            />
          ) : null}

          <Button variant="tertiary" onPress={onClose}>
            Close
          </Button>
        </Flex>
      </DialogBody>
    </Dialog>
  );
}
