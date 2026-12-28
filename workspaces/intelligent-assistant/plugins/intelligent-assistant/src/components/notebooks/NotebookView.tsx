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

import { configApiRef, useApi } from '@backstage/core-plugin-api';

import { styled, useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import {
  ChatbotContent,
  ChatbotFooter,
  MessageBar,
  MessageBox,
} from '@patternfly/chatbot';
import {
  Alert,
  Button,
  Drawer,
  DrawerContent,
  DrawerContentBody,
  DrawerPanelContent,
  Flex,
  FlexItem,
  Icon,
  Tooltip,
  type AlertProps,
} from '@patternfly/react-core';
import { AddCircleOIcon, PlusIcon, TimesIcon } from '@patternfly/react-icons';
import { useQueryClient } from '@tanstack/react-query';

import { notebooksApiRef } from '../../api/notebooksApi';
import {
  NOTEBOOK_MAX_FILES,
  TEMP_CONVERSATION_ID,
  UNTITLED_NOTEBOOK_NAME,
} from '../../const';
import { useCreateNotebookMessage } from '../../hooks/notebooks/useCreateNotebookMessage';
import {
  useDocumentStatusPolling,
  type PendingUpload,
} from '../../hooks/notebooks/useDocumentStatusPolling';
import { useRenameDocument } from '../../hooks/notebooks/useRenameDocument';
import { useRenameNotebookWithAlert } from '../../hooks/notebooks/useRenameNotebookWithAlert';
import { useUploadDocument } from '../../hooks/notebooks/useUploadDocument';
import { useConversationMessages } from '../../hooks/useConversationMessages';
import { useLightspeedDrawerContext } from '../../hooks/useLightspeedDrawerContext';
import { useNotebookWelcomePrompts } from '../../hooks/useNotebookWelcomePrompts';
import { useStopConversation } from '../../hooks/useStopConversation';
import { useTranslation } from '../../hooks/useTranslation';
import botAvatarDark from '../../images/bot-avatar-dark.svg';
import botAvatarLight from '../../images/bot-avatar.svg';
import userAvatar from '../../images/user-avatar.svg';
import { NotebookSessionMetadata, SessionDocument } from '../../types';
import {
  ChatbotFootnoteWithIcon,
  enrichMessagesWithPersistedSources,
} from '../../utils/lightspeed-chatbox-utils';
import { runFileUploads } from '../../utils/notebook-upload-runner';
import { LightspeedChatBox } from '../LightspeedChatBox';
import { ToastAlertGroup } from '../ToastAlertGroup';
import { AddDocumentModal } from './AddDocumentModal';
import { DeleteDocumentModal } from './DeleteDocumentModal';
import { DocumentSidebar } from './DocumentSidebar';
import { useNotebookStream } from './NotebookStreamProvider';
import { OverwriteConfirmModal } from './OverwriteConfirmModal';
import { SidebarExpandIcon } from './SidebarCollapseIcon';
import { UploadResourceScreen } from './UploadResourceScreen';

const Root = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  width: '100%',
  overflow: 'hidden',
});

// Same absolute overlay as chat history when the documents panel is open in
// overlay/dock (RHDHBUGS-3931). Drawer min-width is cleared on StyledChatbot.
const StyledDrawer = styled(Drawer, {
  shouldForwardProp: prop => prop !== '$compactOverlay',
})<{ $compactOverlay?: boolean }>(({ $compactOverlay }) => ({
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  // Match Chat history panel: floating-default (#383838 dark).
  '& .pf-v6-c-drawer__panel, & .pf-v5-c-drawer__panel': {
    backgroundColor:
      'var(--pf-t--global--background--color--floating--default)',
  },
  '& .pf-v6-c-drawer__content, & .pf-v5-c-drawer__content, & .pf-v6-c-drawer__body, & .pf-v5-c-drawer__body':
    {
      backgroundColor:
        'var(--pf-t--global--background--color--primary--default)',
    },
  ...($compactOverlay
    ? {
        position: 'relative',
        '& > .pf-v6-c-drawer__main, & > .pf-v5-c-drawer__main': {
          position: 'relative',
          overflow: 'hidden',
        },
        '& > .pf-v6-c-drawer__main > .pf-v6-c-drawer__panel, & > .pf-v5-c-drawer__main > .pf-v5-c-drawer__panel':
          {
            position: 'absolute',
            inset: 0,
            width: '100%',
            minWidth: 0,
            maxWidth: '100%',
            zIndex: 1300,
            marginInlineEnd: 0,
            transform: 'none',
            '--pf-v6-c-drawer__panel--FlexBasis': '100%',
            '--pf-v6-c-drawer__panel--MinWidth': '0',
            '--pf-v6-c-drawer__panel--xl--MinWidth': '0',
          },
      }
    : {}),
}));

