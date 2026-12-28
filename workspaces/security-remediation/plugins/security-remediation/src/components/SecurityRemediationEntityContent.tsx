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

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';

import { stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { RiExternalLinkLine } from '@remixicon/react';
import { useEntity } from '@backstage/plugin-catalog-react';
import { usePermission } from '@backstage/plugin-permission-react';
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardBody,
  Flex,
  Text,
} from '@backstage/ui';
import {
  securityRemediationSbomReadPermission,
  securityRemediationSbomUploadPermission,
  type SecurityRemediationBinding,
  type SecurityRemediationBindingSource,
  type SbomListItem,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { securityRemediationApiRef } from '../api';
import { useSecurityRemediationSummary } from '../hooks/useSecurityRemediationSummary';
import { formatTimestamp } from '../utils/format';
import { buildRenovateConfig } from '../utils/renovate';
import { FindingsTable } from './FindingsTable';
import { PackagesTable } from './PackagesTable';
import { RemediationCallout } from './RemediationCallout';
import { SbomPickerDialog } from './SbomPickerDialog';
import { SignalCards } from './SignalCards';

interface Notice {
  status: 'success' | 'danger';
  message: string;
}

const BINDING_LABEL: Record<SecurityRemediationBindingSource, string> = {
  annotation: 'catalog annotation',
  label: 'SBOM labels',
  purl: 'root package purl',
  'root-name': 'root package name',
  'sbom-name': 'SBOM name',
};

/** Human-readable reason for the resolved binding shown above the tables. */
function describeBinding(row: SecurityRemediationBinding): string {
  const builds =
    row.sbomCount && row.sbomCount > 1 ? ` · ${row.sbomCount} builds` : '';
  const latest = row.sbomIngestedAt
    ? ` · latest ${formatTimestamp(row.sbomIngestedAt)}`
    : '';

  switch (row.state) {
    case 'connected':
      return row.binding === 'annotation'
        ? 'Pinned to one SBOM document; new builds are not picked up automatically'
        : `Auto-resolved from SBOM ${
            row.binding ? BINDING_LABEL[row.binding] : 'metadata'
          }${builds}${latest}`;
    case 'unbound':
      return `Matched by name only${builds}${latest}; select an SBOM if this is wrong`;
    case 'ambiguous':
      return `${row.reason ?? 'Several SBOMs match'}${builds}${latest}`;
    case 'broken-binding':
      return (
        row.reason ?? 'The pinned SBOM no longer exists in the SBOM source'
      );
    case 'not-connected':
      return 'No SBOM matches this component yet';
    default:
      return 'No ecosystem signal on this component';
  }
}

/** Entity tab content for Security remediation. */
export function SecurityRemediationEntityContent() {
  const { entity } = useEntity();
  const client = useApi(securityRemediationApiRef);
  const readPermission = usePermission({
    permission: securityRemediationSbomReadPermission,
  });
  const uploadPermission = usePermission({
    permission: securityRemediationSbomUploadPermission,
  });
  const canRead = readPermission.allowed;
  const canUpload = uploadPermission.allowed;
  const entityRef = stringifyEntityRef(entity);
  const [overrideId, setOverrideId] = useState<string | undefined>();
  const [binding, setBinding] = useState<SecurityRemediationBinding>();
  const [resolving, setResolving] = useState(true);
  const [bindingToken, setBindingToken] = useState(0);
  const forceBindingRefresh = useRef(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (readPermission.loading || !canRead) {
      setResolving(false);
      return undefined;
    }
    let cancelled = false;
    setResolving(true);
    client
      .getBinding(entityRef, forceBindingRefresh.current)
      .then(row => {
        if (!cancelled) {
          setBinding(row);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBinding(undefined);
        }
      })
      .finally(() => {
        forceBindingRefresh.current = false;
        if (!cancelled) {
          setResolving(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, entityRef, bindingToken, canRead, readPermission.loading]);

  useEffect(() => {
    const onFocus = () => setBindingToken(token => token + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const sbomId = overrideId ?? binding?.sbomId;

  const { summary, error, loading, reload } = useSecurityRemediationSummary(
    entityRef,
    sbomId,
  );

  const snippet = useMemo(
    () =>
      summary
        ? buildRenovateConfig(summary.packages, summary.renovate)
        : undefined,
    [summary],
  );

  const selectSbom = (sbom: SbomListItem) => {
    setOverrideId(sbom.id);
    setPickerOpen(false);
    setNotice(undefined);
  };

  const useLatest = () => {
    setOverrideId(undefined);
    setBindingToken(token => token + 1);
  };

  const refreshBinding = () => {
    forceBindingRefresh.current = true;
    setBindingToken(token => token + 1);
  };

  let bindingSummary: string | undefined;
  if (overrideId) {
    bindingSummary = 'Showing the SBOM you selected for this session.';
  } else if (binding) {
    bindingSummary = describeBinding(binding);
  }

  const copySnippet = async () => {
    if (!snippet) return;
    try {
      await window.navigator.clipboard.writeText(snippet);
      setNotice({
        status: 'success',
        message:
          'renovate.json copied to the clipboard. Paste it at the repository root, then run Renovate.',
      });
    } catch {
      setNotice({
        status: 'danger',
        message: 'Could not access the clipboard in this browser.',
      });
    }
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setNotice(undefined);
    try {
      const document = JSON.parse(await file.text());
      const result = await client.uploadSbom(document);
      setOverrideId(result.id);
      setNotice({
        status: 'success',
        message: `Uploaded ${file.name} and selected it for this session. Lasting coverage requires a catalog purl, SBOM label, or SBOM pin.`,
      });
    } catch (uploadError) {
      setNotice({
        status: 'danger',
        message: `Upload failed: ${(uploadError as Error).message}`,
      });
    } finally {
      setUploading(false);
      if (fileInput.current) {
        fileInput.current.value = '';
      }
    }
  };

  if (!readPermission.loading && !canRead) {
    return (
      <Card>
        <CardBody>
          <Flex direction="column" gap="2" align="start">
            <Text variant="title-small" weight="bold">
              No access to SBOM data
            </Text>
            <Text variant="body-small" color="secondary">
              Your account is not a member of the group allowed to read SBOM
              data for this instance. Ask an administrator to add you to the
              security team.
            </Text>
          </Flex>
        </CardBody>
      </Card>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Flex justify="between" align="center" gap="2">
        <Flex direction="column" gap="1">
          <Text variant="title-small" weight="bold">
            {summary?.sbom.name ?? 'Security remediation'}
          </Text>
          <Text variant="body-small" color="secondary">
            {summary
              ? `SBOM ingested ${formatTimestamp(summary.sbom.ingestedAt)} · ${
                  summary.sbom.packageCount
                } packages`
              : 'SBOM-backed remediation for this component'}
          </Text>
          {bindingSummary ? (
            <Text variant="body-small" color="secondary">
              {bindingSummary}
            </Text>
          ) : null}
          <Text variant="body-small" color="secondary">
            Fix this component in Dev Spaces, or use the generated Renovate
            config for automated updates.
          </Text>
        </Flex>

        <Flex gap="2" align="center" style={{ flexWrap: 'wrap' }}>
          <Button variant="secondary" onPress={() => setPickerOpen(true)}>
            Select SBOM
          </Button>
          {overrideId && binding?.sbomId && overrideId !== binding.sbomId ? (
            <Button variant="tertiary" onPress={useLatest}>
              Use latest SBOM
            </Button>
          ) : null}
          <Button
            variant="secondary"
            onPress={() => {
              reload();
              refreshBinding();
            }}
            isDisabled={!sbomId || loading}
          >
            Refresh
          </Button>
          {canUpload ? (
            <Button
              variant="secondary"
              onPress={() => fileInput.current?.click()}
              isPending={uploading}
            >
              Upload SBOM
            </Button>
          ) : null}
          <Button
            variant="tertiary"
            onPress={copySnippet}
            isDisabled={!snippet}
          >
            Copy Renovate config
          </Button>
          {summary?.sourceUrl ? (
            <ButtonLink
              href={summary.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="secondary"
              iconEnd={<RiExternalLinkLine size={16} />}
            >
              Open in source
            </ButtonLink>
          ) : null}
        </Flex>
      </Flex>

      {canUpload ? (
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={upload}
        />
      ) : null}

      {notice ? <Alert status={notice.status} title={notice.message} /> : null}

      {summary?.remediation.error === 'auth-expired' ? (
        <Alert
          status="warning"
          title="Remediation token expired"
          description="Update the remediation provider token and restart the backend to restore remediation enrichment. Findings below are still current."
        />
      ) : null}

      {binding?.state === 'ambiguous' ? (
        <Alert
          status="warning"
          title="Several SBOMs match this component"
          description={`${
            binding.reason ?? 'Several SBOMs match this component.'
          } Select the intended SBOM to override the automatic choice.`}
          customActions={
            <Button variant="secondary" onPress={() => setPickerOpen(true)}>
              Select SBOM
            </Button>
          }
        />
      ) : null}

      {error ? (
        <Alert
          status="danger"
          title="Could not load this SBOM"
          description={error.message}
          customActions={
            <Button variant="secondary" onPress={reload}>
              Retry
            </Button>
          }
        />
      ) : null}

      {resolving && !sbomId ? (
        <Alert isPending title="Resolving the SBOM for this component" />
      ) : null}

      {!sbomId && !resolving ? (
        <Card>
          <CardBody>
            <Flex direction="column" gap="2" align="start">
              <Text variant="title-small" weight="bold">
                No SBOM linked yet
              </Text>
              <Text variant="body-small" color="secondary">
                {binding?.inventoryTruncated
                  ? 'The SBOM inventory is larger than the loaded window, so a matching SBOM may not be listed here. Choose an SBOM below, or pin one with the security-remediation.io/sbom-document-id annotation.'
                  : 'Select an SBOM. Add the security-remediation.io/sbom-document-id annotation only when you want to pin one SBOM document.'}
              </Text>
              <Button variant="primary" onPress={() => setPickerOpen(true)}>
                Select SBOM
              </Button>
            </Flex>
          </CardBody>
        </Card>
      ) : null}

      {sbomId && loading && !summary ? (
        <Alert isPending title="Loading SBOM analysis" />
      ) : null}

      {summary ? (
        <>
          <SignalCards signals={summary.signals} />
          <RemediationCallout
            actionable={summary.signals.remediation.actionable}
            devspacesUrl={binding?.devspacesUrl}
          />
          <FindingsTable findings={summary.findings} />
          <PackagesTable packages={summary.packages} />
        </>
      ) : null}

      <SbomPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={selectSbom}
      />
    </Flex>
  );
}
