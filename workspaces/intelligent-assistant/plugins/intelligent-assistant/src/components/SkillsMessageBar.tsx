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
  KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import { styled } from '@mui/material/styles';
import { MessageBar, MessageBarProps } from '@patternfly/chatbot';
import {
  getResizeObserver,
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuList,
  Popper,
} from '@patternfly/react-core';

import { useSkills } from '../hooks/useSkills';
import { useTranslation } from '../hooks/useTranslation';
import { Skill } from '../types';

type SkillsMessageBarProps = Omit<
  MessageBarProps,
  'value' | 'onChange' | 'innerRef'
> & {
  value: string;
  onChange: (value: string) => void;
};

// The popup is portaled outside the chat's scoped resets. Remove browser list
// and heading margins while keeping PatternFly's title and item padding.
const SkillsMenu = styled(Menu)({
  '& .pf-v6-c-menu__list': {
    paddingInlineStart: 0,
    marginBlockStart: 0,
    marginBlockEnd: 0,
  },
  // Keep the titled group in one scroll area. PatternFly otherwise makes both
  // MenuContent and MenuList scrollable, which can leave the title out of view.
  '& .pf-v6-c-menu__group': {
    flexShrink: 0,
  },
  '&.pf-m-scrollable .pf-v6-c-menu__list': {
    overflow: 'visible',
  },
  '& .pf-v6-c-menu__group-title': {
    marginBlockStart: 0,
    marginBlockEnd: 0,
  },
  // The active suggestion is selected for assistive technology; the existing
  // focus highlight supplies its visual indication without a checkmark.
  '& .pf-v6-c-menu__item-select-icon': {
    display: 'none',
  },
});

const SkillDescription = styled('span')({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
});

const SkillMenuItem = ({
  skill,
  id,
  isFocused,
}: {
  skill: Skill;
  id: string;
  isFocused: boolean;
}) => {
  const descriptionRef = useRef<HTMLSpanElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const description = descriptionRef.current;
    if (!description) {
      setIsTruncated(false);
      return undefined;
    }

    const updateTruncation = () => {
      setIsTruncated(
        description.scrollHeight > description.clientHeight ||
          description.scrollWidth > description.clientWidth,
      );
    };
    updateTruncation();
    return getResizeObserver(description, updateTruncation);
  }, [skill.description]);

  return (
    <MenuItem
      id={id}
      itemId={skill.name}
      description={
        skill.description ? (
          <SkillDescription ref={descriptionRef}>
            {skill.description}
          </SkillDescription>
        ) : undefined
      }
      tooltipProps={
        isTruncated
          ? {
              content: skill.description,
              position: 'top',
              enableFlip: false,
            }
          : undefined
      }
      isFocused={isFocused}
      isSelected={isFocused}
    >
      /{skill.name}
    </MenuItem>
  );
};

const SkillsStatusItem = styled(MenuItem)({
  '& .pf-v6-c-menu__item-text': {
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
    textOverflow: 'clip',
  },
});

const findTrigger = (value: string, cursor: number) => {
  const match = /(?:^|\s)\/([^\s/]*)$/.exec(value.slice(0, cursor));
  return match
    ? { start: cursor - match[1].length - 1, cursor, search: match[1] }
    : null;
};