const StyledDrawerContent = styled(DrawerContent)({
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
});

const StyledDrawerContentBody = styled(DrawerContentBody)({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  backgroundColor: 'var(--pf-t--global--background--color--primary--default)',
});

const MainArea = styled('div')({
  display: 'flex',
  flexDirection: 'row',
  flex: 1,
  minHeight: 0,
  minWidth: 0,
});

const ContentColumn = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minWidth: 0,
  minHeight: 0,
  overflow: 'hidden',
  backgroundColor: 'var(--pf-t--global--background--color--primary--default)',
});

const TopBar = styled('div')(({ theme }) => ({
  display: 'flex',
  justifyContent: 'flex-end',
  padding: `${theme.spacing(1.5)} ${theme.spacing(2)}`,
}));

const MainContent = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  minWidth: 0,
});

// Match Chat new-chat welcome: grow with content and let StyledChatbotContent scroll.
// A flex:1 + height:100% MessageBox fills the parent so outer overflowY never engages,
// and justifyContent:flex-end on that inner scroller clips overflow without a usable
// scrollbar (RHDHBUGS-3751 / notebook details welcome in overlay & docked).
const WelcomeMessageBox = styled(MessageBox)({
  flex: 'none',
  height: 'auto !important',
  overflow: 'visible',
  maxWidth: 'unset !important',
  width: '100%',
  justifyContent: 'flex-end',
});

/** Pushes welcome content to the bottom when the panel is taller than the content. */
const WelcomeContentSpacer = styled('div')({
  flex: 1,
  minHeight: 0,
});

const NotebookContentArea = styled('div')(({ theme }) => ({
  width: '100%',
  marginBlockStart: theme.spacing(3),
}));

const PromptSuggestions = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
  width: '100%',
  marginBlock: theme.spacing(3),
  justifyContent: 'flex-start',
}));

// Empty-docs Important alert sits above MessageBar in the footer. PF inline
// alerts use primary, which can diverge from MessageBar's control surface
// (#292929 dark) — paint the same control token MessageBar uses.
const messageBarSurface =
  'var(--pf-t--global--background--color--control--default, var(--pf-t--global--background--color--primary--default))';

const FooterDisclaimer = styled('div')(({ theme }) => ({
  width: '100%',
  boxSizing: 'border-box',
  paddingBlockEnd: theme.spacing(1),
}));

const DisclaimerAlert = styled(Alert)({
  '--pf-v6-c-alert--BackgroundColor': messageBarSurface,
  '--pf-v6-c-alert--m-inline--BackgroundColor': messageBarSurface,
  backgroundColor: `${messageBarSurface} !important`,
  backgroundImage: 'none !important',
});

const PromptPill = styled('button')(({ theme }) => ({
  appearance: 'none',
  background: 'transparent',
  border: '1px solid var(--pf-t--global--border--color--default)',
  borderRadius: '999px',
  padding: `${theme.spacing(1)} ${theme.spacing(2.5)}`,
  fontSize: '0.875rem',
  color: 'var(--pf-t--global--text--color--regular)',
  cursor: 'pointer',
  transition: 'background-color 0.15s, border-color 0.15s',
  '&:hover': {
    backgroundColor:
      'var(--pf-t--global--background--color--secondary--default)',
    borderColor: 'var(--pf-t--global--border--color--hover)',
  },
}));

const StyledChatbotContent = styled(ChatbotContent)({
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  // PF sets `overflow: hidden` after `overflow-y: auto` on .pf-chatbot__content,
  // which clips the docked landing page with no way to scroll (RHDHBUGS-3751).
  // Double class + !important so we beat the PF stylesheet order.
  '&&': {
    overflowX: 'hidden',
    overflowY: 'auto',
  },
  WebkitOverflowScrolling: 'touch',
  '& .pf-chatbot__message-contents': {
    overflowX: 'hidden',
    overflowWrap: 'break-word',
    wordBreak: 'break-word',
  },
});

