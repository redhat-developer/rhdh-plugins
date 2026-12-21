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
  Dropdown,
  DropdownItem,
  DropdownList,
  MenuToggle,
} from '@patternfly/react-core';

import { useTranslation } from '../../../hooks/useTranslation';
import type { ChatAgent } from '../../../hooks/useChatAgents';
import styles from './ChatComposer.module.css';

type ChatAgentSelectorProps = {
  agents: ChatAgent[];
  selected?: ChatAgent;
  disabled: boolean;
  onSelect: (ref: string) => void;
};

export function ChatAgentSelector({
  agents,
  selected,
  disabled,
  onSelect,
}: ChatAgentSelectorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Dropdown
      className={styles.agentMenu}
      isOpen={open}
      onOpenChange={setOpen}
      onSelect={(_, value) => {
        if (typeof value === 'string') onSelect(value);
        setOpen(false);
      }}
      shouldFocusToggleOnSelect
      popperProps={{ appendTo: () => document.body, position: 'start' }}
      isScrollable
      maxMenuHeight="16rem"
      toggle={ref => (
        <MenuToggle
          ref={ref}
          className={styles.agentToggle}
          variant="plainText"
          isExpanded={open}
          onClick={() => setOpen(current => !current)}
          isDisabled={disabled || agents.length === 0}
        >
          {selected?.title ?? t('chat.selectAgent')}
        </MenuToggle>
      )}
    >
      <DropdownList>
        {agents.map(agent => (
          <DropdownItem
            key={agent.ref}
            value={agent.ref}
            description={agent.description}
            isSelected={agent.ref === selected?.ref}
          >
            {agent.title}
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  );
}
