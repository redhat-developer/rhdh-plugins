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

import { intelligentAssistantTranslationRef } from './ref';

/**
 * de translation for plugin.intelligent-assistant.
 * @public
 */
const intelligentAssistantTranslationDe = createTranslationMessages({
  ref: intelligentAssistantTranslationRef,
  full: true,
  messages: {
    'aria.chatHistoryMenu': 'Chatverlauf-Menü',
    'modelSelector.visionScreenshot.line1': 'Bildanalyse wird unterstützt.',
    'modelSelector.visionScreenshot.line2':
      'Ein Screenshot wird Ihrer Nachricht beigefügt.',
    'modelSelector.visionScreenshot.ariaLabel':
      'Screenshot-Kontext für Vision-Modell',
    'modelSelector.disabledTooltip':
      'Jede Chatsitzung unterstützt nur ein Modell. Um das Modell zu wechseln, öffnen Sie einen neuen Chat.',
    'aria.chatbotSelector': 'Chatbot-Auswahl',
    'aria.close': 'Chatbot schließen',
    'aria.closeDrawerPanel': 'Leistenbereich schließen',
    'aria.important': 'Wichtig',
    'aria.options.label': 'Optionen',
    'aria.resize': 'Größe ändern',
    'aria.scroll.down': 'Zurück nach unten',
    'aria.scroll.up': 'Zurück nach oben',
    'aria.search.placeholder': 'Suchen',
    'aria.searchPreviousConversations': 'Vorherige Unterhaltungen durchsuchen',
    'attach.menu.description': 'JSON-, YAML- oder TXT-Datei anhängen',
    'attach.menu.title': 'Anhängen',
    'button.newChat': 'Neuer Chat',
    'chatbox.emptyState.noPinnedChats':
      'Chats anheften, damit sie immer oben bleiben',
    'chatbox.emptyState.noRecentChats': 'Keine kürzlichen Chats',
    'chatbox.emptyState.noResults.body':
      'Passen Sie Ihre Suchanfrage an, und versuchen Sie es erneut. Überprüfen Sie Ihre Rechtschreibung, oder versuchen Sie es mit einem allgemeineren Begriff.',
    'chatbox.emptyState.noResults.title': 'Keine Ergebnisse gefunden',
    'chatbox.fileUpload.failed': 'Datei-Upload fehlgeschlagen',
    'chatbox.fileUpload.infoText':
      'Unterstützte Dateitypen: .txt, .yaml und .json. Die max. Dateigröße beträgt 25 MB.',
    'chatbox.header.title': 'Intelligenter Assistent im Developer Hub',
    'chatbox.message.placeholder': 'Prompt eingeben.',
    'skills.title': 'Fähigkeiten',
    'skills.loading': 'Fähigkeiten werden geladen...',
    'skills.noMatch': 'Keine passenden Fähigkeiten gefunden.',
    'skills.empty': 'Keine Fähigkeiten verfügbar.',
    'skills.error':
      'Fähigkeiten konnten nicht geladen werden. Sie können den Chat weiterhin nutzen.',
    'skills.permissionDenied':
      'Sie haben keine Berechtigung, auf Fähigkeiten zuzugreifen. Sie können den Chat weiterhin nutzen.',
    'chatbox.provider.other': 'Andere',
    'chatbox.search.placeholder': 'Suchen',
    'chatbox.welcome.description': 'wie kann ich Ihnen heute helfen?',
    'chatbox.welcome.greeting': 'Hallo {{userName}}',
    'common.cancel': 'Abbrechen',
    'common.close': 'Schließen',
    'common.loading': 'Ladevorgang',
    'common.noSearchResults': 'Keine Ergebnisse, die der Suche entsprechen',
    'common.readMore': 'Weitere Informationen',
    'common.retry': 'Versuchen Sie es erneut',
    'conversation.addToPinnedChats': 'Anheften',
    'conversation.announcement.responseStopped': 'Antwort angehalten.',
    'conversation.stream.error':
      'Beim Generieren der Antwort ist etwas schiefgelaufen. Bitte versuchen Sie es erneut.',
    'conversation.announcement.userMessage':
      'Nachricht vom Benutzer: {{prompt}}. Nachricht vom Bot wird geladen.',
    'conversation.category.pinnedChats': 'Angeheftete Chats',
    'conversation.category.recent': 'Chats',
    'conversation.category.savedPrompts': 'Gespeicherte Prompts',
    'conversation.delete': 'Löschen',
    'conversation.delete.confirm.action': 'Löschen',
    'conversation.delete.confirm.message':
      'Dieser Chat wird hier nicht mehr angezeigt. Dadurch werden auch zugehörige Aktivitäten wie Prompts, Antworten und Feedback aus Ihren Aktivitäten gelöscht.',
    'conversation.delete.confirm.title': '„{{chatName}}“ löschen?',
    'conversation.removeFromPinnedChats': 'Lösen',
    'conversation.rename': 'Umbenennen',
    'conversation.rename.confirm.action': 'Umbenennen',
    'conversation.rename.confirm.title': 'Chat umbenennen?',
    'conversation.rename.placeholder': 'Chatname',
    disclaimer:
      'Dieses Feature nutzt KI-Technologie. Geben Sie bei Ihrer Eingabe keine persönlichen oder sonstigen sensiblen Informationen an. Interaktionen können dazu genutzt werden, die Produkte oder Dienstleistungen von Red Hat zu verbessern.',
    'error.context.fileAttachment':
      'useFileAttachmentContext muss innerhalb eines FileAttachmentContextProvider liegen.',
    'feedback.completion.body':
      'Wir haben Ihre Antwort erhalten. Vielen Dank für Ihr Feedback!',
    'feedback.completion.title': 'Feedback übermittelt',
    'feedback.form.submitWord': 'Absenden',
    'feedback.form.textAreaPlaceholder':
      'Geben Sie optional zusätzliches Feedback an.',
    'feedback.form.title': 'Warum haben Sie diese Bewertung gewählt?',
    'feedback.quickResponses.negative.didntAnswer':
      'Meine Frage wurde nicht beantwortet',
    'feedback.quickResponses.negative.hardToUnderstand': 'Schwer zu verstehen',
    'feedback.quickResponses.negative.notHelpful': 'Nicht hilfreich',
    'feedback.quickResponses.positive.easyToUnderstand': 'Leicht verständlich',
    'feedback.quickResponses.positive.helpful': 'Hilfreiche Informationen',
    'feedback.quickResponses.positive.resolvedIssue':
      'Mein Problem wurde gelöst',
    'feedback.tooltips.badResponse': 'Schlechte Antwort',
    'feedback.tooltips.copied': 'Kopiert',
    'feedback.tooltips.copy': 'Kopieren',
    'feedback.tooltips.goodResponse': 'Gute Antwort',
    'feedback.tooltips.listen': 'Abhören',
    'feedback.tooltips.listening': 'Wird abgehört',
    'file.upload.error.alreadyExists': 'Datei ist bereits vorhanden.',
    'file.upload.error.fileTooLarge':
      'Ihre Datei ist zu groß. Stellen Sie sicher, dass Ihre Datei kleiner als 25 MB ist.',
    'file.upload.error.multipleFiles': 'Es wurden mehrere Dateien hochgeladen.',
    'file.upload.error.readFailed':
      'Datei konnte nicht gelesen werden: {{errorMessage}}',
    'file.upload.error.unsupportedType':
      'Nicht unterstützter Dateityp. Unterstützte Dateitypen: .txt, .yaml und .json.',
    'footer.accuracy.label':
      'Red Hat Developer Hub Intelligent Assistant verwendet KI. Bitte auf Fehler prüfen.',
    'footer.accuracy.notebook.label':
      'KI-Inhalte können ungenau sein. Vor der Verwendung prüfen.',
    'icon.lightspeed.alt': 'Symbol „Intelligenter Assistent“',
    'lcore.loadError.description':
      'Das Backend des intelligenten Assistenten hat keine Modellliste zurückgegeben. Überprüfen Sie, ob der Dienst aktiv und erreichbar ist, und versuchen Sie es dann erneut.',
    'lcore.loadError.title': 'Modelle konnten nicht geladen werden',
    'lcore.notConfigured.backendDocs':
      'Einrichtung des Backends des intelligente Assistenten',
    'lcore.notConfigured.description':
      'Für den intelligenten Assistenten muss ein LLM registriert sein. Wenden Sie sich an den Plattformadministrator Ihrer Organisation, um die Einrichtung abzuschließen.',
    'lcore.notConfigured.developerLightspeedDocs':
      'Konfiguration des intelligenten Assistenten im Developer Hub',
    'lcore.notConfigured.title':
      'Stellen Sie eine Verbindung mit einem LLM her, um loszulegen',
    'mcp.settings.closeAriaLabel': 'MCP-Einstellungen schließen',
    'mcp.settings.closeConfigureModalAriaLabel':
      'Konfigurationsdialog schließen',
    'mcp.settings.configureServerTitle':
      'Einstellungen für {{serverName}}-MCP-Server',
    'mcp.settings.edit': 'Bearbeiten',
    'mcp.settings.editServerAriaLabel': '{{serverName}} bearbeiten',
    'mcp.settings.enabled': 'Aktiviert',
    'mcp.settings.enterToken': 'Geben Sie Ihr Token ein',
    'mcp.settings.loading': 'MCP-Server werden geladen...',
    'mcp.settings.modalDescription':
      'Anmeldedaten werden verschlüsselt; bei Vorgängen werden exakt Ihre Berechtigungen verwendet.',
    'mcp.settings.modalDescriptionDcr':
      'Dieser Server verwendet Dynamic Client Registration (DCR). Token werden automatisch unter Verwendung Ihrer Backstage-Identität erstellt – es ist kein manueller Token erforderlich.',
    'mcp.settings.authenticationToken': 'Authentifizierungstoken',
    'mcp.settings.modal.authenticationHeading': 'Authentifizierung',
    'mcp.settings.modal.credentialMode.organization':
      'Standardtoken der Organisation verwenden',
    'mcp.settings.modal.credentialMode.organizationDescription':
      'Verwendet das von Ihrem Administrator konfigurierte Token.',
    'mcp.settings.modal.credentialMode.personal':
      'Persönliches Token verwenden',
    'mcp.settings.modal.toolsHeading': 'Tools ({{count}})',
    'mcp.settings.modal.loadingTools': 'Tools werden geladen...',
    'mcp.settings.modal.fetchingStatus': 'Status wird abgerufen...',
    'mcp.settings.modal.loadingStatus': 'Verbindung wird getrennt...',
    'mcp.settings.modal.tokenRemovedWarning':
      'Das Token wurde entfernt. Um diesen MCP-Server erneut zu verwenden, stellen Sie ein neues Token bereit.',
    'mcp.settings.modal.noToolsAvailable': 'Es sind keine Tools verfügbar.',
    'mcp.settings.modal.toolsLoadFailed':
      'Die Tools konnten nicht geladen werden.',
    'mcp.settings.modal.enabledDescription':
      'Dieser Server ist aktiv und im Chat verfügbar.',
    'mcp.settings.modal.enabledDescriptionOff':
      'Dieser Server ist deaktiviert und im Chat nicht verfügbar.',
    'mcp.settings.modal.enabledDescriptionTokenRequired':
      'Dieser Server ist derzeit deaktiviert. Geben Sie ein Token zur Aktivierung an.',
    'mcp.settings.name': 'Name',
    'mcp.settings.noneAvailable': 'Es sind keine MCP-Server verfügbar.',
    'mcp.settings.personalAccessToken': 'Persönliches Zugriffstoken',
    'mcp.settings.removePersonalToken': 'Persönliches Token entfernen',
    'mcp.settings.savedToken': 'Gespeichertes Token',
    'mcp.settings.selectedCount':
      '{{selectedCount}} von {{totalCount}} ausgewählt',
    'mcp.settings.status': 'Status',
    'mcp.settings.status.disabled': 'Deaktiviert',
    'mcp.settings.status.failed': 'Fehlgeschlagen',
    'mcp.settings.status.manyTools': '{{count}} Tools',
    'mcp.settings.status.oneTool': '{{count}} Tool',
    'mcp.settings.status.tokenRequired': 'Token erforderlich',
    'mcp.settings.status.unknown': 'Unbekannt',
    'mcp.settings.tableAriaLabel': 'MCP-Servertabelle',
    'mcp.settings.title': 'MCP-Server',
    'mcp.settings.toggleServerAriaLabel': '{{serverName}} umschalten',
    'mcp.settings.token.clearAriaLabel': 'Token-Eingabe löschen',
    'mcp.settings.token.connectionSuccessful': 'Verbindung erfolgreich',
    'mcp.settings.token.invalidCredentials':
      'Ungültige Anmeldedaten. Überprüfen Sie Server-URL und Token.',
    'mcp.settings.token.savingAndValidating':
      'Token wird gespeichert und validiert...',
    'mcp.settings.token.urlUnavailableForValidation':
      'Das Token konnte nicht validiert werden, da die Server-URL nicht verfügbar ist.',
    'mcp.settings.token.validating': 'Token wird validiert...',
    'mcp.settings.token.validationFailed':
      'Validierung fehlgeschlagen. Überprüfen Sie Server-URL und Token.',
    'menu.newConversation': 'Neuer Chat',
    'message.options.label': 'Optionen',
    'modal.cancel': 'Abbrechen',
    'modal.close': 'Schließen',
    'modal.edit': 'Bearbeiten',
    'modal.save': 'Speichern',
    'modal.title.edit': 'Anhang bearbeiten',
    'modal.title.preview': 'Vorschau des Anhangs anzeigen',
    'notebook.document.rename': 'Umbenennen',
    'notebook.document.rename.tooltip': 'Zum Umbenennen klicken',
    'notebook.document.rename.error':
      'Das Umbenennen von „{{documentName}}“ ist fehlgeschlagen.',
    'notebook.document.rename.conflict': 'Name ist bereits vorhanden.',
    'notebook.document.rename.tooLong': 'Name zu lang (max. 255 Zeichen).',
    'notebook.document.delete': 'Löschen',
    'notebook.document.delete.action': 'Entfernen',
    'notebook.document.delete.description':
      'Möchten Sie <documentName/> wirklich aus diesem Notizbuch entfernen? Diese Aktion kann nicht rückgängig gemacht werden.',
    'notebook.document.delete.success':
      '„{{documentName}}“ erfolgreich entfernt.',
    'notebook.document.delete.title': 'Ressource entfernen?',
    'notebook.overwrite.modal.action': 'Hochladen ({{count}})',
    'notebook.overwrite.modal.back': 'Zurück',
    'notebook.overwrite.modal.description':
      '{{duplicateCount}} Dateien sind bereits in diesem Notizbuch vorhanden. {{newCount}} neue Ressourcen werden trotzdem hinzugefügt.',
    'notebook.overwrite.modal.ignore': 'Doppelte Dateien ignorieren',
    'notebook.overwrite.modal.replace': 'Vorhandene Dateien ersetzen',
    'notebook.overwrite.modal.title': 'Datei ist bereits vorhanden',
    'notebook.overwrite.modal.title.one': 'Datei ist bereits vorhanden',
    'notebook.overwrite.modal.title.other': 'Dateien sind bereits vorhanden',
    'notebook.overwrite.modal.description.one':
      '{{duplicateCount}} Datei ist bereits in diesem Notizbuch vorhanden. {{newCount}} neue Ressourcen werden trotzdem hinzugefügt.',
    'notebook.overwrite.modal.description.other':
      '{{duplicateCount}} Dateien sind bereits in diesem Notizbuch vorhanden. {{newCount}} neue Ressourcen werden trotzdem hinzugefügt.',
    'notebook.upload.error.fileTooLarge':
      'Upload-Fehler: Die Dateigröße überschreitet das Limit von 25 MB.',
    'notebook.upload.error.tooManyFiles':
      'Upload-Fehler: Max. {{max}} Dateien zulässig.',
    'notebook.upload.error.unsupportedType':
      'Upload-Fehler: Nicht unterstützte Dateitypen gefunden. Laden Sie nur unterstützte Dateitypen hoch.',
    'notebook.upload.failed': 'Upload von „{{fileName}}“ fehlgeschlagen.',
    'notebook.upload.modal.addButton': 'Hinzufügen ({{count}})',
    'notebook.upload.modal.addButtonEmpty': 'Hinzufügen',
    'notebook.upload.modal.browseButton': 'Hochladen',
    'notebook.upload.modal.dragDropTitle':
      'Dateien per Drag &amp; Drop hierher ziehen oder zum Durchsuchen klicken',
    'notebook.upload.modal.infoText':
      'Akzeptierte Dateitypen: .md, .txt, .pdf, .json, .yaml, .log',
    'notebook.upload.modal.maxFileSize': 'Die max. Dateigröße beträgt 25 MB.',
    'notebook.upload.modal.supportedFormats': 'Unterstützte Formate:',
    'notebook.upload.modal.removeFile': '{{fileName}} entfernen',
    'notebook.upload.modal.selectedFiles':
      '{{count}} von {{max}} Dateien ausgewählt',
    'notebook.upload.modal.separator': 'oder',
    'notebook.create.modal.title': 'Neues Notizbuch erstellen',
    'notebook.create.modal.nameLabel': 'Notizbuchname',
    'notebook.create.modal.createButton': 'Erstellen',
    'notebook.create.modal.createButtonWithCount': 'Erstellen ({{count}})',
    'notebook.create.modal.clearName': 'Notizbuchname löschen',
    'notebook.create.error.generic':
      'Notizbuch konnte nicht erstellt werden. Bitte versuchen Sie es erneut.',
    'notebook.upload.modal.title': 'Ressourcen hinzufügen',
    'notebook.view.close': 'Notizbuch schließen',
    'notebook.view.documents.add': 'Hinzufügen',
    'notebook.view.documents.count_zero': 'Keine Ressourcen',
    'notebook.view.documents.count_one': '{{count}} Ressource',
    'notebook.view.documents.count_other': '{{count}} Ressourcen',
    'notebook.view.documents.maxReached':
      'Es sind max. 10 Ressourcen zulässig. Um eine neue Ressource hochzuladen, muss eine Ressource gelöscht werden.',
    'notebook.view.documents.uploading': 'Ressource wird hochgeladen',
    'notebook.view.documents.uploadsInProgress':
      'Warten Sie, bis die aktuellen Uploads abgeschlossen sind, bevor Sie weitere Ressourcen hinzufügen.',
    'notebook.view.input.disabledTooltip':
      'Wählen Sie mindestens eine geladene Ressource aus, um den Chat zu starten',
    'notebook.view.input.placeholder':
      'Stellen Sie Fragen zu Ihren Ressourcen...',
    'notebook.view.sidebar.collapse': 'Sidebar ausblenden',
    'notebook.view.sidebar.expand': 'Sidebar einblenden',
    'notebook.view.sidebar.resize': 'Sidebar vergrößern/verkleinern',
    'notebook.view.title': 'Unbenanntes Notizbuch',
    'notebook.view.upload.action': 'Ressource hinzufügen',
    'notebook.view.processing.description':
      'Ihre Dateien werden indiziert. Sie können Fragen stellen, sobald die Verarbeitung abgeschlossen ist.',
    'notebook.view.processing.heading': 'Ressourcen werden verarbeitet...',
    'notebook.view.upload.heading':
      'Fügen Sie eine Ressource hinzu, um loszulegen',
    'notebooks.actions.delete': 'Löschen',
    'notebooks.actions.rename': 'Umbenennen',
    'notebooks.card.openAria': 'Notizbuch {{name}} öffnen',
    'notebooks.delete.action': 'Löschen',
    'notebooks.delete.message':
      'Dieses Notizbuch wird hier nicht mehr angezeigt. Dadurch werden auch zugehörige Aktivitäten wie Prompts, Antworten und Feedback aus Ihren Aktivitäten gelöscht.',
    'notebooks.delete.title': '{{name}} löschen?',
    'notebooks.delete.toast': 'Notizbuch gelöscht!',
    'notebooks.documents_zero': 'Keine Ressourcen',
    'notebooks.documents_one': '{{count}} Ressource',
    'notebooks.documents_other': '{{count}} Ressourcen',
    'notebooks.empty.action': 'Neues Notizbuch erstellen',
    'notebooks.empty.description':
      'Erstellen Sie ein neues Notizbuch, um Ihre Quellen zu organisieren und KI-gestützte Erkenntnisse zu generieren.',
    'notebooks.empty.title': 'Keine Notizbücher erstellt',
    'notebooks.prompts.accessIssue.title':
      'Ich benötige Hilfe bei einem Zugriffsproblem',
    'notebooks.prompts.coreConcepts.title': 'Was sind die Kernkonzepte?',
    'notebooks.prompts.vulnerabilities.title':
      'Meine kritischen Schwachstellen anzeigen',
    'notebooks.rename.inline.tooltip': 'Zum Umbenennen klicken',
    'notebooks.rename.inline.error':
      'Das Umbenennen von „{{notebookName}}“ ist fehlgeschlagen.',
    'notebooks.title': 'Meine Notizbücher',
    'notebooks.updated.days': 'Aktualisiert vor {{days}} Tagen',
    'notebooks.updated.on': 'Aktualisiert am',
    'notebooks.updated.today': 'Heute aktualisiert',
    'notebooks.updated.yesterday': 'Aktualisiert vor 1 Tag',
    'page.subtitle': 'KI-gestützter Entwicklungsassistent',
    'page.title': 'Intelligenter Assistent',
    'prompts.codeOptimization.message':
      'Können Sie gängige Methoden zur Codeoptimierung vorschlagen, um eine bessere Performance zu erzielen?',
    'prompts.codeOptimization.title': 'Vorschläge zur Codeoptimierung',
    'prompts.codeReadability.message':
      'Können Sie mir Techniken vorschlagen, mit denen ich meinen Code lesbarer und wartungsfreundlicher gestalten kann?',
    'prompts.codeReadability.title': 'Hilfe zur Lesbarkeit des Codes erhalten',
    'prompts.debugging.message':
      'Meine Anwendung gibt einen Fehler bei der Verbindung mit der Datenbank aus. Können Sie mir helfen, das Problem zu ermitteln?',
    'prompts.debugging.title': 'Hilfe beim Debuggen erhalten',
    'prompts.developmentConcept.message':
      'Können Sie erklären, wie eine Microservices-Architektur funktioniert und welche Vorteile sie gegenüber einem monolithischen Design bietet?',
    'prompts.developmentConcept.title': 'Entwicklungskonzept erläutern',
    'prompts.documentation.message':
      'Können Sie die Dokumentation zur Implementierung der OAuth 2.0-Authentifizierung in einer Webanwendung zusammenfassen?',
    'prompts.documentation.title': 'Dokumentationszusammenfassung',
    'prompts.eventDriven.message':
      'Können Sie erklären, was ereignisgesteuerte Architektur ist und wann ihre Verwendung in der Softwareentwicklung von Vorteil ist?',
    'prompts.eventDriven.title': 'Ereignisgesteuerte Architektur erläutern',
    'prompts.gitWorkflows.message':
      'Ich möchte Änderungen am Code in einem anderen Branch vornehmen, ohne meine bestehende Arbeit zu verlieren. Wie geht man dabei mit Git vor?',
    'prompts.gitWorkflows.title': 'Workflows mit Git',
    'prompts.openshift.message':
      'Können Sie mich bei der Erstellung eines neuen Deployments in OpenShift für eine containerisierte Anwendung unterstützen?',
    'prompts.openshift.title': 'OpenShift-Deployment erstellen',
    'prompts.rhdh.message':
      'Können Sie mich bei den ersten Schritten zur Nutzung des Developer Hub als Entwickler unterstützen, z. B. beim Erkunden des Softwarekatalogs und beim Hinzufügen meines Dienstes?',
    'prompts.rhdh.title': 'Erste Schritte mit Red Hat Developer Hub',
    'prompts.sortingAlgorithms.message':
      'Können Sie den Unterschied zwischen Quicksort und Mergesort erklären und wann man welchen Algorithmus verwendet?',
    'prompts.sortingAlgorithms.title':
      'Sortieralgorithmen verständlich erklären',
    'prompts.tekton.message':
      'Können Sie mir helfen, das Deployment meiner Anwendung mithilfe von Tekton-Pipelines zu automatisieren?',
    'prompts.tekton.title': 'Mit Tekton deployen',
    'prompts.testingStrategies.message':
      'Können Sie mir einige gängige Teststrategien empfehlen, die meine Anwendung robust und fehlerfrei machen?',
    'prompts.testingStrategies.title': 'Teststrategien vorschlagen',
    'reasoning.thinking': 'Denkvorgang anzeigen',
    'settings.displayMode.docked': 'An Fenster andocken',
    'settings.displayMode.fullscreen': 'Vollbild',
    'settings.displayMode.label': 'Anzeigemodus',
    'settings.displayMode.overlay': 'Overlay',
    'settings.panel.title': 'Einstellungen',
    'settings.menu.label': 'Einstellungen',
    'settings.menu.badge': 'Neu',
    'settings.preferences.tab.title': 'Präferenzen',
    'settings.preferences.pinnedChats.label': 'Angeheftete Chats',
    'settings.preferences.pinnedChats.description':
      'Angeheftete Chats im Chatverlauf anzeigen.',
    'settings.preferences.savedPrompts.label': 'Gespeicherte Prompts',
    'settings.preferences.savedPrompts.description':
      'Gespeicherte Prompts im Chatverlauf anzeigen.',
    'settings.preferences.screenContext.label': 'Bildschirmkontext',
    'settings.preferences.screenContext.description':
      'Aktuellen Bildschirm beim Senden von Nachrichten mit dem Assistenten teilen. Standardmäßig deaktiviert.',
    'settings.pinned.disable': 'Angeheftete Chats deaktivieren',
    'settings.pinned.disabled.description':
      'Angeheftete Chats sind derzeit deaktiviert',
    'settings.pinned.enable': 'Angeheftete Chats aktivieren',
    'settings.pinned.enabled.description':
      'Angeheftete Chats sind derzeit aktiviert',
    'settings.savedPrompts.disable': 'Gespeicherte Prompts deaktivieren',
    'settings.savedPrompts.disabled.description':
      'Gespeicherte Prompts sind derzeit deaktiviert',
    'settings.savedPrompts.enable': 'Gespeicherte Prompts aktivieren',
    'settings.savedPrompts.enabled.description':
      'Gespeicherte Prompts sind derzeit aktiviert',
    'settings.screenContext.enable': 'Bildschirmkontext aktivieren',
    'settings.screenContext.disable': 'Bildschirmkontext deaktivieren',
    'settings.screenContext.enabled.description':
      'Die Freigabe des Bildschirmkontexts ist derzeit aktiviert',
    'settings.screenContext.disabled.description':
      'Die Freigabe des Bildschirmkontexts ist derzeit deaktiviert',
    'contextChip.label.paused': 'Kontext: pausiert',
    'contextChip.label.unavailable': 'Kontext: nicht verfügbar',
    'contextChip.label.softwareTemplates': 'Software-Templates',
    'contextChip.tooltip.askAbout': 'Fragen Sie zu {{label}}.',
    'contextChip.tooltip.template':
      'Fragen Sie, wie Sie das Template {{label}} ausfüllen.',
    'contextChip.tooltip.search': 'Fragen Sie zu Ihrer Suche: {{label}}.',
    'contextChip.tooltip.paused':
      'Der Bildschirmkontext ist pausiert. Klicken Sie, um die Freigabe Ihres aktuellen Bildschirms an den intelligenten Assistenten fortzusetzen.',
    'contextChip.tooltip.unavailable':
      'Der Bildschirmkontext ist im Vollbildmodus nicht verfügbar. Wechseln Sie zum Overlay- oder Andockmodus, um ihn zu aktivieren.',
    'contextChip.tooltip.line2.fullContext':
      'Seitentext und ein Screenshot werden mit Ihrer Nachricht gesendet.',
    'contextChip.tooltip.line2.adminLimited':
      'Die Freigabe des Bildschirmkontexts ist durch Administratoreinstellungen eingeschränkt.',
    'contextChip.tooltip.line2.screenshotOnly':
      'Die Textextraktion ist von Ihrem Administrator deaktiviert. Nur Screenshot.',
    'contextChip.tooltip.line2.domOffNoVision':
      'Die Textextraktion ist von Ihrem Administrator deaktiviert. Ihr Modell unterstützt keine Bildanalyse.',
    'contextChip.tooltip.line2.textOnlyNoVision':
      'Nur Textkontext – Ihr Modell unterstützt keine Bildanalyse.',
    'contextChip.tooltip.line2.textOnlyAdminScreenshotsOff':
      'Nur Textkontext – die Screenshot-Erfassung ist von Ihrem Administrator deaktiviert.',
    'contextChip.tooltip.line2.textOnlyCombined':
      'Nur Textkontext – Ihr Modell unterstützt keine Bildanalyse und die Screenshot-Erfassung ist von Ihrem Administrator deaktiviert.',
    'contextChip.aria.pause': 'Bildschirmkontext pausieren: {{label}}',
    'contextChip.aria.resume': 'Bildschirmkontext fortsetzen',
    'savedPrompts.tab.title': 'Gespeicherte Prompts',
    'savedPrompts.disabled.title': 'Gespeicherte Prompts sind deaktiviert',
    'savedPrompts.disabled.body':
      'Gespeicherte Prompts sind im Chat-Verlaufsbereich ausgeblendet. Aktivieren Sie sie, um Ihre Prompts in der Seitenleiste anzuzeigen.',
    'savedPrompts.disabled.enableLink': 'Gespeicherte Prompts aktivieren',
    'savedPrompts.count.zero': 'Keine Prompts',
    'savedPrompts.count_one': '1 Prompt',
    'savedPrompts.count_other': '{{count}} Prompts',
    'savedPrompts.newPrompt': '+ Neuer Prompt',
    'savedPrompts.form.titleLabel': 'Titel',
    'savedPrompts.form.titlePlaceholder': 'Prompt-Titel',
    'savedPrompts.form.contentLabel': 'Prompt',
    'savedPrompts.form.contentPlaceholder': 'Prompt-Inhalt',
    'savedPrompts.form.save': 'Speichern',
    'savedPrompts.form.cancel': 'Abbrechen',
    'savedPrompts.validation.titleMaxLength':
      'Der Titel darf höchstens {{max}} Zeichen lang sein.',
    'savedPrompts.validation.contentMaxLength':
      'Der Prompt darf höchstens {{max}} Zeichen lang sein.',
    'savedPrompts.limitReached':
      'Prompt-Limit erreicht. Löschen Sie einen vorhandenen Prompt, um einen neuen zu erstellen.',
    'savedPrompts.actions.apply': 'In Eingabefeld einfügen',
    'savedPrompts.actions.send': 'Direkt senden',
    'savedPrompts.actions.sendDisabledStreaming':
      'Warten Sie, bis die Antwort abgeschlossen ist',
    'savedPrompts.actions.delete': 'Löschen',
    'savedPrompts.actions.menuAriaLabel': 'Aktionen für {{name}}',
    'savedPrompts.delete.confirm.title': '„{{name}}“ löschen?',
    'savedPrompts.delete.confirm.message':
      'Dieser gespeicherte Prompt wird dauerhaft entfernt.',
    'savedPrompts.delete.confirm.action': 'Löschen',
    'savedPrompts.empty.description':
      'Speichern Sie häufig verwendete Prompts, um sie in Ihren Unterhaltungen schnell wiederzuverwenden, ohne sie erneut einzugeben. Gespeicherte Prompts erscheinen auch im Chat-Verlaufsbereich für den schnellen Zugriff.',
    'savedPrompts.sidebar.showAll': 'Alle anzeigen',
    'savedPrompts.sidebar.showLess': 'Weniger anzeigen',
    'savedPrompts.sidebar.openSettings':
      'Einstellungen für gespeicherte Prompts öffnen',
    'savedPrompts.sidebar.empty': 'Noch keine gespeicherten Prompts',
    'sort.alphabeticalAsc': 'Name (A–Z)',
    'sort.alphabeticalDesc': 'Name (Z–A)',
    'sort.label': 'Unterhaltungen sortieren',
    'sort.newest': 'Datum (neuestes zuerst)',
    'sort.oldest': 'Datum (ältestes zuerst)',
    'sources.chip.label_one': '{{count}} Quelle',
    'sources.chip.label_other': '{{count}} Quellen',
    'sources.modal.description':
      'Zur Generierung dieser KI-Antwort und zur Bereitstellung unterstützender Informationen wurden die folgenden Quellen verwendet:',
    'sources.modal.title': 'Quellen',
    'sources.popover.closeAriaLabel': 'Quellen schließen',
    'tabs.ariaLabel': 'Ansichten des intelligenten Assistenten',
    'tabs.chat': 'Chat',
    'tabs.notebooks': 'Notizbücher',
    'tabs.notebooks.devPreview': 'Entwicklervorschau',
    'tabs.notebooks.empty': 'Hier werden Notizbuchinhalte angezeigt.',
    'toolCall.copyResponse': 'Antwort kopieren',
    'toolCall.executing': 'Werkzeug wird ausgeführt...',
    'toolCall.executionTime': 'Ausführungszeit: ',
    'toolCall.header': 'Antwort des Tools: {{toolName}}',
    'toolCall.loading': 'Werkzeug wird ausgeführt...',
    'toolCall.mcpServer': 'MCP-Server',
    'toolCall.parameters': 'Parameter',
    'toolCall.response': 'Antwort',
    'toolCall.showLess': 'weniger anzeigen',
    'toolCall.showMore': 'mehr anzeigen',
    'toolCall.summary': 'Hier ist eine Zusammenfassung Ihrer Antwort',
    'toolCall.thinking': 'Überlegt für {{seconds}} Sekunden',
    'tooltip.attach': 'Anhängen',
    'tooltip.backToBottom': 'Zurück nach unten',
    'tooltip.backToTop': 'Zurück nach oben',
    'tooltip.chatHistoryMenu': 'Chatverlauf-Menü',
    'tooltip.close': 'Schließen',
    'tooltip.collapseHistoryPanel': 'Chatverlauf ausblenden',
    'tooltip.expandHistoryPanel': 'Chatverlauf einblenden',
    'tooltip.fab.close': 'Intelligenten Assistenten schließen',
    'tooltip.fab.open': 'Intelligenten Assistenten öffnen',
    'tooltip.microphone.active': 'Abhören beenden',
    'tooltip.microphone.inactive': 'Mikrofon verwenden',
    'tooltip.quickNewChat': 'Neuer Chat',
    'tooltip.responseRecorded': 'Antwort aufgezeichnet',
    'tooltip.send': 'Senden',
    'tooltip.settings': 'Chatbot-Optionen',
    'user.guest': 'Gast',
    'user.loading': '...',
  },
});

export default intelligentAssistantTranslationDe;
