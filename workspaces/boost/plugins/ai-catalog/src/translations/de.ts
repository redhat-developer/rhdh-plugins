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

import { createTranslationMessages } from '@backstage/core-plugin-api/alpha';
import { aiCatalogTranslationRef } from './ref';

/**
 * de translation for plugin.ai-catalog.
 * @public
 */
const aiCatalogTranslationDe = createTranslationMessages({
  ref: aiCatalogTranslationRef,
  messages: {
    'chat.welcomeTitle': 'Mit einem Agenten chatten',
    'chat.welcome': 'Wählen Sie einen Agenten aus und stellen Sie eine Frage.',
    'chat.welcomeAgent': 'Mit {{title}} chatten',
    'chat.welcomeSelected':
      'Stellen Sie eine Frage, um mit diesem Agenten zu chatten.',
    'chat.aiNoticeTitle': 'Wichtig',
    'chat.aiNotice':
      'Diese Funktion nutzt KI. Geben Sie keine personenbezogenen oder anderen vertraulichen Informationen ein.',
    'chat.accuracyFootnote':
      'KI-generierte Antworten können fehlerhaft sein. Überprüfen Sie wichtige Informationen.',
    'chat.selectAgent': 'Agent auswählen',
    'chat.messagePlaceholder': 'Frage stellen',
    'chat.send': 'Senden',
    'chat.agentLoadError': 'Agenten konnten nicht geladen werden',
    'chat.noAgents': 'Keine Chatagenten verfügbar',
    'chat.agentUnavailable':
      'Dieser Agent ist nicht verfügbar. Wählen Sie einen anderen Agenten aus.',
    'chat.noModel': 'Für diesen Agenten muss ein Modell konfiguriert sein.',
    'chat.useInChat': 'Im Chat verwenden',
    'chat.moreActions': 'Weitere Aktionen für {{title}}',
    'chat.chatWithAgent': 'Mit diesem Agenten chatten',
    'chat.selectPlaceholder': 'Wählen Sie einen Agenten für den Chat aus…',
    'chat.agentPlaceholder': 'Mit „{{title}}“ chatten…',
    'chat.copy': 'Antwort kopieren',
    'chat.copied': 'Antwort kopiert',
    'chat.copyError': 'Antwort konnte nicht kopiert werden',
    'chat.previewToolRunning': 'Richtliniensuche wird simuliert…',
    'chat.previewToolComplete': 'Simulierte Richtliniensuche abgeschlossen',
    'chat.submitted': 'Anfrage angenommen.',
    'chat.simulatedReply': 'Simulierte Antwort',
    'chat.runError': 'Antwort konnte nicht abgeschlossen werden',
    'chat.resourcesTab': 'KI-Ressourcen',
    'chat.title': 'Mit Agent chatten',
    'chat.history': 'Chatverlauf',
    'chat.openHistory': 'Verlauf öffnen',
    'chat.closeHistory': 'Verlauf schließen',
    'chat.newChat': 'Neuer Chat',
    'chat.untitled': 'Unbenannte Unterhaltung',
    'chat.conversationActions': 'Aktionen für {{title}}',
    'chat.delete': 'Löschen',
    'chat.cancel': 'Abbrechen',
    'chat.searchHistory': 'Chatverlauf durchsuchen',
    'chat.noHistoryMatch': 'Keine Unterhaltungen entsprechen Ihrer Suche',
    'chat.emptyHistory': 'Keine gespeicherten Unterhaltungen',
    'chat.listError': 'Chatverlauf konnte nicht geladen werden',
    'chat.transcript': 'Unterhaltungsverlauf',
    'chat.openError': 'Unterhaltung konnte nicht geöffnet werden',
    'chat.loading': 'Chat wird geladen',
    'chat.emptyConversation': 'Diese Unterhaltung enthält keine Nachrichten',
    'chat.deleteTitle': 'Unterhaltung löschen?',
    'chat.deletePrompt': '„{{title}}“ aus Ihrem Chatverlauf löschen?',
    'chat.deleteError': 'Unterhaltung konnte nicht gelöscht werden',
    'chat.accessDenied': 'Sie haben keinen Zugriff auf den Agentenchat',
    'catalog.card.sourceTitle': 'Quelle',
    'catalog.card.sourceAssetsTitle': 'Assets aus dieser Quelle',
    'catalog.page.title': 'KI-Katalog',
    'catalog.toolbar.allPrefix': 'Alle',
    'catalog.toolbar.search': 'Suche',
    'catalog.toolbar.viewGrid': 'Kartenansicht',
    'catalog.toolbar.viewTable': 'Tabellenansicht',
    'catalog.toolbar.filters': 'Filter',
    'catalog.filter.title': 'Filter',
    'catalog.filter.all': 'Alle',
    'catalog.filter.type': 'Typ',
    'catalog.filter.provider': 'Anbieter',
    'catalog.filter.owner': 'Eigentümer',
    'catalog.filter.tag': 'Tag',
    'catalog.filter.clearAll': 'Alle löschen',
    'catalog.card.assetDetailsTitle': 'KI-Asset-Details',
    'catalog.card.descriptionLabel': 'Beschreibung',
    'catalog.card.viewDetails': 'Details zu {{title}} anzeigen',
    'catalog.card.tagsLabel': 'Tags',
    'catalog.card.providerLabel': 'Anbieter',
    'catalog.card.usageTitle': 'Nutzung',
    'catalog.card.versionLabel': 'Version',
    'catalog.card.usageDownloadZip': 'ZIP herunterladen',
    'catalog.card.usageViewSource': 'Quelle anzeigen',
    'catalog.card.serverTypeLabel': 'Servertyp',
    'catalog.card.apiKeyLabel': 'API-Schlüssel erforderlich',
    'catalog.card.defaultModelLabel': 'Standardmodell',
    'catalog.card.rationaleLabel': 'Begründung',
    'catalog.card.disciplinesLabel': 'Disziplinen',
    'catalog.card.categoriesLabel': 'Kategorien',
    'catalog.card.relatedAgentsLabel': 'Verwandte Agenten',
    'catalog.card.ruleCategoryLabel': 'Regelkategorie',
    'catalog.card.toolsLabel': 'Werkzeuge',
    'catalog.card.remotesLabel': 'Remote-Endpunkte',
    'catalog.card.definitionLabel': 'Definition',
    'catalog.card.modelsTitle': 'Modelle',
    'catalog.card.modelTitle': 'Modell',
    'catalog.card.viewModels': 'Alle Modelle anzeigen',
    'catalog.card.modelsDialogTitle': 'Verfügbare Modelle',
    'catalog.card.modelSearch': 'Modelle suchen',
    'catalog.card.noModelsMatch':
      'Keine Modelle stimmen mit Ihrer Suche überein.',
    'catalog.card.instructionsTitle': 'Agentenanweisungen',
    'catalog.card.handoffDescriptionTitle': 'Übergabebeschreibung',
    'catalog.card.handoffTargetsTitle': 'Übergabeziele',
    'catalog.card.ragEnabledLabel': 'RAG aktiviert',
    'catalog.card.yes': 'Ja',
    'catalog.card.no': 'Nein',
    'catalog.table.name': 'Name',
    'catalog.table.type': 'Typ',
    'catalog.table.owner': 'Eigentümer',
    'catalog.table.provider': 'Anbieter',
    'catalog.table.description': 'Beschreibung',
    'catalog.empty.title': 'Keine KI-Assets verfügbar',
    'catalog.empty.description':
      'KI-Assets erscheinen hier, nachdem sie veröffentlicht oder aus Ihrem Katalog synchronisiert wurden. Beim ersten Laden kann dies einen Moment dauern.',
    'catalog.empty.refresh': 'Aktualisieren',
    'catalog.empty.learnMore': 'Veröffentlichung erlernen',
    'catalog.emptyFiltered.title': 'Keine KI-Assets entsprechen Ihren Filtern',
    'catalog.emptyFiltered.description':
      'Versuchen Sie, Ihre Such- oder Filterkriterien anzupassen, um zu finden, wonach Sie suchen.',
    'catalog.emptyFiltered.clearFilters': 'Filter löschen',
    'catalog.error.title': 'KI-Assets konnten nicht geladen werden',
    'catalog.error.description':
      'Beim Verbinden mit dem Katalog ist ein Problem aufgetreten. Überprüfen Sie Ihre Netzwerkverbindung und versuchen Sie es erneut.',
    'catalog.error.retry': 'Erneut versuchen',
    'nav.aiCatalog': 'KI-Katalog',
  },
});

export default aiCatalogTranslationDe;
