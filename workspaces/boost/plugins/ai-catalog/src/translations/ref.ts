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

import { createTranslationRef } from '@backstage/core-plugin-api/alpha';

export const aiCatalogMessages = {
  chat: {
    welcomeTitle: 'Chat with an agent',
    welcome: 'Select an agent below, then ask a question to get started.',
    welcomeAgent: 'Chat with {{title}}',
    welcomeSelected: 'Ask a question to start a conversation with this agent.',
    aiNoticeTitle: 'Important',
    aiNotice:
      'This feature uses AI technology. Do not include personal or other sensitive information in your input.',
    accuracyFootnote:
      'AI-generated responses may be inaccurate. Verify important information.',
    selectAgent: 'Select an agent',
    messagePlaceholder: 'Ask a question',
    send: 'Send',
    agentLoadError: 'Could not load agents',
    noAgents: 'No chat agents are available',
    agentUnavailable:
      'This agent is unavailable. Select another agent to continue.',
    noModel:
      'This agent needs a configured model before you can send a message.',
    useInChat: 'Use in Chat',
    moreActions: 'More actions for {{title}}',
    chatWithAgent: 'Chat with this agent',
    selectPlaceholder: 'Select an agent to chat with…',
    agentPlaceholder: 'Chat with “{{title}}”…',
    copy: 'Copy answer',
    copied: 'Answer copied',
    copyError: 'Could not copy the answer',
    previewToolRunning: 'Simulating a policy search…',
    previewToolComplete: 'Simulated policy search complete',
    submitted: 'Request accepted.',
    simulatedReply: 'Simulated response',
    runError: 'Could not complete the response',
    resourcesTab: 'AI Resources',
    title: 'Chat with agent',
    history: 'Chat history',
    openHistory: 'Open history',
    closeHistory: 'Close history',
    newChat: 'New chat',
    untitled: 'Untitled conversation',
    conversationActions: 'Actions for {{title}}',
    delete: 'Delete',
    cancel: 'Cancel',
    searchHistory: 'Search chat history',
    noHistoryMatch: 'No conversations match your search',
    emptyHistory: 'No saved conversations',
    listError: 'Could not load chat history',
    transcript: 'Conversation transcript',
    openError: 'Could not open the conversation',
    loading: 'Loading chat',
    emptyConversation: 'This conversation has no messages',
    deleteTitle: 'Delete conversation?',
    deletePrompt: 'Delete “{{title}}” from your chat history?',
    deleteError: 'Could not delete the conversation',
    accessDenied: 'You do not have access to agent chat',
  } as const,
  catalog: {
    page: {
      title: 'AI Catalog' as const,
    },
    toolbar: {
      allPrefix: 'All',
      search: 'Search',
      viewGrid: 'Card view',
      viewTable: 'Table view',
      filters: 'Filters',
    },
    filter: {
      title: 'Filters',
      all: 'All',
      type: 'Type',
      provider: 'Provider',
      owner: 'Owner',
      tag: 'Tag',
      clearAll: 'Clear all',
    },
    card: {
      assetDetailsTitle: 'AI asset details',
      sourceTitle: 'Source',
      sourceAssetsTitle: 'Assets from this source',
      descriptionLabel: 'Description',
      viewDetails: 'View {{title}} details',
      tagsLabel: 'Tags',
      providerLabel: 'Provider',
      usageTitle: 'Usage',
      versionLabel: 'Version',
      usageDownloadZip: 'Download ZIP',
      usageViewSource: 'View source',
      serverTypeLabel: 'Server type',
      apiKeyLabel: 'API key required',
      defaultModelLabel: 'Default model',
      rationaleLabel: 'Rationale',
      disciplinesLabel: 'Disciplines',
      categoriesLabel: 'Categories',
      relatedAgentsLabel: 'Related agents',
      ruleCategoryLabel: 'Rule category',
      toolsLabel: 'Tools',
      remotesLabel: 'Remote endpoints',
      definitionLabel: 'Definition',
      modelsTitle: 'Models',
      modelTitle: 'Model',
      viewModels: 'View all models',
      modelsDialogTitle: 'Available models',
      modelSearch: 'Search models',
      noModelsMatch: 'No models match your search.',
      instructionsTitle: 'Agent instructions',
      handoffDescriptionTitle: 'Handoff description',
      handoffTargetsTitle: 'Handoff targets',
      ragEnabledLabel: 'RAG Enabled',
      yes: 'Yes',
      no: 'No',
    },
    table: {
      name: 'Name',
      type: 'Type',
      owner: 'Owner',
      provider: 'Provider',
      description: 'Description',
    },
    empty: {
      title: 'No AI assets available',
      description:
        'AI assets appear here after they are published or synced from your catalog. On first load, this may take a moment.',
      refresh: 'Refresh',
      learnMore: 'Learn How to Publish',
    },
    emptyFiltered: {
      title: 'No AI assets match your filters',
      description:
        'Try adjusting your search or filter criteria to find what you are looking for.',
      clearFilters: 'Clear filters',
    },
    error: {
      title: 'Failed to load AI assets',
      description:
        'There was a problem connecting to the catalog. Check your network connection and try again.',
      retry: 'Retry',
    },
  },
  nav: {
    aiCatalog: 'AI Catalog',
  },
};

/**
 * Translation reference for the AI Catalog plugin.
 * @public
 */
export const aiCatalogTranslationRef = createTranslationRef({
  id: 'plugin.ai-catalog',
  messages: aiCatalogMessages,
});