// Uses the Menu + Popper and controlled input pattern from PatternFly chatbot
// PR #902's command-parsing demo, leaving execution to the chat API.
export const SkillsMessageBar = ({
  value,
  onChange,
  onSendMessage,
  ...props
}: SkillsMessageBarProps) => {
  const { t } = useTranslation();
  const menuId = `skills-menu-${useId()}`;
  const titleId = `${menuId}-title`;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pendingCursor = useRef<number | null>(null);
  const [trigger, setTrigger] = useState<ReturnType<typeof findTrigger>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const { skills, loading, error, denied } = useSkills(trigger !== null);
  const search = trigger?.search.toLowerCase() ?? '';
  const filteredSkills = skills.filter(
    skill =>
      skill.name.toLowerCase().includes(search) ||
      skill.description.toLowerCase().includes(search),
  );
  const isOpen = trigger !== null;
  const activeSkill = filteredSkills[activeIndex];
  const itemId = useCallback(
    (skill: Skill) => `${menuId}-${encodeURIComponent(skill.name)}`,
    [menuId],
  );
  let status: string | undefined;
  if (denied) {
    status = t('skills.permissionDenied');
  } else if (loading) {
    status = t('skills.loading');
  } else if (error) {
    status = t('skills.error');
  } else if (!filteredSkills.length) {
    status = t(skills.length ? 'skills.noMatch' : 'skills.empty');
  }

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        !menuRef.current?.contains(event.target as Node) &&
        !textareaRef.current?.contains(event.target as Node)
      ) {
        setTrigger(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // An external draft change (for example a saved prompt) dismisses old matches.
  useEffect(() => {
    if (
      trigger &&
      (value[trigger.start] !== '/' ||
        value.slice(trigger.start + 1, trigger.cursor) !== trigger.search)
    ) {
      setTrigger(null);
    }
  }, [value, trigger]);

  useEffect(() => {
    if (pendingCursor.current === null) return undefined;
    // MessageBar synchronizes its own value in an effect. Restore the caret once
    // that update has reached the textarea, as in the PatternFly demo.
    const frame = requestAnimationFrame(() => {
      if (pendingCursor.current !== null) {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(
          pendingCursor.current,
          pendingCursor.current,
        );
        pendingCursor.current = null;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [value, isOpen]);

  useEffect(() => {
    if (isOpen && activeSkill) {
      // Returning to the first skill should reveal the group title too.
      document
        .getElementById(activeIndex === 0 ? titleId : itemId(activeSkill))
        ?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [isOpen, activeIndex, activeSkill, itemId, titleId]);

  const selectSkill = (skill: Skill) => {
    if (!trigger || status) return;
    const before = value.slice(0, trigger.start);
    // Replace the whole token when the caret is in the middle of a skill name.
    const after = value.slice(trigger.cursor).replace(/^\S*/, '');
    const command = `/${skill.name}`;
    const separator = /^\s/.test(after) ? '' : ' ';
    pendingCursor.current = before.length + command.length + separator.length;
    onChange(`${before}${command}${separator}${after}`);
    setTrigger(null);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      !isOpen ||
      event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229
    )
      return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setTrigger(null);
    } else if (event.key === 'Tab') {
      setTrigger(null);
    } else if (
      !status &&
      (event.key === 'ArrowDown' || event.key === 'ArrowUp')
    ) {
      event.preventDefault();
      event.stopPropagation();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex(
        previous =>
          (previous + direction + filteredSkills.length) %
          filteredSkills.length,
      );
    } else if (
      !status &&
      activeSkill &&
      event.key === 'Enter' &&
      !event.shiftKey
    ) {
      event.preventDefault();
      event.stopPropagation();
      selectSkill(activeSkill);
    }
  };

  const menu = (
    <SkillsMenu
      ref={menuRef}
      role="listbox"
      isScrollable
      onMouseDown={event => event.preventDefault()}
      onSelect={(_event, selected) => {
        const skill = filteredSkills.find(item => item.name === selected);
        if (skill) selectSkill(skill);
      }}
    >
      <MenuContent maxMenuHeight="min(320px, 40vh)">
        <MenuGroup label={t('skills.title')} titleId={titleId}>
          <MenuList id={menuId} aria-label={t('skills.title')}>
            {status ? (
              <SkillsStatusItem isDisabled>
                <output id={`${menuId}-status`}>{status}</output>
              </SkillsStatusItem>
            ) : (
              filteredSkills.map((skill, index) => (
                <SkillMenuItem
                  key={skill.name}
                  skill={skill}
                  id={itemId(skill)}
                  isFocused={index === activeIndex}
                />
              ))
            )}
          </MenuList>
        </MenuGroup>
      </MenuContent>
    </SkillsMenu>
  );

  return (
    <>
      <Popper
        triggerRef={textareaRef}
        popper={menu}
        isVisible={isOpen}
        placement="top-start"
        width="trigger"
        enableFlip
      />
      <MessageBar
        {...props}
        value={value}
        innerRef={textareaRef}
        onChange={(_event, nextValue) => {
          const next = String(nextValue);
          const cursor = textareaRef.current?.selectionStart ?? next.length;
          onChange(next);
          setTrigger(findTrigger(next, cursor));
          setActiveIndex(0);
        }}
        onSelect={() => {
          if (trigger && textareaRef.current) {
            const next = findTrigger(value, textareaRef.current.selectionStart);
            setTrigger(next?.start === trigger.start ? next : null);
            setActiveIndex(0);
          }
        }}
        onSendMessage={message => {
          setTrigger(null);
          onSendMessage(message);
        }}
        // Capture only menu keys so MessageBar retains its send, newline and IME handling.
        onKeyDownCapture={handleKeyDown}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-controls={isOpen ? menuId : undefined}
        aria-describedby={isOpen && status ? `${menuId}-status` : undefined}
        aria-activedescendant={
          isOpen && !status && activeSkill ? itemId(activeSkill) : undefined
        }
      />
    </>
  );
};
