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
  Radio,
  RadioGroup,
  Text,
  TextField,
} from '@backstage/ui';

import { editUrl } from '../utils/editUrl';

type GuideMode = 'ecosystem' | 'purl';

const COMMON_ECOSYSTEMS = [
  'maven',
  'pypi',
  'npm',
  'go',
  'gem',
  'nuget',
  'composer',
  'cargo',
];
type SupportedEcosystem = string;

interface CoverageMetadataDialogProps {
  entityRef?: string;
  onClose: () => void;
}

/** Accepts package URLs for any ecosystem the coverage resolver can read. */
function supportedPurl(value: string): boolean {
  if (!value || value !== value.trim() || /\s/.test(value)) return false;
  const match =
    /^pkg:([a-z0-9.+-]+)\/([^@?#]+)(?:@[^?#]+)?(?:\?[^#]+)?(?:#.+)?$/.exec(
      value,
    );
  if (!match) return false;
  const segments = match[2].split('/');
  if (segments.some(segment => !segment)) return false;
  try {
    segments.forEach(segment => decodeURIComponent(segment));
    return true;
  } catch {
    return false;
  }
}

/** Guides users to add source-controlled metadata for an unclassified entity. */
export function CoverageMetadataDialog({
  entityRef,
  onClose,
}: CoverageMetadataDialogProps) {
  const catalogApi = useApi(catalogApiRef);
  const [mode, setMode] = useState<GuideMode>('ecosystem');
  const [ecosystem, setEcosystem] = useState<SupportedEcosystem>();
  const [purl, setPurl] = useState('');
  const [sourceEditUrl, setSourceEditUrl] = useState<string>();
  const [copyStatus, setCopyStatus] = useState<'success' | 'danger'>();

  useEffect(() => {
    setMode('ecosystem');
    setEcosystem(undefined);
    setPurl('');
    setSourceEditUrl(undefined);
    setCopyStatus(undefined);
    if (!entityRef) return undefined;

    let cancelled = false;
    catalogApi
      .getEntityByRef(entityRef)
      .then(entity => {
        if (!cancelled) {
          setSourceEditUrl(
            editUrl(entity?.metadata.annotations?.[ANNOTATION_EDIT_URL]),
          );
        }
      })
      .catch(() => {
        if (!cancelled) setSourceEditUrl(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [catalogApi, entityRef]);

  const annotation =
    mode === 'ecosystem'
      ? ecosystem && `security-remediation.io/ecosystem: ${ecosystem}`
      : supportedPurl(purl) &&
        `security-remediation.io/component-purl: ${purl}`;

  const copyAnnotation = async () => {
    if (!annotation) return;
    try {
      await window.navigator.clipboard.writeText(annotation);
      setCopyStatus('success');
    } catch {
      setCopyStatus('danger');
    }
  };

  return (
    <Dialog
      isOpen={Boolean(entityRef)}
      onOpenChange={isOpen => !isOpen && onClose()}
      width={720}
    >
      <DialogHeader>
        <Text variant="title-small" weight="bold">
          Add ecosystem metadata
        </Text>
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="3" align="start">
          <Text variant="body-small">
            {entityRef} has no ecosystem signal. If it uses another ecosystem,
            no change is needed. Security remediation does not edit catalog
            metadata from this page.
          </Text>

          <RadioGroup
            label="What information do you have?"
            value={mode}
            onChange={value => {
              setMode(value as GuideMode);
              setCopyStatus(undefined);
            }}
          >
            <Radio value="ecosystem">I know the ecosystem</Radio>
            <Radio value="purl">I know the package URL</Radio>
          </RadioGroup>

          {mode === 'ecosystem' ? (
            <>
              <RadioGroup
                label="Component ecosystem"
                value={ecosystem ?? ''}
                onChange={value => {
                  setEcosystem(value as SupportedEcosystem);
                  setCopyStatus(undefined);
                }}
              >
                <Radio value="maven">Java / Maven</Radio>
                <Radio value="pypi">Python / PyPI</Radio>
                <Radio value="npm">JavaScript / npm</Radio>
                <Radio value="go">Go modules</Radio>
                <Radio value="gem">RubyGems</Radio>
                <Radio value="nuget">NuGet</Radio>
                <Radio value="composer">Composer</Radio>
                <Radio value="cargo">Cargo</Radio>
              </RadioGroup>
              <TextField
                label="Other ecosystem"
                placeholder="purl type, e.g. swift"
                value={
                  ecosystem && !COMMON_ECOSYSTEMS.includes(ecosystem)
                    ? ecosystem
                    : ''
                }
                onChange={value => {
                  setEcosystem(value.toLowerCase());
                  setCopyStatus(undefined);
                }}
              />
              <Text variant="body-small" color="secondary">
                This classifies the component for coverage. It does not link an
                SBOM by itself.
              </Text>
            </>
          ) : (
            <>
              <TextField
                label="Component package URL"
                placeholder="pkg:maven/com.example/app@1.0.0"
                value={purl}
                onChange={value => {
                  setPurl(value);
                  setCopyStatus(undefined);
                }}
              />
              {purl && !supportedPurl(purl) ? (
                <Text variant="body-small" color="danger">
                  Enter a package URL with a type, package name, and no spaces.
                </Text>
              ) : null}
              <Text variant="body-small" color="secondary">
                The package URL classifies the component and confirms an SBOM
                only when its root package matches in the SBOM source.
              </Text>
            </>
          )}

          {annotation ? (
            <code style={{ overflowWrap: 'anywhere' }}>{annotation}</code>
          ) : null}
          <Text variant="body-small" color="secondary">
            Add the annotation under metadata.annotations in the component’s
            catalog source. Keep its existing annotations, then refresh Coverage
            after catalog processing.
          </Text>

          {copyStatus ? (
            <Alert
              status={copyStatus}
              title={
                copyStatus === 'success'
                  ? 'Annotation copied'
                  : 'Could not copy the annotation'
              }
            />
          ) : null}

          <Flex gap="2" style={{ flexWrap: 'wrap' }}>
            <Button
              variant="primary"
              onPress={() => void copyAnnotation()}
              isDisabled={!annotation}
            >
              Copy annotation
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
        </Flex>
      </DialogBody>
    </Dialog>
  );
}
