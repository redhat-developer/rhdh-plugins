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
 * Italian translation for plugin.intelligent-assistant.
 * @public
 */
const intelligentAssistantTranslationIt = createTranslationMessages({
  ref: intelligentAssistantTranslationRef,
  full: true,
  messages: {
    'aria.chatHistoryMenu': 'Menu cronologia chat',
    'modelSelector.visionScreenshot.line1':
      'Analisi delle immagini supportata.',
    'modelSelector.visionScreenshot.line2':
      'Uno screenshot verrà incluso nel messaggio.',
    'modelSelector.visionScreenshot.ariaLabel':
      'Contesto screenshot del modello vision',
    'modelSelector.disabledTooltip':
      'Ogni sessione di chat supporta un solo modello. Per cambiare modello, apri una nuova chat.',
    'aria.chatbotSelector': 'Selettore di chatbot',
    'aria.close': 'Chiudi chatbot',
    'aria.closeDrawerPanel': 'Chiudere il pannello del cassetto',
    'aria.important': 'Importante',
    'aria.options.label': 'Opzioni',
    'aria.resize': 'Ridimensiona',
    'aria.scroll.down': 'Torna alla fine',
    'aria.scroll.up': "Torna all'inizio",
    'aria.search.placeholder': 'Cerca',
    'aria.searchPreviousConversations': 'Cerca conversazioni precedenti',
    'attach.menu.description': 'Allega un file JSON, YAML o TXT',
    'attach.menu.title': 'Allega',
    'button.newChat': 'Nuova chat',
    'chatbox.emptyState.noPinnedChats':
      'Fissa le chat in alto per mantenerle in primo piano',
    'chatbox.emptyState.noRecentChats': 'Nessuna chat recente',
    'chatbox.emptyState.noResults.body':
      "Modifica la query di ricerca e riprova. Controlla l'ortografia o prova con un termine più generico.",
    'chatbox.emptyState.noResults.title': 'Nessun risultato trovato',
    'chatbox.fileUpload.failed': 'Caricamento del file non riuscito',
    'chatbox.fileUpload.infoText':
      'I tipi di file supportati sono: .txt, .yaml e .json. La dimensione massima del file è di 25 MB.',
    'chatbox.header.title': 'Assistente intelligente del Developer Hub',
    'chatbox.message.placeholder': 'Inserisci un prompt.',
    'skills.title': 'Competenze',
    'skills.loading': 'Caricamento delle competenze...',
    'skills.noMatch': 'Nessuna competenza corrispondente trovata.',
    'skills.empty': 'Nessuna competenza disponibile.',
    'skills.error':
      'Impossibile caricare le competenze. Puoi continuare a chattare.',
    'skills.permissionDenied':
      'Non hai i permessi per accedere alle competenze. Puoi continuare a chattare.',
    'chatbox.provider.other': 'Altro',
    'chatbox.search.placeholder': 'Cerca',
    'chatbox.welcome.description': 'Come posso aiutarti oggi?',
    'chatbox.welcome.greeting': 'Ciao, {{userName}}',
    'common.cancel': 'Annulla',
    'common.close': 'Chiudi',
    'common.loading': 'Caricamento',
    'common.noSearchResults': 'Nessun risultato corrispondente alla ricerca',
    'common.readMore': 'Leggi altri contenuti',
    'common.retry': 'Riprova',
    'conversation.addToPinnedChats': 'Fissa',
    'conversation.announcement.responseStopped': 'Risposta interrotta.',
    'conversation.stream.error':
      'Si è verificato un errore durante la generazione della risposta. Riprova.',
    'conversation.announcement.userMessage':
      "Messaggio dall'Utente: {{prompt}}. Messaggio dal bot in caricamento.",
    'conversation.category.pinnedChats': 'Chat fissate',
    'conversation.category.recent': 'Chat',
    'conversation.category.savedPrompts': 'Prompt salvati',
    'conversation.delete': 'Elimina',
    'conversation.delete.confirm.action': 'Elimina',
    'conversation.delete.confirm.message':
      'Non vedrai più questa chat qui. In questo modo verranno eliminate anche le attività correlate, come prompt, risposte e feedback, dalla tua attività.',
    'conversation.delete.confirm.title': 'Eliminare "{{chatName}}"?',
    'conversation.removeFromPinnedChats': 'Sblocca',
    'conversation.rename': 'Rinomina',
    'conversation.rename.confirm.action': 'Rinomina',
    'conversation.rename.confirm.title': 'Rinominare la chat?',
    'conversation.rename.placeholder': 'Nome della chat',
    disclaimer:
      'Questa funzionalità utilizza la tecnologia IA. Non includere informazioni personali o altre informazioni sensibili nel tuo input. Le interazioni possono essere utilizzate per migliorare i prodotti o i servizi di Red Hat.',
    'error.context.fileAttachment':
      "useFileAttachmentContext deve essere all'interno di un FileAttachmentContextProvider",
    'feedback.completion.body':
      'Abbiamo ricevuto la tua risposta. Grazie per aver condiviso i tuoi commenti!',
    'feedback.completion.title': 'Commenti inviati',
    'feedback.form.submitWord': 'Invia',
    'feedback.form.textAreaPlaceholder':
      'Fornisci commenti aggiuntivi (opzionale)',
    'feedback.form.title': 'Perché hai scelto questa valutazione?',
    'feedback.quickResponses.negative.didntAnswer':
      'Non ha risposto alla mia domanda',
    'feedback.quickResponses.negative.hardToUnderstand': 'Difficile da capire',
    'feedback.quickResponses.negative.notHelpful': 'Non utile',
    'feedback.quickResponses.positive.easyToUnderstand': 'Facile da capire',
    'feedback.quickResponses.positive.helpful': 'Informazioni utili',
    'feedback.quickResponses.positive.resolvedIssue':
      'Ho risolto il mio problema',
    'feedback.tooltips.badResponse': 'Risposta errata',
    'feedback.tooltips.copied': 'Copiato',
    'feedback.tooltips.copy': 'Copia',
    'feedback.tooltips.goodResponse': 'Risposta corretta',
    'feedback.tooltips.listen': 'Ascolta',
    'feedback.tooltips.listening': 'Ascolto',
    'file.upload.error.alreadyExists': 'Il file esiste già.',
    'file.upload.error.fileTooLarge':
      'La dimensione del file è eccessiva. Assicurati che il tuo file sia inferiore a 25 MB.',
    'file.upload.error.multipleFiles': 'Sono stati caricati più di un file.',
    'file.upload.error.readFailed':
      'Impossibile leggere il file: {{errorMessage}}',
    'file.upload.error.unsupportedType':
      'Tipo di file non supportato. I tipi di file supportati sono: .txt, .yaml e .json.',
    'footer.accuracy.label':
      "Red Hat Developer Hub Intelligent Assistant usa l'IA. Controlla eventuali errori.",
    'footer.accuracy.notebook.label':
      "I contenuti generati dall'IA possono essere imprecisi. Verificali prima dell'uso.",
    'icon.lightspeed.alt': "icona dell'assistente intelligente",
    'lcore.loadError.description':
      "Il backend dell'assistente intelligente non ha restituito un elenco di modelli. Verifica che il servizio sia attivo e raggiungibile, quindi riprova.",
    'lcore.loadError.title': 'Impossibile caricare i modelli',
    'lcore.notConfigured.backendDocs':
      "Configurazione del backend dell'assistente intelligente",
    'lcore.notConfigured.description':
      "L'assistente intelligente richiede un LLM registrato. Contatta l'amministratore della piattaforma della tua organizzazione per completare la configurazione.",
    'lcore.notConfigured.developerLightspeedDocs':
      "Configurazione dell'assistente intelligente di Developer Hub",
    'lcore.notConfigured.title': 'Collega un LLM per iniziare',
    'mcp.settings.closeAriaLabel': 'Chiudi le impostazioni MCP',
    'mcp.settings.closeConfigureModalAriaLabel':
      'Chiudi finestra di configurazione',
    'mcp.settings.configureServerTitle':
      'Impostazioni del server MCP {{serverName}}',
    'mcp.settings.edit': 'Modifica',
    'mcp.settings.editServerAriaLabel': 'Modifica {{serverName}}',
    'mcp.settings.enabled': 'Abilitato',
    'mcp.settings.enterToken': 'Inserisci il tuo token',
    'mcp.settings.loading': 'Caricamento dei server MCP...',
    'mcp.settings.modalDescription':
      'Le credenziali sono crittografate e le operazioni utilizzano le tue autorizzazioni esatte.',
    'mcp.settings.modalDescriptionDcr':
      'Questo server utilizza Dynamic Client Registration (DCR). I token vengono generati automaticamente utilizzando la tua identità Backstage: non è necessario alcun token manuale.',
    'mcp.settings.authenticationToken': 'Token di autenticazione',
    'mcp.settings.modal.authenticationHeading': 'Autenticazione',
    'mcp.settings.modal.credentialMode.organization':
      "Utilizza il token predefinito dell'organizzazione",
    'mcp.settings.modal.credentialMode.organizationDescription':
      "Utilizza il token configurato dall'amministratore.",
    'mcp.settings.modal.credentialMode.personal': 'Utilizza un token personale',
    'mcp.settings.modal.toolsHeading': 'Strumenti ({{count}})',
    'mcp.settings.modal.loadingTools':
      'Caricamento degli strumenti in corso...',
    'mcp.settings.modal.fetchingStatus': 'Recupero dello stato in corso...',
    'mcp.settings.modal.loadingStatus': 'Disconnessione in corso...',
    'mcp.settings.modal.tokenRemovedWarning':
      'Il token è stato rimosso. Per utilizzare nuovamente questo server MCP, è necessario fornire un nuovo token.',
    'mcp.settings.modal.noToolsAvailable': 'Nessuno strumento disponibile.',
    'mcp.settings.modal.toolsLoadFailed': 'Impossibile caricare gli strumenti.',
    'mcp.settings.modal.enabledDescription':
      'Questo server è attivo e disponibile in chat.',
    'mcp.settings.modal.enabledDescriptionOff':
      'Questo server è disabilitato e non disponibile in chat.',
    'mcp.settings.modal.enabledDescriptionTokenRequired':
      "Questo server è attualmente disabilitato. Fornisci un token per l'abilitazione.",
    'mcp.settings.name': 'Nome',
    'mcp.settings.noneAvailable': 'Nessun server MCP disponibile.',
    'mcp.settings.personalAccessToken': 'Token di accesso personale',
    'mcp.settings.removePersonalToken': 'Rimuovi il token personale',
    'mcp.settings.savedToken': 'Token salvato',
    'mcp.settings.selectedCount':
      '{{selectedCount}} di {{totalCount}} selezionati',
    'mcp.settings.status': 'Stato',
    'mcp.settings.status.disabled': 'Disabilitato',
    'mcp.settings.status.failed': 'Non riuscito',
    'mcp.settings.status.manyTools': '{{count}} strumenti',
    'mcp.settings.status.oneTool': '{{count}} strumento',
    'mcp.settings.status.tokenRequired': 'Token obbligatorio',
    'mcp.settings.status.unknown': 'Sconosciuto',
    'mcp.settings.tableAriaLabel': 'Tabella dei server MCP',
    'mcp.settings.title': 'Server MCP',
    'mcp.settings.toggleServerAriaLabel': 'Attiva/disattiva {{serverName}}',
    'mcp.settings.token.clearAriaLabel': 'Cancella input token',
    'mcp.settings.token.connectionSuccessful': 'Connessione riuscita',
    'mcp.settings.token.invalidCredentials':
      "Credenziali non valide. Verifica l'URL del server e il token.",
    'mcp.settings.token.savingAndValidating':
      'Salvataggio e convalida del token...',
    'mcp.settings.token.urlUnavailableForValidation':
      "Impossibile convalidare il token perché l'URL del server non è disponibile.",
    'mcp.settings.token.validating': 'Convalida del token...',
    'mcp.settings.token.validationFailed':
      "Validazione non riuscita. Verifica l'URL del server e il token.",
    'menu.newConversation': 'Nuova chat',
    'message.options.label': 'Opzioni',
    'modal.cancel': 'Annulla',
    'modal.close': 'Chiudi',
    'modal.edit': 'Modifica',
    'modal.save': 'Salva',
    'modal.title.edit': 'Modifica appendice',
    'modal.title.preview': 'Anteprima appendice',
    'notebook.document.rename': 'Rinomina',
    'notebook.document.rename.tooltip': 'Fai clic per rinominare',
    'notebook.document.rename.error':
      'Impossibile rinominare "{{documentName}}".',
    'notebook.document.rename.conflict': 'Il nome esiste già.',
    'notebook.document.rename.tooLong': 'Nome troppo lungo (max 255).',
    'notebook.document.delete': 'Elimina',
    'notebook.document.delete.action': 'Rimuovi',
    'notebook.document.delete.description':
      "Rimuovere<documentName/> da questo notebook? L'azione non può essere annullata.",
    'notebook.document.delete.success':
      '"{{documentName}}" rimosso correttamente.',
    'notebook.document.delete.title': 'Rimuovere la risorsa?',
    'notebook.overwrite.modal.action': 'Carica ({{count}})',
    'notebook.overwrite.modal.back': 'Indietro',
    'notebook.overwrite.modal.description':
      '{{duplicateCount}} file sono già presenti in questo notebook. {{newCount}} nuove risorse verranno aggiunte comunque.',
    'notebook.overwrite.modal.ignore': 'Ignora i file duplicati',
    'notebook.overwrite.modal.replace': 'Sostituisci i file esistenti',
    'notebook.overwrite.modal.title': 'Il file esiste già',
    'notebook.overwrite.modal.title.one': 'Il file esiste già',
    'notebook.overwrite.modal.title.other': 'I file esistono già',
    'notebook.overwrite.modal.description.one':
      '{{duplicateCount}} file è già presente in questo notebook. {{newCount}} nuove risorse verranno aggiunte comunque.',
    'notebook.overwrite.modal.description.other':
      '{{duplicateCount}} file sono già presenti in questo notebook. {{newCount}} nuove risorse verranno aggiunte comunque.',
    'notebook.upload.error.fileTooLarge':
      'Errore di caricamento: la dimensione del file supera il limite di 25 MB.',
    'notebook.upload.error.tooManyFiles':
      'Errore di caricamento: è consentito un numero massimo di {{max}} file.',
    'notebook.upload.error.unsupportedType':
      'Errore di caricamento: rilevati tipi di file non supportati. Carica solo tipi di file supportati.',
    'notebook.upload.failed': 'Caricamento di "{{fileName}}" non riuscito.',
    'notebook.upload.modal.addButton': 'Aggiungi ({{count}})',
    'notebook.upload.modal.addButtonEmpty': 'Aggiungi',
    'notebook.upload.modal.browseButton': 'Carica',
    'notebook.upload.modal.dragDropTitle':
      'Trascina e rilascia i file qui oppure fai clic per sfogliare',
    'notebook.upload.modal.infoText':
      'Tipi di file accettati: .md, .txt, .pdf, .json, .yaml, .log',
    'notebook.upload.modal.maxFileSize':
      'La dimensione massima del file è di 25 MB.',
    'notebook.upload.modal.supportedFormats': 'Formati supportati:',
    'notebook.upload.modal.removeFile': 'Rimuovi {{fileName}}',
    'notebook.upload.modal.selectedFiles':
      '{{count}} di {{max}} file selezionati',
    'notebook.upload.modal.separator': 'oppure',
    'notebook.create.modal.title': 'Crea un nuovo notebook',
    'notebook.create.modal.nameLabel': 'Nome del notebook',
    'notebook.create.modal.createButton': 'Crea',
    'notebook.create.modal.createButtonWithCount': 'Crea ({{count}})',
    'notebook.create.modal.clearName': 'Cancella nome del notebook',
    'notebook.create.error.generic':
      'Creazione del notebook non riuscita. Riprovare.',
    'notebook.upload.modal.title': 'Aggiungi risorse',
    'notebook.view.close': 'Chiudi notebook',
    'notebook.view.documents.add': 'Aggiungi',
    'notebook.view.documents.count_zero': 'Nessuna risorsa',
    'notebook.view.documents.count_one': '{{count}} risorsa',
    'notebook.view.documents.count_other': '{{count}} risorse',
    'notebook.view.documents.maxReached':
      'È consentito un massimo di 10 risorse. Elimina una risorsa per caricarne una nuova.',
    'notebook.view.documents.uploading': 'Caricamento della risorsa',
    'notebook.view.documents.uploadsInProgress':
      'Attendi il completamento dei caricamenti in corso prima di aggiungere altre risorse.',
    'notebook.view.input.disabledTooltip':
      'Seleziona almeno una risorsa caricata per iniziare a chattare',
    'notebook.view.input.placeholder':
      'Chiedi informazioni sulle tue risorse...',
    'notebook.view.sidebar.collapse': 'Comprimi barra laterale',
    'notebook.view.sidebar.expand': 'Espandi barra laterale',
    'notebook.view.sidebar.resize': 'Ridimensiona la barra laterale',
    'notebook.view.title': 'Notebook senza titolo',
    'notebook.view.upload.action': 'Aggiungi una risorsa',
    'notebook.view.processing.description':
      "I tuoi file sono in fase di indicizzazione. Potrai iniziare a fare domande una volta completata l'elaborazione.",
    'notebook.view.processing.heading':
      'Elaborazione delle risorse in corso...',
    'notebook.view.upload.heading': 'Aggiungi una risorsa per iniziare',
    'notebooks.actions.delete': 'Elimina',
    'notebooks.actions.rename': 'Rinomina',
    'notebooks.card.openAria': 'Apri il notebook {{name}}',
    'notebooks.delete.action': 'Elimina',
    'notebooks.delete.message':
      'Non troverai più questo notebook qui. In questo modo verranno eliminate anche le attività correlate, come prompt, risposte e feedback, dalla tua attività.',
    'notebooks.delete.title': 'Eliminare {{name}}?',
    'notebooks.delete.toast': 'Notebook eliminato!',
    'notebooks.documents_zero': 'Nessuna risorsa',
    'notebooks.documents_one': '{{count}} risorsa',
    'notebooks.documents_other': '{{count}} risorse',
    'notebooks.empty.action': 'Crea un nuovo notebook',
    'notebooks.empty.description':
      "Crea un nuovo notebook per organizzare le tue fonti e generare insights basati sull'IA.",
    'notebooks.empty.title': 'Nessun notebook creato',
    'notebooks.prompts.accessIssue.title':
      'Aiutami a risolvere un problema di accesso',
    'notebooks.prompts.coreConcepts.title':
      'Quali sono i concetti fondamentali?',
    'notebooks.prompts.vulnerabilities.title':
      'Mostra le mie vulnerabilità critiche',
    'notebooks.rename.inline.tooltip': 'Fai clic per rinominare',
    'notebooks.rename.inline.error':
      'Impossibile rinominare "{{notebookName}}".',
    'notebooks.title': 'I miei notebook',
    'notebooks.updated.days': 'Aggiornato {{days}} giorni fa',
    'notebooks.updated.on': 'Aggiornato il giorno',
    'notebooks.updated.today': 'Aggiornato oggi',
    'notebooks.updated.yesterday': 'Aggiornato 1 giorno fa',
    'page.subtitle': 'Assistente allo sviluppo basato su IA',
    'page.title': 'Assistente intelligente',
    'prompts.codeOptimization.message':
      'Puoi suggerire dei metodi comuni per ottimizzare il codice e ottenere prestazioni migliori?',
    'prompts.codeOptimization.title': 'Suggerisci ottimizzazioni al codice',
    'prompts.codeReadability.message':
      'Potresti suggerirmi delle tecniche per rendere il mio codice più leggibile e manutenibile?',
    'prompts.codeReadability.title':
      'Ottieni assistenza sulla leggibilità del codice',
    'prompts.debugging.message':
      'La mia applicazione genera un errore quando tenta di connettersi al database. Puoi aiutarmi a identificare il problema?',
    'prompts.debugging.title': 'Ottieni assistenza per il debug',
    'prompts.developmentConcept.message':
      "Puoi spiegare come funziona un'architettura a microservizi e quali sono i suoi vantaggi rispetto a un'architettura monolitica?",
    'prompts.developmentConcept.title': 'Spiega un concetto di sviluppo',
    'prompts.documentation.message':
      "Puoi riassumere la documentazione per l'implementazione dell'autenticazione OAuth 2.0 in un'applicazione web?",
    'prompts.documentation.title': 'Riepilogo della documentazione',
    'prompts.eventDriven.message':
      "Puoi spiegare cos'è l'architettura basata sugli eventi e quando è vantaggioso utilizzarla nello sviluppo software?",
    'prompts.eventDriven.title':
      "Comprendere l'architettura basata sugli eventi",
    'prompts.gitWorkflows.message':
      'Vorrei apportare modifiche al codice su un altro ramo senza perdere il lavoro già svolto. Qual è la procedura per farlo usando Git?',
    'prompts.gitWorkflows.title': 'Flussi di lavoro con Git',
    'prompts.openshift.message':
      "Puoi guidarmi nella creazione di un nuovo deployment su OpenShift per un'applicazione containerizzata?",
    'prompts.openshift.title': 'Creare un deployment su OpenShift',
    'prompts.rhdh.message':
      'Puoi spiegarmi come iniziare a usare Developer Hub come sviluppatore, ad esempio esplorando il catalogo software e aggiungendo il mio servizio?',
    'prompts.rhdh.title': 'Guida introduttiva a Red Hat Developer Hub',
    'prompts.sortingAlgorithms.message':
      "Puoi spiegare la differenza tra un algoritmo di ordinamento rapido (quicksort) e un algoritmo di ordinamento per fusione (merge sort), e quando utilizzare l'uno o l'altro?",
    'prompts.sortingAlgorithms.title':
      'Sfatare i miti sugli algoritmi di ordinamento',
    'prompts.tekton.message':
      'Puoi aiutarmi ad automatizzare il deployment della mia applicazione utilizzando Tekton Pipelines?',
    'prompts.tekton.title': 'Deployment con Tekton',
    'prompts.testingStrategies.message':
      'Puoi consigliarmi alcune strategie di test comuni che renderanno la mia applicazione robusta e priva di errori?',
    'prompts.testingStrategies.title': 'Suggerimenti per le strategie di test',
    'reasoning.thinking': 'Mostra il pensiero',
    'settings.displayMode.docked': 'Aggancia alla finestra',
    'settings.displayMode.fullscreen': 'Schermo intero',
    'settings.displayMode.label': 'Modalità di visualizzazione',
    'settings.displayMode.overlay': 'Sovrapposizione',
    'settings.panel.title': 'Impostazioni',
    'settings.menu.label': 'Impostazioni',
    'settings.menu.badge': 'Nuovo',
    'settings.preferences.tab.title': 'Preferenze',
    'settings.preferences.pinnedChats.label': 'Chat fissate',
    'settings.preferences.pinnedChats.description':
      'Mostra le chat fissate nel pannello della cronologia delle conversazioni.',
    'settings.preferences.savedPrompts.label': 'Prompt salvati',
    'settings.preferences.savedPrompts.description':
      'Mostra i prompt salvati nel pannello della cronologia delle conversazioni.',
    'settings.preferences.screenContext.label': 'Contesto dello schermo',
    'settings.preferences.screenContext.description':
      "Condividi lo schermo corrente con l'assistente quando invii messaggi. Disattivato per impostazione predefinita.",
    'settings.pinned.disable': 'Disabilita le chat fissate',
    'settings.pinned.disabled.description':
      'Le chat fissate sono attualmente disabilitate',
    'settings.pinned.enable': 'Abilita le chat fissate',
    'settings.pinned.enabled.description':
      'Le chat fissate sono attualmente abilitate',
    'settings.savedPrompts.disable': 'Disattiva prompt salvati',
    'settings.savedPrompts.disabled.description':
      'I prompt salvati sono attualmente disabilitati',
    'settings.savedPrompts.enable': 'Abilita prompt salvati',
    'settings.savedPrompts.enabled.description':
      'I prompt salvati sono attualmente abilitati',
    'settings.screenContext.enable': 'Abilita contesto dello schermo',
    'settings.screenContext.disable': 'Disabilita contesto dello schermo',
    'settings.screenContext.enabled.description':
      'La condivisione del contesto dello schermo è attualmente abilitata',
    'settings.screenContext.disabled.description':
      'La condivisione del contesto dello schermo è attualmente disabilitata',
    'contextChip.label.paused': 'Contesto: in pausa',
    'contextChip.label.unavailable': 'Contesto: non disponibile',
    'contextChip.label.softwareTemplates': 'Template software',
    'contextChip.tooltip.askAbout': 'Chiedi informazioni su {{label}}.',
    'contextChip.tooltip.template':
      'Chiedi come compilare il template {{label}}.',
    'contextChip.tooltip.search':
      'Chiedi informazioni sulla ricerca: {{label}}.',
    'contextChip.tooltip.paused':
      "Il contesto dello schermo è in pausa. Fai clic per riprendere la condivisione dello schermo corrente con l'assistente intelligente.",
    'contextChip.tooltip.unavailable':
      'Il contesto dello schermo non è disponibile in modalità schermo intero. Passa alla modalità Sovrapposizione o Aggancia alla finestra per abilitarlo.',
    'contextChip.tooltip.line2.fullContext':
      'Il testo della pagina e uno screenshot verranno inviati con il messaggio.',
    'contextChip.tooltip.line2.adminLimited':
      "La condivisione del contesto dello schermo è limitata dalle impostazioni dell'amministratore.",
    'contextChip.tooltip.line2.screenshotOnly':
      "L'estrazione del testo è disabilitata dall'amministratore. Solo screenshot.",
    'contextChip.tooltip.line2.domOffNoVision':
      "L'estrazione del testo è disabilitata dall'amministratore. Il modello non supporta l'analisi delle immagini.",
    'contextChip.tooltip.line2.textOnlyNoVision':
      "Solo contesto testuale: il modello non supporta l'analisi delle immagini.",
    'contextChip.tooltip.line2.textOnlyAdminScreenshotsOff':
      "Solo contesto testuale: l'acquisizione di screenshot è disabilitata dall'amministratore.",
    'contextChip.tooltip.line2.textOnlyCombined':
      "Solo contesto testuale: il modello non supporta l'analisi delle immagini e l'acquisizione di screenshot è disabilitata dall'amministratore.",
    'contextChip.aria.pause':
      'Metti in pausa il contesto dello schermo: {{label}}',
    'contextChip.aria.resume': 'Riprendi il contesto dello schermo',
    'savedPrompts.tab.title': 'Prompt salvati',
    'savedPrompts.disabled.title': 'I prompt salvati sono disabilitati',
    'savedPrompts.disabled.body':
      'I prompt salvati sono nascosti nel pannello della cronologia chat. Abilitateli per visualizzare i prompt nella barra laterale.',
    'savedPrompts.disabled.enableLink': 'Abilita prompt salvati',
    'savedPrompts.count.zero': 'Nessun prompt',
    'savedPrompts.count_one': '1 prompt',
    'savedPrompts.count_other': '{{count}} prompt',
    'savedPrompts.newPrompt': '+ Nuovo prompt',
    'savedPrompts.form.titleLabel': 'Titolo',
    'savedPrompts.form.titlePlaceholder': 'Titolo del prompt',
    'savedPrompts.form.contentLabel': 'Prompt',
    'savedPrompts.form.contentPlaceholder': 'Contenuto del prompt',
    'savedPrompts.form.save': 'Salva',
    'savedPrompts.form.cancel': 'Annulla',
    'savedPrompts.validation.titleMaxLength':
      'Il titolo deve contenere al massimo {{max}} caratteri.',
    'savedPrompts.validation.contentMaxLength':
      'Il prompt deve contenere al massimo {{max}} caratteri.',
    'savedPrompts.limitReached':
      'Limite di prompt raggiunto. Elimina un prompt esistente per crearne uno nuovo.',
    'savedPrompts.actions.apply': 'Applica nella casella di input',
    'savedPrompts.actions.send': 'Invia direttamente',
    'savedPrompts.actions.sendDisabledStreaming':
      'Attendere il completamento della risposta',
    'savedPrompts.actions.delete': 'Elimina',
    'savedPrompts.actions.menuAriaLabel': 'Azioni per {{name}}',
    'savedPrompts.delete.confirm.title': 'Eliminare «{{name}}»?',
    'savedPrompts.delete.confirm.message':
      'Questo prompt salvato verrà rimosso in modo permanente.',
    'savedPrompts.delete.confirm.action': 'Elimina',
    'savedPrompts.empty.description':
      'Salva i prompt usati di frequente per riutilizzarli rapidamente nelle conversazioni senza riscriverli. I prompt salvati compaiono anche nel pannello della cronologia chat per un accesso rapido.',
    'savedPrompts.sidebar.showAll': 'Mostra tutto',
    'savedPrompts.sidebar.showLess': 'Mostra meno',
    'savedPrompts.sidebar.openSettings': 'Apri impostazioni prompt salvati',
    'savedPrompts.sidebar.empty': 'Nessun prompt salvato',
    'sort.alphabeticalAsc': 'Nome (A-Z)',
    'sort.alphabeticalDesc': 'Nome (Z-A)',
    'sort.label': 'Ordina le conversazioni',
    'sort.newest': 'Data (dalla più recente alla meno recente)',
    'sort.oldest': 'Data (dalla più vecchia alla meno recente)',
    'sources.chip.label_one': '{{count}} fonte',
    'sources.chip.label_other': '{{count}} fonti',
    'sources.modal.description':
      "Per generare questa risposta dell'IA e fornire le informazioni di supporto, sono state utilizzate le seguenti fonti:",
    'sources.modal.title': 'Fonti',
    'sources.popover.closeAriaLabel': 'Chiudi fonti',
    'tabs.ariaLabel': "Visualizzazioni dell'assistente intelligente",
    'tabs.chat': 'Chat',
    'tabs.notebooks': 'Notebook',
    'tabs.notebooks.devPreview': 'Anteprima sviluppatore',
    'tabs.notebooks.empty': 'Il contenuto dei notebook va inserito qui.',
    'toolCall.copyResponse': 'Copia risposta',
    'toolCall.executing': 'Esecuzione dello strumento...',
    'toolCall.executionTime': 'Tempo di esecuzione: ',
    'toolCall.header': 'Risposta strumento: {{toolName}}',
    'toolCall.loading': 'Esecuzione dello strumento...',
    'toolCall.mcpServer': 'Server MCP',
    'toolCall.parameters': 'Parametri',
    'toolCall.response': 'Risposta',
    'toolCall.showLess': 'mostra meno',
    'toolCall.showMore': 'mostra altro',
    'toolCall.summary': 'Ecco un riepilogo della tua risposta',
    'toolCall.thinking': 'Ho pensato per {{seconds}} secondi',
    'tooltip.attach': 'Allega',
    'tooltip.backToBottom': 'Torna alla fine',
    'tooltip.backToTop': "Torna all'inizio",
    'tooltip.chatHistoryMenu': 'Menu cronologia chat',
    'tooltip.close': 'Chiudi',
    'tooltip.collapseHistoryPanel': 'Nascondi la cronologia della chat',
    'tooltip.expandHistoryPanel': 'Espandi la cronologia della chat',
    'tooltip.fab.close': 'Chiudi assistente intelligente',
    'tooltip.fab.open': 'Apri assistente intelligente',
    'tooltip.microphone.active': 'Interrompi ascolto',
    'tooltip.microphone.inactive': 'Utilizza il microfono',
    'tooltip.quickNewChat': 'Nuova chat',
    'tooltip.responseRecorded': 'Risposta registrata',
    'tooltip.send': 'Invia',
    'tooltip.settings': 'Opzioni chatbot',
    'user.guest': 'Guest',
    'user.loading': '...',
  },
});

export default intelligentAssistantTranslationIt;