// Align footer with MessageBox inset (override PF 90%/60rem full-page footer).
// Same as Chat: no footer bg override so isPrimary matches MessageBar (#292929 dark).
const StyledChatbotFooter = styled(ChatbotFooter, {
  shouldForwardProp: prop => prop !== '$overlay',
})<{ $overlay?: boolean }>(({ theme, $overlay }) => ({
  '&.pf-chatbot__footer': {
    alignItems: 'stretch',
  },
  // Match Chat: hide ChatbotFooter's injected <hr> (MessageBar supplies the edge).
  '& > .pf-v6-c-divider': {
    display: 'none',
  },
  '&>.pf-chatbot__footer-container': {
    width: '100% !important',
    maxWidth: 'unset !important',
    margin: 0,
    padding:
      'var(--pf-t--global--spacer--sm) var(--pf-t--global--spacer--lg) var(--pf-t--global--spacer--lg) !important',
  },
  '.pf-chatbot.pf-m-compact & > .pf-chatbot__footer-container': {
    padding:
      '0 var(--pf-t--global--spacer--md) var(--pf-t--global--spacer--md) !important',
  },
  // Light page shell only — floating chrome keeps PF control-default pill.
  ...($overlay
    ? {}
    : {
        '& .pf-chatbot__message-bar': {
          backgroundColor:
            theme.palette.mode === 'light'
              ? theme.palette.grey[100]
              : undefined,
        },
      }),
}));
type NotebookViewProps = {
  sessionId: string;
  notebookName?: string;
  documents?: SessionDocument[];
  isDocumentsFetching?: boolean;
  metadata?: NotebookSessionMetadata;
  topicSummary?: string;
  userName?: string;
  avatar?: string;
  profileLoading: boolean;
  topicRestrictionEnabled: boolean;
  onClose: () => void;
  isCompact?: boolean;
  sidebarCollapsed: boolean;
  onSidebarCollapsedChange: (collapsed: boolean) => void;
  isUploadModalOpen: boolean;
  onUploadModalOpenChange: (open: boolean) => void;
  onUploadsInProgressChange?: (inProgress: boolean) => void;
  pendingUploadFiles?: File[];
  onPendingUploadFilesConsumed?: () => void;
};

