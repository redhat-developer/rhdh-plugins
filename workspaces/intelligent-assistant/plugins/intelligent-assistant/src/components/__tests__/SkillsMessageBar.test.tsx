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
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { useSkills } from '../../hooks/useSkills';
import { mockT, mockUseTranslation } from '../../test-utils/mockTranslations';
import { SkillsMessageBar } from '../SkillsMessageBar';

jest.mock('../../hooks/useSkills');
jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: jest.fn(() => mockUseTranslation()),
}));

const mockUseSkills = useSkills as jest.MockedFunction<typeof useSkills>;
const skills = [
  { name: 'web_search', description: 'Search the web for information' },
  { name: 'code_interpreter', description: 'Execute and interpret code' },
  { name: 'summarize', description: 'Summarize documents or conversations' },
];
const readyState = { skills, loading: false, error: null, denied: false };

function setup(initialValue = '') {
  const onSendMessage = jest.fn();
  const user = userEvent.setup();
  function ControlledInput({ replacement }: { replacement?: string }) {
    const [value, setValue] = useState(initialValue);
    return (
      <SkillsMessageBar
        value={replacement ?? value}
        onChange={setValue}
        onSendMessage={message => {
          onSendMessage(message);
          setValue('');
        }}
        hasAttachButton={false}
      />
    );
  }
  const result = render(<ControlledInput />);
  const input = screen.getByRole('textbox') as HTMLTextAreaElement;
  return {
    ...result,
    input,
    user,
    onSendMessage,
    replaceDraft: (draft: string) =>
      result.rerender(<ControlledInput replacement={draft} />),
  };
}

const getSkill = (name: string) =>
  within(screen.getByRole('listbox')).getByText(`/${name}`);

// JSDOM does not lay out text, so supply the description's rendered dimensions.
const mockDescriptionDimensions = (
  description: string,
  dimensions: {
    clientHeight: number;
    scrollHeight: number;
    clientWidth: number;
    scrollWidth: number;
  },
) => {
  for (const property of [
    'clientHeight',
    'scrollHeight',
    'clientWidth',
    'scrollWidth',
  ] as const) {
    jest
      .spyOn(HTMLElement.prototype, property, 'get')
      .mockImplementation(function getDescriptionDimension(this: HTMLElement) {
        return this.textContent === description ? dimensions[property] : 0;
      });
  }
};

