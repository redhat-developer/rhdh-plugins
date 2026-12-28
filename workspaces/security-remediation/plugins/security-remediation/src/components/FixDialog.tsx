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

import type { CSSProperties } from 'react';

import {
  Button,
  Dialog,
  DialogBody,
  DialogHeader,
  Flex,
  Radio,
  RadioGroup,
  Text,
} from '@backstage/ui';
import type { SecurityRemediationPackage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

import { fixTargets, primaryRemediation } from '../utils/remediation';
import type { DiffLine } from '../utils/suggestedChange';
import { diffLines, suggestedChange } from '../utils/suggestedChange';

const CODE_BLOCK: CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 12,
  lineHeight: 1.6,
  whiteSpace: 'pre',
  overflowX: 'auto',
  width: '100%',
  boxSizing: 'border-box',
  padding: 12,
  margin: 0,
  borderRadius: 6,
  background: 'var(--bui-bg-neutral-2)',
  border: '1px solid var(--bui-border-1)',
};

const DIFF_PREFIX: Record<DiffLine['kind'], string> = {
  context: ' ',
  removed: '-',
  added: '+',
};

const DIFF_COLOR: Record<DiffLine['kind'], 'secondary' | 'danger' | 'success'> =
  {
    context: 'secondary',
    removed: 'danger',
    added: 'success',
  };

interface FixDialogProps {
  pkg: SecurityRemediationPackage;
  onClose: () => void;
}

/**
 * Shows the suggested change for moving a package to a remediated build.
 *
 * The snippet is synthesized from the package URL, so it is presented as a
 * suggestion to review rather than a patch that is guaranteed to apply.
 */
export function FixDialog({ pkg, onClose }: FixDialogProps) {
  const targets = fixTargets(pkg);
  const [target, setTarget] = useState(
    () => primaryRemediation(pkg) ?? targets[0],
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timer = window.setTimeout(() => setCopied(false), 2_000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!target) {
    return null;
  }

  const change = suggestedChange(pkg, target);
  const lines =
    change.before && change.after ? diffLines(change.before, change.after) : [];

  const copy = async () => {
    if (!window.navigator.clipboard) {
      return;
    }
    await window.navigator.clipboard.writeText(change.copyText);
    setCopied(true);
  };

  const copyLabel = change.manifest ? 'Copy new snippet' : 'Copy package URL';
  const transition = pkg.version ? `${pkg.version} → ${target}` : target;

  return (
    <Dialog isOpen onOpenChange={isOpen => !isOpen && onClose()} width={720}>
      <DialogHeader>
        <Text variant="title-small" weight="bold">
          Fix {pkg.name}
        </Text>
      </DialogHeader>
      <DialogBody>
        <Flex direction="column" gap="3" align="start">
          <Text variant="body-small" color="secondary">
            {change.manifest
              ? `${transition} · Suggested change in ${change.manifest}`
              : transition}
          </Text>

          {targets.length > 1 ? (
            <RadioGroup
              label="Remediated build"
              value={target}
              onChange={setTarget}
            >
              {targets.map(build => (
                <Radio key={build} value={build}>
                  {build}
                </Radio>
              ))}
            </RadioGroup>
          ) : null}

          {lines.length > 0 ? (
            <Flex
              direction="column"
              aria-label="Suggested change"
              style={CODE_BLOCK}
            >
              {lines.map((line, index) => (
                <Text
                  // eslint-disable-next-line react/no-array-index-key
                  key={`${line.kind}-${index}`}
                  variant="body-small"
                  color={DIFF_COLOR[line.kind]}
                >
                  {`${DIFF_PREFIX[line.kind]} ${line.text}`}
                </Text>
              ))}
            </Flex>
          ) : (
            <Flex direction="column" style={CODE_BLOCK}>
              <Text variant="body-small">{change.copyText}</Text>
            </Flex>
          )}

          <Text variant="body-small" color="secondary">
            {change.note}
          </Text>

          <Flex gap="2">
            <Button variant="primary" onPress={copy}>
              {copied ? 'Copied' : copyLabel}
            </Button>
            <Button variant="secondary" onPress={onClose}>
              Close
            </Button>
          </Flex>
        </Flex>
      </DialogBody>
    </Dialog>
  );
}