export const NotebookView = ({
  sessionId,
  notebookName = UNTITLED_NOTEBOOK_NAME,
  documents = [],
  isDocumentsFetching = false,
  metadata,
  topicSummary,
  userName,
  avatar,
  profileLoading,
  topicRestrictionEnabled,
  onClose,
  isCompact = false,
  sidebarCollapsed,
  onSidebarCollapsedChange,
  isUploadModalOpen,
  onUploadModalOpenChange,
  onUploadsInProgressChange,
  pendingUploadFiles,
  onPendingUploadFilesConsumed,
}: NotebookViewProps) => {
  const theme = useTheme();
  const botAvatar =
    theme.palette.mode === 'dark' ? botAvatarDark : botAvatarLight;
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const configApi = useApi(configApiRef);
  const notebooksApi = useApi(notebooksApiRef);
  const { mutateAsync: notebookCreateMessage } = useCreateNotebookMessage();
  const { notebookDraftMessage, setNotebookDraftMessage } =
    useLightspeedDrawerContext();

  // Use notebook-specific model from config instead of chat's selected model
  const notebookModel =
    configApi.getOptionalString(
      'intelligent-assistant.notebooks.queryDefaults.model',
    ) || '';

  const [conversationId, setConversationId] = useState(
    metadata?.conversation_id ?? TEMP_CONVERSATION_ID,
  );
  const { mutate: stopConversation } = useStopConversation();

  // Streaming lives in a store above the display-mode remount boundary, so it
  // survives overlay/docked/fullscreen switches. This view only subscribes.
  const {
    messages: streamMessages,
    status: streamStatus,
    requestId,
    send: sendNotebookStream,
    stop: stopNotebookStream,
  } = useNotebookStream(sessionId);
  const isStreaming = streamStatus === 'streaming';

  const [announcement, setAnnouncement] = useState<string | undefined>(
    undefined,
  );
  const [deletingDocumentIds, setDeletingDocumentIds] = useState<Set<string>>(
    new Set(),
  );
  const [deleteDocumentTarget, setDeleteDocumentTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const handleDeleteDocument = useCallback((documentId: string) => {
    setDeleteDocumentTarget({ id: documentId, name: documentId });
  }, []);

  const { mutateAsync: renameDocument } = useRenameDocument();

  // Read-only: persisted (server) messages + transform. Displayed when the
  // store has no live/finished stream for this session. Sending is handled by
  // the stream store, not this hook.
  const { conversationMessages, scrollToBottomRef } = useConversationMessages(
    conversationId,
    userName,
    notebookModel,
    '',
    avatar,
  );

  // Show the store's transcript whenever there is an active or finished stream
  // for this session; otherwise fall back to persisted server messages.
  const messages = useMemo(() => {
    if (streamStatus === 'idle') {
      return conversationMessages;
    }
    if (streamStatus === 'complete') {
      return enrichMessagesWithPersistedSources(
        streamMessages,
        conversationMessages,
      );
    }
    return streamMessages;
  }, [streamStatus, streamMessages, conversationMessages]);

  // Keep the local conversation id in sync when the store resolves a temp
  // conversation to its real id (written into the session query cache).
  useEffect(() => {
    if (
      metadata?.conversation_id &&
      metadata.conversation_id !== conversationId
    ) {
      setConversationId(metadata.conversation_id);
    }
  }, [metadata?.conversation_id, conversationId]);

  // Announce the completed bot response for screen readers.
  const prevStatusRef = useRef(streamStatus);
  useEffect(() => {
    if (prevStatusRef.current === 'streaming' && streamStatus === 'complete') {
      const last = streamMessages[streamMessages.length - 1];
      if (last?.role === 'bot' && last.content) {
        setAnnouncement(`Message from Bot: ${last.content}`);
      }
    }
    prevStatusRef.current = streamStatus;
  }, [streamStatus, streamMessages]);

  const sendMessage = useCallback(
    (message: string | number) => {
      const text = message.toString();
      if (!text.trim()) return;
      setNotebookDraftMessage('');
      setAnnouncement(
        t('conversation.announcement.userMessage', { prompt: text }),
      );
      sendNotebookStream({
        prompt: text,
        seedMessages: messages,
        conversationId,
        userName,
        avatar: avatar || userAvatar,
        botAvatar,
        selectedModel: notebookModel,
        createMessage: (prompt: string, options?: { signal?: AbortSignal }) =>
          notebookCreateMessage({ prompt, sessionId, signal: options?.signal }),
        errorMessage: t('conversation.stream.error'),
      });
    },
    [
      sendNotebookStream,
      messages,
      conversationId,
      userName,
      avatar,
      botAvatar,
      notebookModel,
      notebookCreateMessage,
      sessionId,
      setNotebookDraftMessage,
      t,
    ],
  );

  const handleStopButton = useCallback(() => {
    if (requestId) {
      stopConversation(requestId);
    }
    stopNotebookStream();
    setAnnouncement(t('conversation.announcement.responseStopped'));
  }, [requestId, stopConversation, stopNotebookStream, t]);

  const notebookPrompts = useNotebookWelcomePrompts();
  const welcomePrompts = notebookPrompts.map(title => ({
    title,
    onClick: () => sendMessage(title),
  }));

  const uploadMutation = useUploadDocument();

  const [uploadingFileNames, setUploadingFileNames] = useState<string[]>([]);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [toastAlerts, setToastAlerts] = useState<Partial<AlertProps>[]>([]);
  const processedIds = useRef<Set<string>>(new Set());
  const [completedFileNames, setCompletedFileNames] = useState<Set<string>>(
    new Set(),
  );
  const [filesToOverwrite, setFilesToOverwrite] = useState<File[]>([]);
  const [allFilesForOverwrite, setAllFilesForOverwrite] = useState<File[]>([]);
  const [isOverwriteModalOpen, setIsOverwriteModalOpen] = useState(false);
  const [filesToAddToModal, setFilesToAddToModal] = useState<File[]>([]);

  const handleRenameDocument = useCallback(
    async (documentId: string, newTitle: string) => {
      try {
        await renameDocument({ sessionId, documentId, newTitle });
      } catch {
        setToastAlerts(prev => [
          {
            key: Date.now() + documentId,
            title: (t as Function)('notebook.document.rename.error', {
              documentName: documentId,
            }) as string,
            variant: 'danger',
          },
          ...prev,
        ]);
      }
    },
    [renameDocument, sessionId, t],
  );
  const handleRenameNotebook = useRenameNotebookWithAlert({
    setAlerts: setToastAlerts,
    getNotebookName: () => notebookName,
  });

  const confirmDeleteDocument = useCallback(async () => {
    if (!deleteDocumentTarget) return;
    const { id: documentId, name: documentName } = deleteDocumentTarget;
    setDeleteDocumentTarget(null);
    setDeletingDocumentIds(prev => new Set(prev).add(documentId));
    try {
      await notebooksApi.deleteDocument(sessionId, documentId);
      queryClient.invalidateQueries({
        queryKey: ['notebooks', 'documents', sessionId],
      });
      setToastAlerts(prev => [
        {
          key: Date.now() + documentId,
          title: (t as Function)('notebook.document.delete.success', {
            documentName,
          }) as string,
          variant: 'success',
        },
        ...prev,
      ]);
    } finally {
      setDeletingDocumentIds(prev => {
        const next = new Set(prev);
        next.delete(documentId);
        return next;
      });
    }
  }, [deleteDocumentTarget, notebooksApi, sessionId, queryClient, t]);

  const handleOpenUploadModal = () => onUploadModalOpenChange(true);
  const handleCloseUploadModal = () => onUploadModalOpenChange(false);

  const handleCloseNotebook = () => {
    onClose();
  };

  const handleFilesUploading = (files: File[]) => {
    setUploadingFileNames(prev => {
      const newNames = files
        .map(f => f.name)
        .filter(name => !prev.includes(name));
      return [...prev, ...newNames];
    });
  };

  const handleUploadStarted = (info: {
    fileName: string;
    documentId: string;
  }) => {
    processedIds.current.delete(info.documentId);
    setPendingUploads(prev => [
      ...prev,
      { fileName: info.fileName, documentId: info.documentId },
    ]);
  };

  const handleUploadFailed = (fileName: string) => {
    setUploadingFileNames(prev => prev.filter(n => n !== fileName));
    setToastAlerts(prev => [
      {
        key: Date.now() + fileName,
        title: (t as Function)('notebook.upload.failed', {
          fileName,
        }) as string,
        variant: 'danger',
      },
      ...prev,
    ]);
  };

  const handleDuplicatesFound = (duplicateFiles: File[], allFiles: File[]) => {
    setFilesToOverwrite(duplicateFiles);
    setAllFilesForOverwrite(allFiles);
    onUploadModalOpenChange(false);
    setIsOverwriteModalOpen(true);
  };

  const handleOverwriteConfirm = (filesToUpload: File[]) => {
    setIsOverwriteModalOpen(false);
    setFilesToOverwrite([]);
    setAllFilesForOverwrite([]);

    if (filesToUpload.length === 0) return;

    runFileUploads(uploadMutation, sessionId, filesToUpload, {
      onUploading: handleFilesUploading,
      onStarted: handleUploadStarted,
      onFailed: handleUploadFailed,
    });
  };

  const pendingUploadFilesRef = useRef<File[] | undefined>(undefined);
  useEffect(() => {
    if (!pendingUploadFiles || pendingUploadFiles.length === 0) {
      pendingUploadFilesRef.current = undefined;
      return;
    }
    if (pendingUploadFilesRef.current === pendingUploadFiles) {
      return;
    }
    pendingUploadFilesRef.current = pendingUploadFiles;
    runFileUploads(uploadMutation, sessionId, pendingUploadFiles, {
      onUploading: handleFilesUploading,
      onStarted: handleUploadStarted,
      onFailed: handleUploadFailed,
    });
    onPendingUploadFilesConsumed?.();
    // Upload handlers close over setState and are intentionally omitted from deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pendingUploadFiles,
    sessionId,
    uploadMutation,
    onPendingUploadFilesConsumed,
  ]);

  const handleFilesAddedToModal = () => {
    setFilesToAddToModal([]);
  };

  const handleOverwriteBack = () => {
    setIsOverwriteModalOpen(false);
    setFilesToAddToModal(allFilesForOverwrite);
    setFilesToOverwrite([]);
    setAllFilesForOverwrite([]);
    onUploadModalOpenChange(true);
  };

  const handleOverwriteCancel = () => {
    setIsOverwriteModalOpen(false);
    setFilesToOverwrite([]);
    setAllFilesForOverwrite([]);
  };

  const pollingResults = useDocumentStatusPolling(sessionId, pendingUploads);

  useEffect(() => {
    const completedOrFailed = pollingResults.filter(
      r =>
        (r.status === 'completed' ||
          r.status === 'failed' ||
          r.status === 'cancelled') &&
        !processedIds.current.has(r.documentId),
    );

    if (completedOrFailed.length === 0) return;

    const idsToRemove = new Set<string>();
    const namesToRemove = new Set<string>();
    const newAlerts: Partial<AlertProps>[] = [];

    const newCompletedNames = new Set<string>();

    for (const result of completedOrFailed) {
      processedIds.current.add(result.documentId);
      idsToRemove.add(result.documentId);
      namesToRemove.add(result.fileName);
      if (result.status === 'completed') {
        newCompletedNames.add(result.fileName);
      }

      if (result.status !== 'completed') {
        const errorDetail = result.error ? ` ${result.error}` : '';
        newAlerts.push({
          key: Date.now() + result.documentId,
          title: `${
            (t as Function)('notebook.upload.failed', {
              fileName: result.fileName,
            }) as string
          }${errorDetail}`,
          variant: 'danger',
        });
      }
    }

    setPendingUploads(prev => prev.filter(u => !idsToRemove.has(u.documentId)));
    setUploadingFileNames(prev =>
      prev.filter(name => !namesToRemove.has(name)),
    );
    if (newCompletedNames.size > 0) {
      setCompletedFileNames(prev => new Set([...prev, ...newCompletedNames]));
      queryClient.invalidateQueries({
        queryKey: ['notebooks', 'documents', sessionId],
      });
    }
    setToastAlerts(prev => [...newAlerts, ...prev]);
  }, [pollingResults, t, queryClient, sessionId]);

  const handleRemoveToastAlert = (key: React.Key) => {
    setToastAlerts(prev => prev.filter(a => a.key !== key));
  };

  const totalDocumentCount = documents.length + uploadingFileNames.length;
  const hasUploadsInProgress = pendingUploads.length > 0 || isDocumentsFetching;
  const hasNoDocuments = documents.length === 0;
  const isAddDisabled =
    totalDocumentCount >= NOTEBOOK_MAX_FILES || hasUploadsInProgress;

  useEffect(() => {
    onUploadsInProgressChange?.(hasUploadsInProgress);
  }, [hasUploadsInProgress, onUploadsInProgressChange]);

  const panelContent = (
    <DrawerPanelContent
      isResizable={!isCompact}
      defaultSize={isCompact ? '100%' : '310px'}
      minSize={isCompact ? '100%' : '232px'}
      maxSize={isCompact ? '100%' : '50%'}
      hasNoBorder
      resizeAriaLabel={t('notebook.view.sidebar.resize')}
    >
      <DocumentSidebar
        notebookName={notebookName}
        documents={documents}
        uploadingFileNames={uploadingFileNames}
        completedFileNames={completedFileNames}
        deletingDocumentIds={deletingDocumentIds}
        collapsed={sidebarCollapsed}
        hasUploadsInProgress={hasUploadsInProgress}
        onToggleCollapse={() => onSidebarCollapsedChange(!sidebarCollapsed)}
        onAddDocument={handleOpenUploadModal}
        onDeleteDocument={handleDeleteDocument}
        onRenameDocument={handleRenameDocument}
        onRenameNotebook={newName => handleRenameNotebook(sessionId, newName)}
      />
    </DrawerPanelContent>
  );

  const renderNotebookDisclaimerAlert = () => (
    <DisclaimerAlert isInline variant="info" title={t('aria.important')}>
      {t('disclaimer')}
    </DisclaimerAlert>
  );

  const renderMainContent = () => {
    if (hasNoDocuments && messages.length === 0) {
      return (
        <StyledChatbotContent isPrimary={!isCompact}>
          <Typography
            component="span"
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              minWidth: 0,
            }}
          >
            <UploadResourceScreen
              onUploadClick={handleOpenUploadModal}
              isProcessing={uploadingFileNames.length > 0}
            />
          </Typography>
        </StyledChatbotContent>
      );
    }
    if (messages.length > 0) {
      return (
        <StyledChatbotContent isPrimary={!isCompact}>
          <LightspeedChatBox
            userName={userName}
            messages={messages}
            profileLoading={profileLoading}
            announcement={announcement}
            ref={scrollToBottomRef}
            welcomePrompts={[]}
            conversationId={conversationId}
            isStreaming={isStreaming}
            topicRestrictionEnabled={topicRestrictionEnabled}
            showSourcesChipPopover
          />
        </StyledChatbotContent>
      );
    }
    return (
      <StyledChatbotContent isPrimary={!isCompact}>
        <WelcomeContentSpacer aria-hidden />
        <WelcomeMessageBox>
          {renderNotebookDisclaimerAlert()}
          <NotebookContentArea>
            <Typography
              sx={{
                fontSize: '2rem',
                fontWeight: 500,
                lineHeight: 1.25,
                py: 1,
              }}
            >
              {notebookName}
            </Typography>
            {topicSummary && (
              <Typography
                sx={{
                  fontSize: '1rem',
                  lineHeight: 2,
                  color: 'var(--pf-t--global--text--color--regular)',
                  pt: 0.5,
                }}
              >
                {topicSummary}
              </Typography>
            )}
          </NotebookContentArea>
          {welcomePrompts.length > 0 && (
            <PromptSuggestions>
              {welcomePrompts.map(prompt => (
                <PromptPill
                  key={prompt.title}
                  type="button"
                  onClick={prompt.onClick}
                >
                  {prompt.title}
                </PromptPill>
              ))}
            </PromptSuggestions>
          )}
        </WelcomeMessageBox>
      </StyledChatbotContent>
    );
  };

  return (
    <Root sx={isCompact ? { position: 'relative' } : undefined}>
      <ToastAlertGroup
        alerts={toastAlerts}
        onRemoveAlert={handleRemoveToastAlert}
      />
      <StyledDrawer
        isExpanded={!sidebarCollapsed}
        isInline
        position="start"
        $compactOverlay={isCompact && !sidebarCollapsed}
      >
        <StyledDrawerContent
          panelContent={!sidebarCollapsed ? panelContent : undefined}
        >
          <StyledDrawerContentBody>
            <MainArea>
              {sidebarCollapsed && !isCompact && (
                <Flex
                  direction={{ default: 'column' }}
                  alignItems={{ default: 'alignItemsCenter' }}
                  spaceItems={{ default: 'spaceItemsMd' }}
                  flex={{ default: 'flexNone' }}
                  style={{
                    paddingBlockStart: 'var(--pf-t--global--spacer--md)',
                    paddingInline: 'var(--pf-t--global--spacer--xs)',
                  }}
                >
                  <FlexItem>
                    <Tooltip
                      content={t('notebook.view.sidebar.expand')}
                      position="right"
                    >
                      <Button
                        variant="plain"
                        icon={
                          <Icon size="lg" isInline>
                            <SidebarExpandIcon />
                          </Icon>
                        }
                        onClick={() => onSidebarCollapsedChange(false)}
                        aria-label={t('notebook.view.sidebar.expand')}
                      />
                    </Tooltip>
                  </FlexItem>
                  <FlexItem>
                    <Tooltip
                      content={(() => {
                        if (hasUploadsInProgress)
                          return t('notebook.view.documents.uploadsInProgress');
                        if (isAddDisabled)
                          return t('notebook.view.documents.maxReached');
                        return t('notebook.view.documents.add');
                      })()}
                      position="right"
                    >
                      <Button
                        variant="plain"
                        icon={
                          <Icon isInline>
                            <AddCircleOIcon
                              color={
                                isAddDisabled
                                  ? 'var(--pf-t--global--icon--color--disabled)'
                                  : 'var(--pf-t--global--color--brand--default)'
                              }
                            />
                          </Icon>
                        }
                        onClick={
                          isAddDisabled ? undefined : handleOpenUploadModal
                        }
                        aria-label={t('notebook.view.documents.add')}
                        isDisabled={isAddDisabled}
                      />
                    </Tooltip>
                  </FlexItem>
                </Flex>
              )}

              <ContentColumn>
                {!isCompact && (
                  <TopBar>
                    <Button
                      variant="link"
                      style={{ textTransform: 'none' }}
                      onClick={handleCloseNotebook}
                      icon={<TimesIcon />}
                      iconPosition="end"
                    >
                      {t('notebook.view.close')}
                    </Button>
                  </TopBar>
                )}

                <MainContent>{renderMainContent()}</MainContent>

                <StyledChatbotFooter
                  $overlay={isCompact}
                  isPrimary={!isCompact}
                >
                  {hasNoDocuments && messages.length === 0 && (
                    <FooterDisclaimer>
                      {renderNotebookDisclaimerAlert()}
                    </FooterDisclaimer>
                  )}
                  {(() => {
                    const addResourceAction = (
                      <Button
                        variant="plain"
                        onClick={handleOpenUploadModal}
                        aria-label={t('notebook.view.documents.add')}
                        size="sm"
                      >
                        <PlusIcon />
                      </Button>
                    );
                    return hasNoDocuments ? (
                      <Tooltip
                        content={t('notebook.view.input.disabledTooltip')}
                        position="top"
                      >
                        <div>
                          <MessageBar
                            isPrimary={!isCompact}
                            hasAttachButton={false}
                            hasMicrophoneButton={false}
                            hasStopButton={false}
                            isSendButtonDisabled
                            isDisabled
                            value={notebookDraftMessage}
                            onChange={(_event, nextValue) =>
                              setNotebookDraftMessage(String(nextValue))
                            }
                            onSendMessage={sendMessage}
                            placeholder={t('notebook.view.input.placeholder')}
                            forceMultilineLayout
                            additionalActions={addResourceAction}
                            buttonProps={{
                              send: {
                                tooltipContent: t('tooltip.send'),
                              },
                            }}
                          />
                        </div>
                      </Tooltip>
                    ) : (
                      <MessageBar
                        isPrimary={!isCompact}
                        hasAttachButton={false}
                        hasMicrophoneButton
                        hasStopButton={isStreaming}
                        handleStopButton={
                          isStreaming ? handleStopButton : undefined
                        }
                        isSendButtonDisabled={isStreaming}
                        value={notebookDraftMessage}
                        onChange={(_event, nextValue) =>
                          setNotebookDraftMessage(String(nextValue))
                        }
                        onSendMessage={sendMessage}
                        placeholder={t('notebook.view.input.placeholder')}
                        forceMultilineLayout
                        additionalActions={addResourceAction}
                        buttonProps={{
                          microphone: {
                            tooltipContent: {
                              active: t('tooltip.microphone.active'),
                              inactive: t('tooltip.microphone.inactive'),
                            },
                          },
                          send: {
                            tooltipContent: t('tooltip.send'),
                          },
                        }}
                      />
                    );
                  })()}
                  <ChatbotFootnoteWithIcon
                    label={t('footer.accuracy.notebook.label')}
                  />
                </StyledChatbotFooter>
              </ContentColumn>
            </MainArea>
          </StyledDrawerContentBody>
        </StyledDrawerContent>
      </StyledDrawer>

      <AddDocumentModal
        isOpen={isUploadModalOpen}
        onClose={handleCloseUploadModal}
        sessionId={sessionId}
        existingDocumentNames={documents.map(d => d.title)}
        hasUploadsInProgress={hasUploadsInProgress}
        onFilesUploading={handleFilesUploading}
        onUploadStarted={handleUploadStarted}
        onUploadFailed={handleUploadFailed}
        onDuplicatesFound={handleDuplicatesFound}
        filesToAdd={filesToAddToModal}
        onFilesAdded={handleFilesAddedToModal}
        isCompact={isCompact}
      />

      <OverwriteConfirmModal
        isOpen={isOverwriteModalOpen}
        onClose={handleOverwriteCancel}
        onConfirm={handleOverwriteConfirm}
        onBack={handleOverwriteBack}
        allFiles={allFilesForOverwrite}
        duplicateFileNames={filesToOverwrite.map(f => f.name)}
        isCompact={isCompact}
      />

      <DeleteDocumentModal
        isOpen={deleteDocumentTarget !== null}
        onClose={() => setDeleteDocumentTarget(null)}
        onConfirm={confirmDeleteDocument}
        documentName={deleteDocumentTarget?.name ?? ''}
        isCompact={isCompact}
      />
    </Root>
  );
};