describe('SkillsMessageBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSkills.mockReturnValue(readyState);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists available skill names and descriptions after a slash', async () => {
    const { input, user } = setup();
    expect(mockUseSkills).toHaveBeenLastCalledWith(false);
    expect(input.tagName).toBe('TEXTAREA');
    expect(input).not.toHaveAttribute('role');
    expect(input).not.toHaveAttribute('aria-expanded');
    expect(input).not.toHaveAttribute('aria-controls');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.type(input, '/');

    expect(mockUseSkills).toHaveBeenLastCalledWith(true);
    expect(input).not.toHaveAttribute('aria-expanded');
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    expect(input).toHaveAttribute('aria-haspopup', 'listbox');
    const list = screen.getByRole('listbox', { name: 'Skills' });
    expect(input).toHaveAttribute('aria-controls', list.id);
    for (const skill of skills) {
      expect(within(list).getByText(`/${skill.name}`)).toBeVisible();
      expect(within(list).getByText(skill.description)).toBeVisible();
    }
  });

  it('shows the truncated description above the skill and still allows selection', async () => {
    const description =
      'Summarize documents or conversations, including the main findings, outstanding questions, and suggested follow-up actions for each participant.';
    mockDescriptionDimensions(description, {
      clientHeight: 40,
      scrollHeight: 80,
      clientWidth: 240,
      scrollWidth: 240,
    });
    mockUseSkills.mockReturnValue({
      ...readyState,
      skills: [{ name: 'summarize', description }],
    });
    const { input, user, onSendMessage } = setup('Please ');
    await user.type(input, '/');
    await user.hover(getSkill('summarize'));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent(description);
    await waitFor(() =>
      expect(tooltip).toHaveAttribute('data-popper-placement', 'top'),
    );
    expect(input).toHaveFocus();

    await user.click(getSkill('summarize'));

    expect(input).toHaveValue('Please /summarize ');
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onSendMessage).not.toHaveBeenCalled();
  });

  it.each([
    ['one line', 'Summarize documents', 20],
    ['two full lines', 'Summarize documents or conversations', 40],
    ['an empty description', '', 0],
  ] as const)(
    'does not show a tooltip for %s that fits',
    async (_label, description, height) => {
      mockDescriptionDimensions(description, {
        clientHeight: height,
        scrollHeight: height,
        clientWidth: 240,
        scrollWidth: 240,
      });
      mockUseSkills.mockReturnValue({
        ...readyState,
        skills: [{ name: 'summarize', description }],
      });
      const { input, user } = setup();
      await user.type(input, '/');
      await user.hover(getSkill('summarize'));

      // Wait beyond PatternFly's tooltip entry delay to catch unwanted tooltips.
      await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    },
  );

  it('updates the tooltip when resizing changes description overflow', async () => {
    const description = 'Summarize documents or conversations';
    const dimensions = {
      clientHeight: 40,
      scrollHeight: 40,
      clientWidth: 240,
      scrollWidth: 240,
    };
    mockDescriptionDimensions(description, dimensions);
    mockUseSkills.mockReturnValue({
      ...readyState,
      skills: [{ name: 'summarize', description }],
    });
    const originalResizeObserver = window.ResizeObserver;
    const resizeCallbacks = new Map<Element, () => void>();
    window.ResizeObserver = jest.fn().mockImplementation(callback => ({
      observe: (target: Element) =>
        resizeCallbacks.set(target, () => callback([{ target }])),
      unobserve: (target: Element) => resizeCallbacks.delete(target),
      disconnect: jest.fn(),
    }));

    try {
      const { input, user } = setup();
      await user.type(input, '/');
      const resizeDescription = resizeCallbacks.get(
        screen.getByText(description),
      )!;

      // A narrower menu can clip a long word without adding another line.
      dimensions.clientWidth = 120;
      act(() => resizeDescription());
      await user.hover(getSkill('summarize'));
      expect(await screen.findByRole('tooltip')).toHaveTextContent(description);

      dimensions.clientWidth = 240;
      act(() => resizeDescription());
      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
      );
      await user.unhover(getSkill('summarize'));
      await user.hover(getSkill('summarize'));
      await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    } finally {
      window.ResizeObserver = originalResizeObserver;
    }
  });

  it.each(['SUM', 'DOCUMENTS'])(
    'filters case-insensitively by name or description for /%s',
    async search => {
      const { input, user } = setup();
      await user.type(input, `/${search}`);

      expect(getSkill('summarize')).toBeVisible();
      expect(screen.queryByText('/web_search')).not.toBeInTheDocument();
      expect(screen.queryByText('/code_interpreter')).not.toBeInTheDocument();
    },
  );

  it('inserts a pointer-selected skill without losing context on either side', async () => {
    const { input, user, onSendMessage } = setup('Please  this document');
    await user.type(input, '/su', {
      initialSelectionStart: 7,
      initialSelectionEnd: 7,
    });
    await user.click(getSkill('summarize'));

    expect(input).toHaveValue('Please /summarize this document');
    expect(input).toHaveFocus();
    await waitFor(() => {
      expect(input.selectionStart).toBe('Please /summarize'.length);
    });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onSendMessage).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSendMessage).toHaveBeenCalledWith(
      'Please /summarize this document',
    );
  });

  it('selects with arrows and Enter while retaining surrounding text', async () => {
    const { input, user, onSendMessage } = setup('Please  now');
    await user.type(input, '/', {
      initialSelectionStart: 7,
      initialSelectionEnd: 7,
    });
    const firstActiveId = input.getAttribute('aria-activedescendant');
    const firstOption = screen.getByRole('option', { selected: true });
    expect(firstOption).toHaveAttribute('id', firstActiveId);
    expect(firstOption).toHaveTextContent('/web_search');
    expect(screen.getAllByRole('option', { selected: false })).toHaveLength(2);

    await user.keyboard('{ArrowDown}');
    const secondActiveId = input.getAttribute('aria-activedescendant');
    expect(secondActiveId).not.toBe(firstActiveId);
    const secondOption = screen.getByRole('option', { selected: true });
    expect(secondOption).toHaveAttribute('id', secondActiveId);
    expect(secondOption).toHaveTextContent('/code_interpreter');
    expect(firstOption).toHaveAttribute('aria-selected', 'false');
    expect(screen.getAllByRole('option', { selected: false })).toHaveLength(2);
    expect(input).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(input).toHaveValue('Please /code_interpreter now');
    expect(input).not.toHaveAttribute('aria-controls');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(onSendMessage).not.toHaveBeenCalled();
  });

  it('wraps backward through the skills using ArrowUp', async () => {
    const { input, user } = setup();
    await user.type(input, '/');
    await user.keyboard('{ArrowUp}{Enter}');
    expect(input).toHaveValue('/summarize ');
  });

  it('scrolls the title into view when keyboard navigation returns to the first skill', async () => {
    const { input, user, onSendMessage } = setup();
    await user.type(input, '/');
    const title = screen.getByRole('heading', { name: 'Skills' });
    title.scrollIntoView = jest.fn();

    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(title.scrollIntoView).not.toHaveBeenCalled();

    await user.keyboard('{ArrowUp}{ArrowUp}');

    expect(title.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    expect(
      document.getElementById(input.getAttribute('aria-activedescendant')!),
    ).toHaveTextContent('/web_search');
    expect(input).toHaveFocus();
    expect(input).toHaveValue('/');
    expect(onSendMessage).not.toHaveBeenCalled();
  });

  it('retains earlier skills and context when inserting another skill', async () => {
    const { input, user } = setup();
    await user.type(input, 'hi /su');
    await user.keyboard('{Enter}');
    // Wait for the selection's caret restoration before typing more context.
    await act(
      () =>
        new Promise<void>(resolve => {
          requestAnimationFrame(() => resolve());
        }),
    );
    await user.type(input, 'hello /co');
    await user.click(getSkill('code_interpreter'));

    expect(input).toHaveValue('hi /summarize hello /code_interpreter ');
  });

  it('shows a no-match state and leaves the input editable and sendable', async () => {
    const { input, user, onSendMessage } = setup();
    await user.type(input, '/unavailable');

    expect(screen.getByRole('status')).toHaveTextContent(
      mockT('skills.noMatch'),
    );
    expect(input).toHaveValue('/unavailable');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    await user.keyboard('{Enter}');
    expect(onSendMessage).toHaveBeenCalledWith('/unavailable');
  });

  it.each([
    ['empty catalog', { skills: [] }, 'skills.empty'],
    ['loading catalog', { skills: [], loading: true }, 'skills.loading'],
    [
      'catalog failure',
      { skills: [], error: new Error('Unavailable') },
      'skills.error',
    ],
    [
      'permission denied',
      { skills: [], denied: true },
      'skills.permissionDenied',
    ],
  ] as const)(
    'displays %s without blocking normal chat',
    async (_label, state, key) => {
      mockUseSkills.mockReturnValue({ ...readyState, ...state, skills: [] });
      const { input, user, onSendMessage } = setup();
      await user.type(input, '/');

      expect(screen.getByRole('status')).toHaveTextContent(mockT(key));
      expect(input).not.toBeDisabled();
      await user.type(input, 'ordinary chat');
      await user.keyboard('{Enter}');
      expect(onSendMessage).toHaveBeenCalledWith('/ordinary chat');
    },
  );

  it.each([
    ['matching skills', readyState],
    ['empty catalog', { ...readyState, skills: [] }],
    [
      'catalog failure',
      { ...readyState, skills: [], error: new Error('Unavailable') },
    ],
    ['permission denied', { ...readyState, skills: [], denied: true }],
  ])(
    'dismisses %s with Escape without modifying the draft',
    async (_label, state) => {
      mockUseSkills.mockReturnValue(state as ReturnType<typeof useSkills>);
      const { input, user, onSendMessage } = setup();
      await user.type(input, '/');
      await user.keyboard('{Escape}');
      expect(input).not.toHaveAttribute('aria-controls');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
      expect(input).toHaveValue('/');
      expect(input).toHaveFocus();
      expect(onSendMessage).not.toHaveBeenCalled();
    },
  );

  it('preserves Shift+Enter for a newline and Enter for normal chat', async () => {
    const { input, user, onSendMessage } = setup();
    await user.type(input, '/su');
    await user.keyboard('{Shift>}{Enter}{/Shift}');

    expect(input).toHaveValue('/su\n');
    expect(onSendMessage).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.type(input, 'context');
    await user.keyboard('{Enter}');
    expect(onSendMessage).toHaveBeenCalledWith('/su\ncontext');
  });

  it('does not open the typeahead for slashes within URLs', async () => {
    const { input, user } = setup();
    await user.type(input, 'See https://example.com/docs');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('See https://example.com/docs');
  });

  it('keeps composition Enter from inserting or sending a skill', async () => {
    const { input, user, onSendMessage } = setup();
    await user.type(input, '/su');
    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true, keyCode: 229 });
    fireEvent.compositionEnd(input);

    expect(input).toHaveValue('/su');
    expect(onSendMessage).not.toHaveBeenCalled();
    expect(getSkill('summarize')).toBeVisible();
  });

  it('replaces the complete slash token when the caret is inside it', async () => {
    const { input, user } = setup(' this document');
    await user.type(input, 'Please /summarize', {
      initialSelectionStart: 0,
      initialSelectionEnd: 0,
    });
    input.setSelectionRange('Please /sum'.length, 'Please /sum'.length);
    fireEvent.select(input);
    await user.click(getSkill('summarize'));

    expect(input).toHaveValue('Please /summarize this document');
    await waitFor(() => {
      expect(input.selectionStart).toBe('Please /summarize'.length);
    });
  });

  it('dismisses matches when the caret moves before the slash', async () => {
    const { input, user } = setup();
    await user.type(input, 'Please /su');
    input.setSelectionRange(0, 0);
    fireEvent.select(input);

    expect(input).not.toHaveAttribute('aria-controls');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(input).toHaveValue('Please /su');
  });

  it('dismisses matches on an outside click without changing the draft', async () => {
    const { input, user } = setup();
    await user.type(input, '/su');
    await user.click(document.body);

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(input).toHaveValue('/su');
  });

  it('dismisses stale matches when a saved prompt replaces the draft', async () => {
    const { input, user, replaceDraft, onSendMessage } = setup();
    await user.type(input, '/su');
    expect(getSkill('summarize')).toBeVisible();

    replaceDraft('Explain how to deploy this service');

    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(input).toHaveValue('Explain how to deploy this service');
    expect(input).not.toHaveAttribute('aria-controls');
    expect(onSendMessage).not.toHaveBeenCalled();
  });

  it('closes the typeahead when focus is moved away with Tab', async () => {
    const { input, user } = setup();
    await user.type(input, '/');
    await user.tab();
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
    expect(input).toHaveValue('/');
  });
});
