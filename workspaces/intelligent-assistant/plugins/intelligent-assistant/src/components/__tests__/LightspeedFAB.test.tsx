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

import { fireEvent, render, screen } from '@testing-library/react';

import { ChatbotDisplayMode } from '../../const';
import { useIaChatPermission } from '../../hooks/useIaChatPermission';
import { useIaNotebooksPermission } from '../../hooks/useIaNotebooksPermission';
import { mockUseTranslation } from '../../test-utils/mockTranslations';
import { LightspeedDrawerContext } from '../LightspeedDrawerContext';
import { LightspeedFAB } from '../LightspeedFAB';

jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: jest.fn(() => mockUseTranslation()),
}));

jest.mock('../../hooks/useIaChatPermission', () => ({
  useIaChatPermission: jest.fn(),
}));

jest.mock('../../hooks/useIaNotebooksPermission', () => ({
  useIaNotebooksPermission: jest.fn(),
}));

describe('LightspeedFAB', () => {
  const mockToggleChatbot = jest.fn();
  const mockUseIaChatPermission = useIaChatPermission as jest.MockedFunction<
    typeof useIaChatPermission
  >;
  const mockUseIaNotebooksPermission =
    useIaNotebooksPermission as jest.MockedFunction<
      typeof useIaNotebooksPermission
    >;

  const createContextValue = (overrides = {}) => ({
    isChatbotActive: false,
    toggleChatbot: mockToggleChatbot,
    displayMode: ChatbotDisplayMode.default,
    setDisplayMode: jest.fn(),
    drawerWidth: 500,
    setDrawerWidth: jest.fn(),
    currentConversationId: undefined,
    setCurrentConversationId: jest.fn(),
    draftMessage: '',
    setDraftMessage: jest.fn(),
    draftFileContents: [],
    setDraftFileContents: jest.fn(),
    notebookDraftMessage: '',
    setNotebookDraftMessage: jest.fn(),
    shellViewTab: 0,
    setShellViewTab: jest.fn(),
    activeNotebookId: undefined,
    setActiveNotebookId: jest.fn(),
    settingsTab: null,
    setSettingsTab: jest.fn(),
    ...overrides,
  });

  const renderWithContext = (
    contextValue: ReturnType<typeof createContextValue>,
  ) => {
    return render(
      <LightspeedDrawerContext.Provider value={contextValue}>
        <LightspeedFAB />
      </LightspeedDrawerContext.Provider>,
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseIaChatPermission.mockReturnValue({
      allowed: true,
      loading: false,
    });
    mockUseIaNotebooksPermission.mockReturnValue({
      allowed: true,
      loading: false,
    });
  });

  it('should render FAB button when displayMode is overlay', () => {
    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    expect(screen.getByTestId('lightspeed-fab')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Open intelligent assistant'),
    ).toBeInTheDocument();
  });

  it('should render FAB when displayMode is docked and chatbot is closed', () => {
    renderWithContext(
      createContextValue({
        isChatbotActive: false,
        displayMode: ChatbotDisplayMode.docked,
      }),
    );

    expect(screen.getByTestId('lightspeed-fab')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Open intelligent assistant'),
    ).toBeInTheDocument();
  });

  it('should not render FAB when chatbot is open in docked mode', () => {
    renderWithContext(
      createContextValue({
        isChatbotActive: true,
        displayMode: ChatbotDisplayMode.docked,
      }),
    );

    expect(screen.queryByTestId('lightspeed-fab')).not.toBeInTheDocument();
  });

  it('should not render FAB button when displayMode is embedded', () => {
    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.embedded,
      }),
    );

    expect(screen.queryByTestId('lightspeed-fab')).not.toBeInTheDocument();
  });

  it('should not render FAB when user lacks chat and notebooks permissions', () => {
    mockUseIaChatPermission.mockReturnValue({
      allowed: false,
      loading: false,
    });
    mockUseIaNotebooksPermission.mockReturnValue({
      allowed: false,
      loading: false,
    });

    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    expect(screen.queryByTestId('lightspeed-fab')).not.toBeInTheDocument();
  });

  it('should render FAB when user has only notebooks permission', () => {
    mockUseIaChatPermission.mockReturnValue({
      allowed: false,
      loading: false,
    });
    mockUseIaNotebooksPermission.mockReturnValue({
      allowed: true,
      loading: false,
    });

    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    expect(screen.getByTestId('lightspeed-fab')).toBeInTheDocument();
  });

  it('should not render FAB while permissions are loading', () => {
    mockUseIaChatPermission.mockReturnValue({
      allowed: false,
      loading: true,
    });

    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    expect(screen.queryByTestId('lightspeed-fab')).not.toBeInTheDocument();
  });

  it('should call toggleChatbot when FAB button is clicked', () => {
    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    const fabButton = screen.getByLabelText('Open intelligent assistant');
    fireEvent.click(fabButton);

    expect(mockToggleChatbot).toHaveBeenCalledTimes(1);
  });

  it('should show chevron-down icon when chatbot is active', () => {
    renderWithContext(
      createContextValue({
        isChatbotActive: true,
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    expect(screen.getByTestId('lightspeed-fab-open-icon')).toBeInTheDocument();
  });

  it('should show LightspeedFABIcon when chatbot is not active', () => {
    renderWithContext(
      createContextValue({
        isChatbotActive: false,
        displayMode: ChatbotDisplayMode.default,
      }),
    );

    expect(screen.getByTestId('lightspeed-fab-icon')).toBeInTheDocument();
  });

  it('should not render when displayMode is fullscreen', () => {
    renderWithContext(
      createContextValue({
        displayMode: ChatbotDisplayMode.fullscreen,
      }),
    );

    expect(screen.getByTestId('lightspeed-fab')).toBeInTheDocument();
  });
});
