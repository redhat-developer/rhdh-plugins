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

import {
  Button,
  Dialog,
  DialogBody,
  DialogHeader,
  Flex,
  Text,
} from '@backstage/ui';

interface CoverageBindingHelpDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const TIERS = [
  {
    label: 'SBOM label',
    confidence: 'High',
    detail: 'component=component:default/<name> label on the SBOM',
  },
  {
    label: 'Component purl',
    confidence: 'High',
    detail: 'the component purl matches the SBOM root package',
  },
  {
    label: 'Catalog pin',
    confidence: 'High',
    detail:
      'security-remediation.io/sbom-document-id annotation on the component; resolves the newest ingest of that document',
  },
  {
    label: 'Root package name',
    confidence: 'Low',
    detail: 'the SBOM root package name matches the component name',
  },
  {
    label: 'SBOM name',
    confidence: 'Low',
    detail: 'the SBOM document name matches the component name',
  },
];

/** Explains the binding tiers and how to confirm a low-confidence match. */
export function CoverageBindingHelpDialog({
  isOpen,
  onClose,
}: CoverageBindingHelpDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={open => !open && onClose()}
      width={760}
    >
      <DialogHeader>
        <Text variant="title-small" weight="bold">
          How components are bound to SBOMs
        </Text>
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="3" align="start">
          <Text variant="body-small">
            Each component is resolved independently, strongest tier first. The
            first tier with a match wins, and the newest ingest of that tier is
            selected.
          </Text>

          {TIERS.map(tier => (
            <Flex key={tier.label} direction="column" gap="1">
              <Text variant="body-small" weight="bold">
                {tier.label} · {tier.confidence} confidence
              </Text>
              <Text variant="body-x-small" color="secondary">
                {tier.detail}
              </Text>
            </Flex>
          ))}

          <Flex direction="column" gap="1">
            <Text variant="body-small" weight="bold">
              Ambiguous
            </Text>
            <Text variant="body-x-small" color="secondary">
              Several different root packages match the component. Coverage
              stays unconfirmed until the intended SBOM is pinned.
            </Text>
          </Flex>

          <Flex direction="column" gap="1">
            <Text variant="body-small" weight="bold">
              To confirm a match
            </Text>
            <Text variant="body-x-small" color="secondary">
              Add security-remediation.io/sbom-document-id to the component, or
              label the SBOM with component=component:default/&lt;name&gt; at
              ingest. Pins survive new ingests.
            </Text>
          </Flex>

          <Button variant="secondary" onPress={onClose}>
            Close
          </Button>
        </Flex>
      </DialogBody>
    </Dialog>
  );
}
