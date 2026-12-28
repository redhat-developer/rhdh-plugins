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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useMatch, useNavigate } from 'react-router-dom';

import { useAppDrawer } from '@red-hat-developer-hub/backstage-plugin-app-react';

import type {
  LightspeedDrawerContextType,
  LightspeedEmbeddedNotebooksTarget,
} from '../components/LightspeedDrawerContext';
import {
  ChatbotDisplayMode,
  LIGHTSPEED_APP_DRAWER_ID,
  LIGHTSPEED_DOCKED_DRAWER_WIDTH_PX,
  LIGHTSPEED_PATH,
} from '../const';
import type { FileContent } from '../types';
import { useBackstageUserIdentity } from './useBackstageUserIdentity';
import { useDisplayModeSettings } from './useDisplayModeSettings';
import type { SettingsTab } from './useSettingsPanelUrlState';

function lightspeedRoutePath(conversationId?: string): string {
  return conversationId
    ? `${LIGHTSPEED_PATH}/conversation/${conversationId}`
    : LIGHTSPEED_PATH;
}

/**
 * Encapsulates LightspeedDrawerProvider state, routing, and ApplicationDrawer sync.
 *
 * @internal
 */
export function useLightspeedProviderState(): {
  contextValue: LightspeedDrawerContextType;
  shouldRenderOverlayModal: boolean;
  closeChatbot: () => void;
} {
  const navigate = useNavigate();
  const location = useLocation();
  const { openDrawer, closeDrawer } = useAppDrawer();
  const user = useBackstageUserIdentity();
  const {
    displayMode: persistedDisplayMode,
    setDisplayMode: setPersistedDisplayMode,
  } = useDisplayModeSettings(user, ChatbotDisplayMode.default);

  const [displayModeState, setDisplayModeState] =
    useState<ChatbotDisplayMode>(persistedDisplayMode);
  const [isOpen, setIsOpen] = useState(false);
  const [drawerWidth, setDrawerWidth] = useState(
    LIGHTSPEED_DOCKED_DRAWER_WIDTH_PX,
  );
  const [currentConversationIdState, setCurrentConversationIdState] = useState<
    string | undefined
  >(undefined);
  const [draftMessage, setDraftMessageState] = useState('');
  const [draftFileContents, setDraftFileContentsState] = useState<
    FileContent[]
  >([]);
  const [notebookDraftMessage, setNotebookDraftMessageState] = useState('');
  const [shellViewTab, setShellViewTabState] = useState(0);
  const [activeNotebookId, setActiveNotebookIdState] = useState<
    string | undefined
  >(undefined);
  const [settingsTab, setSettingsTabState] = useState<SettingsTab | null>(null);
  const setSettingsTab = useCallback((tab: SettingsTab | null) => {
    setSettingsTabState(tab);
  }, []);
  const shellViewTabRef = useRef(shellViewTab);
  shellViewTabRef.current = shellViewTab;
  const setShellViewTab = useCallback((tab: number) => {
    const next = tab === 1 ? 1 : 0;
    shellViewTabRef.current = next;
    setShellViewTabState(next);
  }, []);
  const openedViaFABRef = useRef(false);
  const dockedAfterLeavingFullscreenRef = useRef(false);
  /** True while navigating off /lightspeed after user chose overlay/docked (URL can lag persisted mode). */
  const leavingLightspeedForNonEmbeddedShellRef = useRef(false);
  /** True until overlay/docked LightspeedChat consumes it (new mount after leaving fullscreen route). */
  const pendingOverlayThreadHandoffRef = useRef(false);
  /** Used to detect in-app moves (e.g. Chat ↔ Notebooks) so display mode is not reset to embedded. */
  const lightspeedPathnamePrevRef = useRef<string | null>(null);
  /** Path to restore when leaving fullscreen (pathname + search). */
  const preFullscreenPathRef = useRef<string | null>(null);

  const isLightspeedRouteRef = useRef(false);
  const isOnNotebooksPathRef = useRef(false);
  const persistedDisplayModeRef = useRef(persistedDisplayMode);

  const isLightspeedRoute = location.pathname.startsWith(LIGHTSPEED_PATH);
  isLightspeedRouteRef.current = isLightspeedRoute;
  isOnNotebooksPathRef.current = location.pathname.startsWith(
    `${LIGHTSPEED_PATH}/notebooks`,
  );
  persistedDisplayModeRef.current = persistedDisplayMode;
  const conversationMatch = useMatch(
    `${LIGHTSPEED_PATH}/conversation/:conversationId`,
  );
  const conversationId = conversationMatch?.params?.conversationId;

  const syncShellDrawerForMode = useCallback(
    (mode: ChatbotDisplayMode) => {
      if (mode === ChatbotDisplayMode.docked) {
        if (isLightspeedRoute) {
          dockedAfterLeavingFullscreenRef.current = true;
        } else {
          openDrawer(LIGHTSPEED_APP_DRAWER_ID);
        }
      } else {
        dockedAfterLeavingFullscreenRef.current = false;
        closeDrawer(LIGHTSPEED_APP_DRAWER_ID);
      }
    },
    [closeDrawer, isLightspeedRoute, openDrawer],
  );

  const resolveReturnPath = useCallback(() => {
    const stored = preFullscreenPathRef.current;
    preFullscreenPathRef.current = null;
    if (!stored) {
      return '/catalog';
    }
    const pathOnly = stored.split('?')[0] || stored;
    if (pathOnly.startsWith(LIGHTSPEED_PATH)) {
      return '/catalog';
    }
    return stored;
  }, []);

  const capturePreFullscreenPath = useCallback(() => {
    if (location.pathname.startsWith(LIGHTSPEED_PATH)) {
      return;
    }
    preFullscreenPathRef.current = `${location.pathname}${location.search}`;
  }, [location.pathname, location.search]);

  const navigateBackOrGoToCatalog = useCallback(() => {
    if (!openedViaFABRef.current) {
      navigate(resolveReturnPath());
      openedViaFABRef.current = true;
      return;
    }
    navigate(-1);
  }, [navigate, resolveReturnPath]);

  /**
   * Leaving /lightspeed for overlay/docked must not use navigate(-1): after the first FAB
   * open, navigateBackOrGoToCatalog uses -1 and can land back on /lightspeed (fullscreen).
   */
  const leaveLightspeedRouteForShellDisplayMode = useCallback(() => {
    navigate(resolveReturnPath(), { replace: true });
  }, [navigate, resolveReturnPath]);

  useEffect(() => {
    const pathname = location.pathname;
    const prevPathname = lightspeedPathnamePrevRef.current;
    const isUnderLightspeedPath = (p: string | null) =>
      Boolean(p && p.startsWith(LIGHTSPEED_PATH));
    const isInternalLightspeedRouteChange =
      isUnderLightspeedPath(prevPathname) &&
      isUnderLightspeedPath(pathname) &&
      prevPathname !== pathname;

    if (!isLightspeedRoute) {
      leavingLightspeedForNonEmbeddedShellRef.current = false;
    }

    if (conversationId) {
      setCurrentConversationIdState(conversationId);
    } else if (isLightspeedRoute) {
      // On `/lightspeed` without a `:conversationId` segment, URL implies a fresh thread.
      // When navigating to another app route (overlay/docked), keep the last id so display
      // mode switches and re-entry to fullscreen stay on the active conversation.
      setCurrentConversationIdState(undefined);
    }

    if (isLightspeedRoute) {
      if (!isInternalLightspeedRouteChange) {
        if (
          leavingLightspeedForNonEmbeddedShellRef.current &&
          persistedDisplayMode !== ChatbotDisplayMode.embedded
        ) {
          setDisplayModeState(persistedDisplayMode);
        } else {
          setDisplayModeState(ChatbotDisplayMode.embedded);
        }
      }
      setIsOpen(true);
      if (!dockedAfterLeavingFullscreenRef.current) {
        closeDrawer(LIGHTSPEED_APP_DRAWER_ID);
      }
    } else if (persistedDisplayMode === ChatbotDisplayMode.embedded) {
      // Off /lightspeed there is no fullscreen surface; keep/use overlay so the assistant
      // can stay open across app navigation (e.g. fullscreen → Settings). FAB open must
      // honor this shell mode — see openChatbot (RHDHBUGS-4169).
      setDisplayModeState(ChatbotDisplayMode.default);
    } else {
      setDisplayModeState(persistedDisplayMode);
    }

    lightspeedPathnamePrevRef.current = pathname;
  }, [
    closeDrawer,
    conversationId,
    isLightspeedRoute,
    location.pathname,
    persistedDisplayMode,
  ]);

  useEffect(() => {
    if (
      !isLightspeedRoute &&
      isOpen &&
      displayModeState === ChatbotDisplayMode.docked
    ) {
      openDrawer(LIGHTSPEED_APP_DRAWER_ID);
      dockedAfterLeavingFullscreenRef.current = false;
    }
  }, [displayModeState, isLightspeedRoute, isOpen, openDrawer]);

  const openChatbot = useCallback(() => {
    openedViaFABRef.current = true;
    let rawMode = persistedDisplayMode || ChatbotDisplayMode.default;
    // Off the IA route there is no fullscreen surface — the route effect already uses
    // overlay as the shell. Opening via FAB must not jump back to /intelligent-assistant
    // just because storage still says embedded (RHDHBUGS-4169). Fullscreen is entered
    // via the display-mode menu (setDisplayMode), not the FAB, when off-route.
    if (!isLightspeedRoute && rawMode === ChatbotDisplayMode.embedded) {
      rawMode = ChatbotDisplayMode.default;
    }

    if (rawMode === ChatbotDisplayMode.embedded) {
      // Reached only while already on the IA route (off-route embedded is remapped above).
      setDisplayModeState(ChatbotDisplayMode.embedded);
      closeDrawer(LIGHTSPEED_APP_DRAWER_ID);
      setIsOpen(true);
      return;
    }

    setDisplayModeState(rawMode);

    if (rawMode === ChatbotDisplayMode.docked) {
      openDrawer(LIGHTSPEED_APP_DRAWER_ID);
    } else {
      closeDrawer(LIGHTSPEED_APP_DRAWER_ID);
    }

    setIsOpen(true);
  }, [closeDrawer, isLightspeedRoute, openDrawer, persistedDisplayMode]);

  const closeChatbot = useCallback(() => {
    dockedAfterLeavingFullscreenRef.current = false;
    if (displayModeState === ChatbotDisplayMode.embedded && isLightspeedRoute) {
      navigateBackOrGoToCatalog();
    }
    if (displayModeState === ChatbotDisplayMode.docked) {
      closeDrawer(LIGHTSPEED_APP_DRAWER_ID);
    }
    setIsOpen(false);
  }, [
    closeDrawer,
    displayModeState,
    isLightspeedRoute,
    navigateBackOrGoToCatalog,
  ]);

  const toggleChatbot = useCallback(() => {
    if (isOpen) {
      closeChatbot();
    } else {
      openChatbot();
    }
  }, [isOpen, openChatbot, closeChatbot]);

  const setCurrentConversationId = useCallback(
    (id: string | undefined) => {
      setCurrentConversationIdState(id);
      // Refs: first-stream completion calls onStart after unmount / mode change; a stale
      // embedded + /lightspeed closure would navigate back to fullscreen without this.
      // Skip navigation when the user is on a notebooks path — conversation route updates
      // must not overwrite the notebooks URL (fixes notebook closing on mode switch).
      if (
        persistedDisplayModeRef.current === ChatbotDisplayMode.embedded &&
        isLightspeedRouteRef.current &&
        !isOnNotebooksPathRef.current
      ) {
        navigate(
          {
            pathname: lightspeedRoutePath(id),
            search: location.search,
          },
          { replace: true },
        );
      }
    },
    [navigate, location.search],
  );

  const setDraftMessage = useCallback((message: string) => {
    setDraftMessageState(message);
  }, []);

  const setDraftFileContents = useCallback((files: FileContent[]) => {
    setDraftFileContentsState(files);
  }, []);

  const setNotebookDraftMessage = useCallback((message: string) => {
    setNotebookDraftMessageState(message);
  }, []);

  const activeNotebookIdRef = useRef(activeNotebookId);
  activeNotebookIdRef.current = activeNotebookId;

  // Clear notebook draft when switching notebooks so drafts do not leak.
  // Display-mode remounts keep the same id, so the draft is preserved.
  const setActiveNotebookId = useCallback((id: string | undefined) => {
    if (activeNotebookIdRef.current !== id) {
      setNotebookDraftMessageState('');
    }
    activeNotebookIdRef.current = id;
    setActiveNotebookIdState(id);
  }, []);

  const consumePendingOverlayThreadHandoff = useCallback(() => {
    if (!pendingOverlayThreadHandoffRef.current) {
      return false;
    }
    pendingOverlayThreadHandoffRef.current = false;
    return true;
  }, []);

  const setDisplayMode = useCallback(
    (
      mode: ChatbotDisplayMode,
      conversationIdParam?: string,
      embeddedNotebooks?: LightspeedEmbeddedNotebooksTarget,
    ) => {
      if (mode === displayModeState) {
        return;
      }
      setPersistedDisplayMode(mode);
      syncShellDrawerForMode(mode);

      if (mode === ChatbotDisplayMode.embedded) {
        capturePreFullscreenPath();
        if (embeddedNotebooks) {
          const path =
            embeddedNotebooks === 'notebooks'
              ? `${LIGHTSPEED_PATH}/notebooks`
              : `${LIGHTSPEED_PATH}/notebooks/${embeddedNotebooks.notebookSessionId}`;
          navigate(path);
        } else if (shellViewTabRef.current === 1) {
          navigate(`${LIGHTSPEED_PATH}/notebooks`);
        } else {
          const convId = conversationIdParam ?? currentConversationIdState;
          navigate(lightspeedRoutePath(convId));
        }
        setIsOpen(true);
      } else {
        if (isLightspeedRoute) {
          leavingLightspeedForNonEmbeddedShellRef.current = true;
          pendingOverlayThreadHandoffRef.current = true;
          leaveLightspeedRouteForShellDisplayMode();
        }
        setIsOpen(true);
      }
    },
    [
      capturePreFullscreenPath,
      currentConversationIdState,
      displayModeState,
      isLightspeedRoute,
      leaveLightspeedRouteForShellDisplayMode,
      navigate,
      setPersistedDisplayMode,
      syncShellDrawerForMode,
    ],
  );

  const shouldRenderOverlayModal =
    isOpen &&
    displayModeState === ChatbotDisplayMode.default &&
    !isLightspeedRoute;

  const contextValue = useMemo(
    () => ({
      isChatbotActive: isOpen,
      toggleChatbot,
      displayMode: displayModeState,
      setDisplayMode,
      drawerWidth,
      setDrawerWidth,
      currentConversationId: currentConversationIdState,
      setCurrentConversationId,
      draftMessage,
      setDraftMessage,
      draftFileContents,
      setDraftFileContents,
      notebookDraftMessage,
      setNotebookDraftMessage,
      consumePendingOverlayThreadHandoff,
      shellViewTab,
      setShellViewTab,
      activeNotebookId,
      setActiveNotebookId,
      settingsTab,
      setSettingsTab,
    }),
    [
      isOpen,
      toggleChatbot,
      displayModeState,
      setDisplayMode,
      drawerWidth,
      currentConversationIdState,
      setCurrentConversationId,
      draftMessage,
      setDraftMessage,
      draftFileContents,
      setDraftFileContents,
      notebookDraftMessage,
      setNotebookDraftMessage,
      consumePendingOverlayThreadHandoff,
      shellViewTab,
      setShellViewTab,
      activeNotebookId,
      setActiveNotebookId,
      settingsTab,
      setSettingsTab,
    ],
  );

  return {
    contextValue,
    shouldRenderOverlayModal,
    closeChatbot,
  };
}
