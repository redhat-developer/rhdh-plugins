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

import { useState } from 'react';

import {
  Button,
  ButtonLink,
  Dialog,
  DialogBody,
  DialogHeader,
  Flex,
  Text,
} from '@backstage/ui';

import { SOURCE_CONFIG_DOCS_URL } from '../constants';

const CONFIG_SNIPPET = `security-remediation:
  tpa:
    baseUrl: \${SECURITY_REMEDIATION_TPA_URL}
    uiBaseUrl: \${SECURITY_REMEDIATION_TPA_UI_URL}
    auth:
      token: \${SECURITY_REMEDIATION_TPA_TOKEN}
      # or clientCredentials:
      #   tokenUrl: \${OIDC_TOKEN_URL}
      #   clientId: \${TPA_CLIENT_ID}
      #   clientSecret: \${TPA_CLIENT_SECRET}
    timeoutMs: 10000`;

/** Explains the required Trustify/TPA configuration without exposing secrets. */
export function SourceConfigHelpDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState<'success' | 'danger'>();

  const copySnippet = async () => {
    try {
      await window.navigator.clipboard.writeText(CONFIG_SNIPPET);
      setCopyStatus('success');
    } catch {
      setCopyStatus('danger');
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={open => !open && onClose()}
      width={760}
    >
      <DialogHeader>
        <Text variant="title-small" weight="bold">
          Configure the SBOM source
        </Text>
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="3" align="start">
          <Text variant="body-small">
            Security remediation reads SBOMs, advisories and packages from
            Trustify/TPA. Set security-remediation.tpa.baseUrl to an instance
            the backend can reach; the browser never calls TPA directly.
          </Text>
          <div
            style={{
              width: '100%',
              padding: 12,
              borderRadius: 8,
              background: '#f5f5f5',
              fontFamily: 'monospace',
              fontSize: 13,
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {CONFIG_SNIPPET}
          </div>
          <Flex gap="2" align="center" style={{ flexWrap: 'wrap' }}>
            <Button variant="secondary" onPress={copySnippet}>
              Copy configuration
            </Button>
            <ButtonLink
              href={SOURCE_CONFIG_DOCS_URL}
              target="_blank"
              variant="tertiary"
            >
              Read the configuration guide
            </ButtonLink>
            {copyStatus ? (
              <Text
                variant="body-small"
                color={copyStatus === 'success' ? 'success' : 'danger'}
              >
                {copyStatus === 'success' ? 'Copied' : 'Could not copy'}
              </Text>
            ) : null}
          </Flex>
          <Text variant="body-small" color="secondary">
            Authentication is optional for an unauthenticated instance. Restart
            the backend after changing the configuration.
          </Text>
          <Button variant="secondary" onPress={onClose}>
            Close
          </Button>
        </Flex>
      </DialogBody>
    </Dialog>
  );
}
