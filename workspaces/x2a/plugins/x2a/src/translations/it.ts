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
import { x2aPluginTranslationRef } from './ref';

/**
 * Italian translation for the x2a plugin.
 * @public
 */
const x2aPluginTranslationIt = createTranslationMessages({
  ref: x2aPluginTranslationRef,
  messages: {
    'sidebar.x2a.title': 'Hub di conversione',
    'page.title': 'Hub di conversione',
    'page.subtitle':
      'Avvia e monitora la conversione asincrona di automazione esistente in playbook Ansible pronti per la produzione.',
    'table.columns.name': 'Nome',
    'table.columns.status': 'Stato',
    'portfolio.noModules': 'Nessun modulo è stato ancora scoperto.',
    'portfolio.published': '{{n}} di {{m}} moduli pubblicati',
    'portfolio.modulesInError': '{{count}} moduli in errore',
    'portfolio.inputTokens': '{{count}} token di input',
    'portfolio.outputTokens': '{{count}} token di output',
    'portfolio.expand': 'Espandi il riepilogo del portafoglio',
    'portfolio.collapse': 'Comprimi il riepilogo del portafoglio',
    'portfolio.modules': 'Moduli',
    'portfolio.projects': 'Progetti',
    'table.columns.statusSortDisabledTooltip':
      "L'ordinamento per stato non è disponibile quando il numero di progetti supera {{threshold}}",
    'table.columns.inError': 'In errore',
    'table.columns.inErrorSortDisabledTooltip':
      "L'ordinamento per errori dei moduli non è disponibile quando il numero di progetti supera {{threshold}}",
    'table.columns.sourceRepo': 'Repository sorgente',
    'table.columns.targetRepo': 'Repository di destinazione',
    'table.columns.createdAt': 'Creato il',
    'table.actions.deleteProject': 'Elimina progetto',
    'table.actions.retriggerInit':
      'Riavvia la fase di inizializzazione del progetto',
    'table.actions.expandAll': 'Espandi tutte le righe',
    'table.actions.collapseAll': 'Comprimi tutte le righe',
    'table.actions.expandRow': 'Espandi riga',
    'table.actions.collapseRow': 'Comprimi riga',
    'table.projectsCount': 'Progetti ({{count}})',
    'table.searchPlaceholder': 'Cerca progetti',
    empty: '-',
    'initPhaseCard.title': 'Fase di scoperta',
    'projectDetailsCard.title': 'Dettagli del progetto',
    'projectDetailsCard.name': 'Nome',
    'projectDetailsCard.status': 'Stato',
    'projectDetailsCard.ownedBy': 'Di proprietà di',
    'projectDetailsCard.dirName': 'Nome della directory',
    'projectDetailsCard.description': 'Descrizione',
    'projectDetailsCard.sourceRepo': 'Repository sorgente',
    'projectDetailsCard.targetRepo': 'Repository di destinazione',
    'projectDetailsCard.edit': 'Modifica',
    'editProjectDialog.title': 'Modifica progetto',
    'editProjectDialog.cancel': 'Annulla',
    'editProjectDialog.update': 'Aggiorna',
    'editProjectDialog.updateError': 'Impossibile aggiornare il progetto',
    'editProjectDialog.ownerChangeWarningTitle':
      'Conferma il trasferimento di proprietà',
    'editProjectDialog.ownerChangeWarning':
      "La modifica del proprietario potrebbe comportare la perdita dell'accesso a questo progetto se le tue autorizzazioni non includono il nuovo proprietario. Un amministratore può ripristinare l'accesso se necessario.",
    'editProjectDialog.ownerChangeConfirm': 'Trasferisci proprietà',
    'editProjectDialog.nameRequired': 'Il nome è obbligatorio',
    'editProjectDialog.ownerFormatHint':
      'Deve essere un riferimento entità di Backstage, ad esempio user:default/name o group:default/team',
    'projectModulesCard.title': 'Moduli ({{count}})',
    'projectModulesCard.noModules': 'Nessun modulo trovato finora...',
    'projectModulesCard.toReview': 'rivedere',
    'projectModulesCard.published': 'pubblicato',
    'projectModulesCard.spinner':
      "Esecuzione della fase di rilevamento e aggiornamento dell'elenco dei moduli dal piano di migrazione…",
    'projectPage.title': 'Progetto',
    'projectPage.actionsTooltip':
      'Clicca per aprire il menu per le azioni del progetto',
    'projectPage.deleteError': "Errore nell'eliminazione del progetto",
    'projectPage.deleteProject': 'Elimina questo progetto',
    'projectPage.deleteConfirm.title': 'Eliminare il progetto "{{name}}"?',
    'projectPage.deleteConfirm.message':
      'Questo progetto, tutti i suoi moduli e job saranno eliminati permanentemente. Questa azione non può essere annullata. Gli artefatti persistiti nel repository di destinazione saranno preservati.',
    'projectPage.deleteConfirm.cancel': 'Annulla',
    'projectPage.deleteConfirm.confirm': 'Elimina',
    'projectTable.deleteError': "Errore nell'eliminazione del progetto",
    'project.description': 'Descrizione',
    'project.id': 'ID',
    'project.ownedBy': 'Di proprietà di',
    'project.dirName': 'Nome della directory',
    'project.statuses.none': '-',
    'project.statuses.created': 'Creato',
    'project.statuses.initializing': 'In inizializzazione',
    'project.statuses.initialized': 'Inizializzato',
    'project.statuses.inProgress': 'In corso',
    'project.statuses.completed': 'Completato',
    'project.statuses.failed': 'Fallito',
    'project.noModules': 'Nessun modulo trovato finora...',
    'common.newProject': 'Nuovo progetto',
    'emptyPage.noConversionInitiatedYet': 'Nessuna conversione avviata ancora',
    'emptyPage.noConversionInitiatedYetDescription':
      'Avvia e monitora la conversione di automazione esistente in Ansible pronto per la produzione',
    'emptyPage.startFirstConversion': 'Avvia prima conversione',
    'emptyPage.notAllowedTitle': 'Accesso negato',
    'emptyPage.notAllowedDescription':
      'Non sei autorizzato ad accedere ai progetti di conversione.',
    'module.phases.init': 'Init',
    'module.phases.none': '-',
    'module.phases.analyze': 'Analizzare',
    'module.phases.migrate': 'Migrare',
    'module.phases.publish': 'Pubblicare',
    'module.phases.adversarial-analyze': 'Analisi Avversariale',
    'module.phases.adversarial-migrate': 'Migrazione Avversariale',
    'module.summary.total': 'Totale',
    'module.summary.finished': 'Completato',
    'module.summary.waiting': 'In attesa',
    'module.summary.pending': 'In attesa',
    'module.summary.running': 'In esecuzione',
    'module.summary.error': 'Errore',
    'module.summary.cancelled': 'Annullato',
    'module.summary.removed': 'Rimosso',
    'module.summary.toReview_one': '{{count}} modulo con artefatti da rivedere',
    'module.summary.toReview_other':
      '{{count}} moduli con artefatti da rivedere',
    'module.actions.runNextPhase': 'Esegui la prossima fase {{phase}}',
    'module.actions.cancelPhase': 'Annulla la fase {{phase}}',
    'module.actions.cancelPhaseError':
      "Errore nell'annullamento della fase per il modulo",
    'module.actions.runNextPhaseError':
      "Errore nell'esecuzione della prossima fase per il modulo",
    'module.currentPhase': 'Fase corrente',
    'module.lastUpdate': 'Ultimo aggiornamento',
    'module.notStarted': 'Non avviato',
    'module.name': 'Nome',
    'module.status': 'Stato',
    'module.sourcePath': 'Percorso sorgente',
    'module.artifacts': 'Artefatti',
    'artifact.types.migration_plan': 'Piano di migrazione',
    'artifact.types.module_migration_plan': 'Piano del modulo',
    'module.statuses.none': '-',
    'module.statuses.pending': 'In attesa',
    'module.statuses.running': 'In esecuzione',
    'module.statuses.success': 'Successo',
    'module.statuses.error': 'Errore',
    'module.statuses.cancelled': 'Annullato',
    'module.statuses.stale': 'Obsoleto',
    'module.statuses.removed': 'Rimosso',
    'artifact.types.migrated_sources': 'Sorgenti migrate',
    'artifact.types.project_metadata': 'Metadati del progetto',
    'artifact.types.ansible_project': 'Progetto AAP',
    'modulePage.title': 'Dettagli del modulo',
    'modulePage.artifacts.title': 'Artefatti da rivedere',
    'modulePage.artifacts.migration_plan':
      'Piano di migrazione complessivo del progetto',
    'modulePage.artifacts.module_migration_plan':
      'Piano del modulo per analisi',
    'modulePage.artifacts.migrated_sources': 'Sorgenti migrate',
    'modulePage.artifacts.editInCodespaces': 'Modifica in Codespaces',
    'modulePage.artifacts.ansible_project': 'Progetto AAP',
    'modulePage.artifacts.description':
      'Questi artefatti sono generati dal processo di conversione e sono disponibili per la revisione.',
    'modulePage.phases.title': 'Fasi di migrazione',
    'modulePage.phases.id': 'ID',
    'modulePage.phases.duration': 'Durata',
    'modulePage.phases.k8sJobName': 'Nome del job Kubernetes',
    'modulePage.phases.startedAt': 'Avviato il',
    'modulePage.phases.status': 'Stato',
    'modulePage.phases.errorDetails': "Dettagli dell'errore",
    'modulePage.phases.copyToClipboard': 'Copia negli appunti',
    'modulePage.phases.copyFailed': 'Copia non riuscita',
    'modulePage.phases.copyUnavailable': 'Copia non disponibile',
    'modulePage.phases.statuses.notStarted': 'Non avviato',
    'modulePage.phases.statuses.pending': 'In attesa',
    'modulePage.phases.statuses.running': 'In esecuzione',
    'modulePage.phases.statuses.success': 'Successo',
    'modulePage.phases.statuses.error': 'Errore',
    'modulePage.phases.statuses.cancelled': 'Annullato',
    'modulePage.phases.statuses.stale': 'Obsoleto',
    'modulePage.phases.reanalyzeInstructions':
      "Il piano di migrazione del modulo è già presente. Se il piano di migrazione complessivo del progetto è stato aggiornato, riavvia l'analisi per riflettere le modifiche.",
    'modulePage.phases.rerunAnalyze': 'Esegui nuovamente l’analisi',
    'modulePage.phases.analyzeInstructions':
      "Prima di eseguire l'analisi, esamina il piano di migrazione complessivo del progetto; il suo contenuto guiderà l'analisi del modulo.",
    'modulePage.phases.runAnalyze': 'Crea il piano di migrazione del modulo',
    'modulePage.phases.migrateInstructions':
      'Prima di eseguire la migrazione, esamina il piano di migrazione del modulo. Il processo di migrazione convertirà il codice sorgente in Ansible in base al piano.',
    'modulePage.phases.runMigrate': 'Migra le sorgenti del modulo',
    'modulePage.phases.remigrateInstructions':
      'Le sorgenti migrate sono già presenti. Riavvia la migrazione per ricreare il codice Ansible convertito.',
    'modulePage.phases.rerunMigrate': 'Ricrea le sorgenti migrate',
    'modulePage.phases.publishInstructions':
      'Prima di pubblicare, esamina le sorgenti migrate. Il processo di pubblicazione committa il codice convertito nel repository di destinazione.',
    'modulePage.phases.runPublish': 'Pubblica nel repository di destinazione',
    'modulePage.phases.republishInstructions':
      'Il modulo è già stato pubblicato. Riavvia la pubblicazione per aggiornare il repository di destinazione.',
    'modulePage.phases.rerunPublish':
      'Ripubblica nel repository di destinazione',
    'modulePage.phases.cancel': 'Annulla',
    'modulePage.phases.runError':
      "Errore nell'esecuzione della fase per il modulo",
    'modulePage.phases.cancelError':
      "Errore nell'annullamento della fase per il modulo",
    'modulePage.phases.attempts': 'Tentativi',
    'modulePage.phases.totalElapsed': 'Tempo totale trascorso',
    'modulePage.phases.commitId': 'Ultimo ID commit',
    'modulePage.phases.viewLog': 'Visualizza log',
    'modulePage.phases.hideLog': 'Nascondi log',
    'modulePage.phases.noLogsAvailable': 'Nessun log disponibile ancora...',
    'modulePage.phases.logWaitingForStream':
      "In attesa dell'output di log dal cluster...",
    'modulePage.phases.telemetry.title': 'Telemetria',
    'modulePage.phases.telemetry.noTelemetryAvailable':
      'Nessuna telemetria disponibile',
    'modulePage.phases.telemetry.agentName': "Nome dell'agente",
    'modulePage.phases.telemetry.duration': 'Durata',
    'modulePage.phases.telemetry.inputTokens': 'Token di input',
    'modulePage.phases.telemetry.outputTokens': 'Token di output',
    'modulePage.phases.telemetry.toolCalls':
      'Conteggio delle chiamate agli strumenti',
    'modulePage.phases.telemetry.totalInputTokens': 'Token di input totali',
    'modulePage.phases.telemetry.totalOutputTokens': 'Token di output totali',
    'modulePage.phases.resyncMigrationPlanInstructions':
      "Sincronizza l'elenco dei moduli con il piano di migrazione.",
    'modulePage.phases.staleInstructions':
      'Il risultato di questa fase è obsoleto perché una fase upstream è stata rieseguita. Esegui nuovamente per aggiornare.',
    'time.duration.daysAndHours': '{{days}}g {{hours}}h',
    'time.duration.daysOnly': '{{days}}g',
    'time.duration.hoursAndMinutes': '{{hours}}h {{minutes}}min',
    'time.duration.hoursOnly': '{{hours}}h',
    'time.duration.minutesAndSeconds': '{{minutes}}min {{seconds}}s',
    'time.duration.secondsOnly': '{{seconds}}s',
    'time.ago.daysAndHours': '{{days}}g {{hours}}h fa',
    'time.ago.daysOnly': '{{days}}g fa',
    'time.ago.hoursAndMinutes': '{{hours}}h {{minutes}}min fa',
    'time.ago.hoursOnly': '{{hours}}h fa',
    'time.ago.minutes': '{{minutes}}min fa',
    'time.ago.lessThanMinute': '<1min fa',
    'time.jobTiming.noStartTime': '-',
    'time.jobTiming.running': 'In esecuzione da {{duration}}',
    'time.jobTiming.finished': 'Terminato {{timeAgo}} (durata {{duration}})',
    'bulkRun.projectAction': 'Esegui tutti i moduli',
    'bulkRun.globalAction': 'Esegui tutto',
    'bulkRun.projectPageAction': 'Esegui tutti i moduli',
    'bulkRun.projectConfirm.title':
      'Eseguire tutti i moduli nel progetto "{{name}}"?',
    'bulkRun.projectConfirm.message':
      'Questo attiverà la prossima fase di migrazione per ogni modulo di questo progetto il cui stato attuale lo consente. Assicurati di aver esaminato tutti gli artefatti necessari nei repository di destinazione prima di eseguire questa azione. I moduli non idonei verranno saltati.',
    'bulkRun.globalConfirm.title': 'Eseguire tutti i progetti e moduli idonei?',
    'bulkRun.globalConfirm.message':
      'Questo attiverà la prossima fase di migrazione per tutti i moduli idonei in tutti i progetti a cui hai accesso in scrittura, inclusi i progetti non visibili nella pagina corrente. Assicurati di aver esaminato tutti gli artefatti necessari nei repository di destinazione prima di eseguire questa azione.',
    'bulkRun.globalConfirm.messageInitRetrigger':
      "Alcuni progetti sono idonei per rieseguire la fase di inizializzazione. La loro fase di scoperta verrà anch'essa riattivata.",
    'bulkRun.globalConfirm.noInitEligible':
      'Attualmente nessun progetto è idoneo per rieseguire la fase di inizializzazione.',
    'bulkRun.globalConfirm.userPromptLabel':
      'Istruzioni utente per il riavvio di init (opzionale)',
    'bulkRun.globalConfirm.userPromptPlaceholder':
      'Se alcuni progetti necessitano di riavviare la fase di init, queste istruzioni verranno utilizzate per personalizzare la conversione…',
    'bulkRun.projectPageConfirm.title':
      'Eseguire tutti i moduli in "{{name}}"?',
    'bulkRun.projectPageConfirm.message':
      'Questo attiverà la prossima fase di migrazione per ogni modulo di questo progetto il cui stato attuale lo consente. Assicurati di aver esaminato tutti gli artefatti necessari nei repository di destinazione prima di eseguire questa azione. I moduli non idonei verranno saltati.',
    'bulkRun.confirm': 'Esegui tutto',
    'bulkRun.cancel': 'Annulla',
    'bulkRun.errorProject':
      'Errore nell\'esecuzione dei moduli nel progetto "{{name}}"',
    'bulkRun.errorModuleStart':
      'Errore nell\'avvio della fase "{{phase}}" per il modulo "{{moduleName}}"',
    'bulkRun.errorGlobal': "Errore nell'operazione di massa",
    'retriggerInit.confirm.title':
      'Riavviare la fase di inizializzazione per "{{name}}"?',
    'retriggerInit.confirm.message':
      'Questo riavvierà la fase di scoperta del progetto, avviando un nuovo lavoro di inizializzazione. I risultati di inizializzazione precedenti saranno sostituiti.',
    'retriggerInit.confirm.userPromptLabel': 'Istruzioni utente (opzionale)',
    'retriggerInit.confirm.userPromptPlaceholder':
      'Fornire istruzioni aggiuntive per la conversione…',
    'retriggerInit.confirm.confirmButton': 'Riavvia',
    'retriggerInit.firstTrigger.title':
      'Avviare la fase di inizializzazione per "{{name}}"?',
    'retriggerInit.firstTrigger.message':
      'Dopo la conferma verrà avviata la fase di scoperta per questo progetto. Potrebbero esserti richiesti i token SCM di origine e destinazione.',
    'retriggerInit.firstTrigger.userPromptLabel':
      'Istruzioni utente (opzionale)',
    'retriggerInit.firstTrigger.userPromptPlaceholder':
      'Fornire istruzioni aggiuntive per la conversione…',
    'retriggerInit.firstTrigger.confirmButton':
      'Avvia fase di inizializzazione',
    'retriggerInit.error':
      'Errore nel riavvio della fase di inizializzazione del progetto "{{name}}"',
    'retriggerInit.errorStart':
      "Errore nell'avvio dell'inizializzazione del progetto",
    'resyncMigrationPlan.action': 'Risincronizza piano di migrazione',
    'resyncMigrationPlan.confirm.title':
      'Risincronizzare il piano di migrazione per "{{name}}"?',
    'resyncMigrationPlan.confirm.message':
      "Questo comando rileggerà il piano di migrazione dal repository di destinazione e aggiornerà di conseguenza l'elenco dei moduli. Verranno aggiunti nuovi moduli e quelli non più previsti nel progetto verranno contrassegnati come rimossi. Se apporti modifiche al documento, come ad esempio la rimozione di un modulo, assicurati che il documento mantenga la coerenza.",
    'resyncMigrationPlan.confirm.warning':
      'I moduli contrassegnati come rimossi manterranno la cronologia delle attività svolte, ma non saranno più idonei per nuove esecuzioni delle fasi. Questa operazione non può essere annullata per i moduli rimossi, a meno che non vengano riaggiunti al piano di migrazione.',
    'resyncMigrationPlan.confirm.confirmButton': 'Risincronizza',
    'resyncMigrationPlan.running':
      "Risincronizzazione dell'elenco dei moduli dal piano di migrazione in corso…",
    'resyncMigrationPlan.error':
      'Impossibile risincronizzare il piano di migrazione per il progetto "{{name}}"',
    'resyncMigrationPlan.errorStart':
      'Impossibile avviare la risincronizzazione del piano di migrazione',
    'scaffolder.repoUrlPicker.pickerUnavailable':
      'Non è stato possibile caricare il selettore dei repository. Si tratta di un problema di compatibilità del plugin, segnalalo.',
    'scaffolder.repoUrlPicker.authError':
      'Impossibile ottenere un token di accesso {{provider}}: {{error}}. Verifica che il provider di autenticazione "{{provider}}" sia configurato per questa istanza.',
    'scaffolder.repoUrlPicker.authRetry': 'Riprova',
    'scaffolder.repoUrlPicker.hostsHiddenUnset':
      "Gli host {{provider}} non sono disponibili ({{hosts}}): nessun host è impostato per l'autenticazione {{provider}}. Un amministratore deve impostare {{configKey}}.",
    'scaffolder.repoUrlPicker.hostsHiddenOther':
      "Gli host {{provider}} diversi da {{authHost}} non sono disponibili ({{hosts}}): l'autenticazione {{provider}} è configurata solo per {{authHost}}.",
    'scaffolder.repoUrlPicker.hostsHiddenNotListed':
      "Gli host {{provider}} non sono disponibili ({{hosts}}): l'autenticazione {{provider}} è configurata per {{authHost}}, che non è presente nella configurazione delle integrazioni.",
    'scaffolder.repoUrlPicker.hostRefusedOther':
      "L'autenticazione {{provider}} è configurata per {{authHost}}, non per {{host}}. Il suo token di accesso non viene inviato ad altri host.",
    'scaffolder.repoUrlPicker.hostRefusedUnset':
      "Nessun host è impostato per l'autenticazione {{provider}}, quindi non è possibile usare alcun token di accesso {{provider}} per {{host}}. Un amministratore deve impostare {{configKey}}.",
    'editMigrationPlan.button.edit': 'Modifica questo documento',
    'editMigrationPlan.button.bitbucketUnsupported':
      'La modifica diretta non è ancora disponibile per i repository Bitbucket. Usa il link accanto per aprire il documento in Bitbucket e modificarlo lì.',
    'editMigrationPlan.title': 'Modifica: {{document}}',
    'editMigrationPlan.breadcrumb': 'Modifica piano di migrazione',
    'editMigrationPlan.actions.cancel': 'Annulla',
    'editMigrationPlan.actions.close': 'Chiudi',
    'editMigrationPlan.actions.reload': 'Ricarica',
    'editMigrationPlan.actions.save': 'Salva',
    'editMigrationPlan.tabs.edit': 'Modifica',
    'editMigrationPlan.tabs.preview': 'Anteprima',
    'editMigrationPlan.editorLabel': 'Sorgente Markdown',
    'editMigrationPlan.loading': 'Caricamento del documento dal repository…',
    'editMigrationPlan.unsavedChanges': 'Ci sono modifiche non salvate.',
    'editMigrationPlan.authorize.message':
      "È necessario l'accesso a {{provider}} per leggere ed eseguire il commit del documento. Autorizzalo per continuare.",
    'editMigrationPlan.authorize.button': 'Autorizza {{provider}}',
    'editMigrationPlan.authorize.error':
      'Impossibile ottenere un token di accesso per {{provider}}: {{message}}',
    'editMigrationPlan.notAllowed':
      "Non hai il permesso di modificare questo progetto. Chiedi l'accesso al proprietario del progetto o a un amministratore.",
    'editMigrationPlan.loadError':
      'Caricamento del documento non riuscito. Riprova con il pulsante Ricarica.',
    'editMigrationPlan.saveError':
      "Salvataggio del documento non riuscito. Le modifiche restano nell'editor.",
    'editMigrationPlan.saved':
      'Salvato. È stato creato un nuovo commit nel repository.',
    'editMigrationPlan.resyncNote':
      "La modifica del documento non aggiorna l'elenco dei moduli. Usa poi «Risincronizza piano di migrazione» nella pagina del progetto per applicare modifiche come moduli aggiunti o rimossi. Per rimuovere un modulo, eliminalo da tutto il documento: l'elenco dei moduli viene riletto da un modello di IA dall'intero testo, quindi un modulo ancora citato altrove (comprese indicazioni come «tre moduli») può essere mantenuto.",
    'editMigrationPlan.tooLarge':
      'Il documento è troppo grande per essere salvato da qui (il limite è {{limit}} kB). Modificalo direttamente nel repository.',
    'editMigrationPlan.dialogs.keepEditing': 'Continua a modificare',
    'editMigrationPlan.dialogs.cancel.title': 'Scartare le modifiche?',
    'editMigrationPlan.dialogs.cancel.message':
      'Tutte le modifiche non salvate andranno perse e tornerai alla pagina precedente.',
    'editMigrationPlan.dialogs.cancel.confirm': 'Scarta modifiche',
    'editMigrationPlan.dialogs.reload.title': 'Ricaricare dal repository?',
    'editMigrationPlan.dialogs.reload.message':
      "Tutte le modifiche non salvate andranno perse e l'ultima versione del documento verrà caricata dal repository.",
    'editMigrationPlan.dialogs.reload.confirm': 'Ricarica',
    'editMigrationPlan.dialogs.save.title': 'Salvare le modifiche?',
    'editMigrationPlan.dialogs.save.message':
      'Verrà creato un nuovo commit con le tue modifiche sul branch «{{branch}}» del repository di destinazione.',
    'editMigrationPlan.dialogs.save.commitMessageLabel': 'Messaggio di commit',
    'editMigrationPlan.dialogs.save.confirm': 'Salva',
    'scaffolder.rulesAcceptance.loadingRules':
      'Caricamento delle regole in corso...',
    'scaffolder.rulesAcceptance.noRulesConfigured':
      'Nessuna regola configurata.',
    'scaffolder.rulesAcceptance.required': 'obbligatorio',
    'scaffolder.rulesAcceptance.fetchError': 'Impossibile recuperare le regole',
    'scaffolder.rulesAcceptance.readMore': 'Leggi di più',
    'scaffolder.rulesAcceptance.close': 'Chiudi',
    'rulesPage.title': 'Regole di conversione',
    'rulesPage.subtitle':
      'Gestisci le regole che i progetti devono accettare al momento della creazione.',
    'rulesPage.addRule': 'Aggiungi regola',
    'rulesPage.manageRules': 'Gestisci le regole',
    'rulesPage.notAllowed':
      "Non disponi dell'autorizzazione per gestire le regole.",
    'rulesPage.table.id': 'ID',
    'rulesPage.table.title': 'Titolo',
    'rulesPage.table.description': 'Descrizione',
    'rulesPage.table.required': 'Obbligatorio',
    'rulesPage.table.optional': 'Opzionale',
    'rulesPage.table.createdAt': 'Creata',
    'rulesPage.table.editRule': 'Modifica regola',
    'rulesPage.table.deleteRule': 'Elimina la regola',
    'rulesPage.table.noRules': 'Non sono ancora state definite regole.',
    'rulesPage.deleteConfirm.title': 'Eliminare la regola "{{title}}"?',
    'rulesPage.deleteConfirm.message':
      'Questa regola verrà eliminata definitivamente. I progetti esistenti che hanno già accettato questa regola non saranno interessati.',
    'rulesPage.deleteConfirm.confirm': 'Elimina',
    'rulesPage.deleteConfirm.cancel': 'Annulla',
    'rulesPage.deleteConfirm.deleteError': 'Impossibile eliminare la regola',
    'rulesPage.dialog.createTitle': 'Crea regola',
    'rulesPage.dialog.editTitle': 'Modifica regola',
    'rulesPage.dialog.titleField': 'Titolo',
    'rulesPage.dialog.descriptionField': 'Descrizione',
    'rulesPage.dialog.requiredField': 'Obbligatorio per tutti i progetti',
    'rulesPage.dialog.save': 'Salva',
    'rulesPage.dialog.cancel': 'Annulla',
    'rulesPage.dialog.createError': 'Impossibile creare la regola',
    'rulesPage.dialog.updateError': 'Impossibile aggiornare la regola',
    'rulesPage.dialog.descriptionCharCount': '{{count}} / {{max}} caratteri',
    'rulesPage.dialog.descriptionTooLong':
      'La descrizione deve contenere al massimo {{max}} caratteri ({{count}} usati).',
    'modulePage.phases.runAdversarialReview': 'Esegui revisione adversarial',
    'modulePage.phases.adversarialReview': 'Revisione adversarial',
    'modulePage.phases.adversarialNoRuns': 'Nessuna esecuzione',
    'modulePage.phases.adversarialRunning':
      'È in corso la procedura di revisione adversarial…',
    'modulePage.phases.adversarialCriticalAgentsWarning':
      'Gli agenti adversarial critici sono stati configurati ma non sono stati eseguiti in questa fase.',
    'modulePage.phases.adversarialAgentLabel': 'adversarial',
    'modulePage.phases.adversarialCriticalFindings': 'Risultati critici',
    'modulePage.phases.adversarialWarningFindings': "Risultati dell'avviso",
    'modulePage.phases.adversarialCompleted': 'Completato',
    'modulePage.phases.adversarialNoFindings': 'Nessun risultato',
    'modulePage.phases.adversarialResult': 'Esito',
    'modulePage.phases.adversarialAgents.title': 'Agenti adversarial',
    'modulePage.phases.adversarialAgents.placeholder': 'Scegli gli agenti…',
    'modulePage.phases.adversarialAgents.noAgentsAvailable':
      'In questa fase non sono disponibili agenti adversarial. Crea gli agenti nella pagina Agenti adversarial.',
    'modulePage.phases.adversarialAgents.loadingError':
      'Impossibile caricare gli agenti adversarial',
    'modulePage.phases.adversarialRunError':
      'Impossibile avviare la revisione adversarial',
    'artifact.types.adversarial_report': 'Report adversarial',
    'artifact.types.adversarial_report_json': 'Report adversarial (JSON)',
    'adversarialAgentsPage.title': 'Agenti adversarial',
    'adversarialAgentsPage.subtitle':
      'Gestisci agenti di intelligenza artificiale che esaminano gli output della migrazione per individuare problemi di sicurezza, lacune funzionali e correttezza.',
    'adversarialAgentsPage.manageAdversarialAgents':
      'Gestisci agenti adversarial',
    'adversarialAgentsPage.addAgent': 'Aggiungi agente',
    'adversarialAgentsPage.notAllowed':
      "Non disponi dell'autorizzazione per gestire agenti adversarial.",
    'adversarialAgentsPage.table.name': 'Nome',
    'adversarialAgentsPage.table.prompt': 'Prompt',
    'adversarialAgentsPage.table.phases': 'Fasi',
    'adversarialAgentsPage.table.severity': 'Gravità',
    'adversarialAgentsPage.table.critical': 'Critico',
    'adversarialAgentsPage.table.warning': 'Avviso',
    'adversarialAgentsPage.table.createdAt': 'Creato',
    'adversarialAgentsPage.table.createdBy': 'Creato da',
    'adversarialAgentsPage.table.editAgent': 'Modifica agente',
    'adversarialAgentsPage.table.deleteAgent': 'Elimina agente',
    'adversarialAgentsPage.table.noAgents':
      'Non sono ancora stati definiti agenti adversarial.',
    'adversarialAgentsPage.table.fetchError':
      'Impossibile recuperare gli agenti adversarial',
    'adversarialAgentsPage.deleteConfirm.title':
      'Eliminare l\'agente "{{name}}"?',
    'adversarialAgentsPage.deleteConfirm.message':
      "L'azione non può essere annullata.",
    'adversarialAgentsPage.deleteConfirm.confirm': 'Elimina',
    'adversarialAgentsPage.deleteConfirm.cancel': 'Annulla',
    'adversarialAgentsPage.deleteConfirm.deleteError':
      "Impossibile eliminare l'agente",
    'adversarialAgentsPage.dialog.createTitle': 'Crea agente adversarial',
    'adversarialAgentsPage.dialog.editTitle': 'Modifica agente adversarial',
    'adversarialAgentsPage.dialog.nameField': 'Nome',
    'adversarialAgentsPage.dialog.namePlaceholder':
      "ad esempio Controllo dell'escalation dei privilegi",
    'adversarialAgentsPage.dialog.promptField': 'Prompt',
    'adversarialAgentsPage.dialog.promptPlaceholder':
      'Descrivi cosa dovrebbe controllare questo agente...',
    'adversarialAgentsPage.dialog.promptHelper':
      'Definisci chiaramente cosa cercare e come riportare i risultati (50-5000 caratteri)',
    'adversarialAgentsPage.dialog.promptCharacterCount':
      '/5000 caratteri (minimo 50)',
    'adversarialAgentsPage.dialog.phasesField': 'Fasi del flusso di lavoro',
    'adversarialAgentsPage.dialog.phasesHelper':
      'Seleziona in quali fasi del flusso di lavoro viene eseguito questo agente',
    'adversarialAgentsPage.dialog.phaseAnalyze': 'Analizza',
    'adversarialAgentsPage.dialog.phaseMigrate': 'Migra',
    'adversarialAgentsPage.dialog.criticalField': 'Agente critico',
    'adversarialAgentsPage.dialog.criticalHelper':
      'Gli agenti critici producono risultati di gravità critica; gli agenti non critici producono avvisi',
    'adversarialAgentsPage.dialog.nameValidation':
      'Il nome deve essere compreso tra 3 e 100 caratteri',
    'adversarialAgentsPage.dialog.phasesValidation':
      'È obbligatoria almeno una fase',
    'adversarialAgentsPage.dialog.save': 'Salva',
    'adversarialAgentsPage.dialog.cancel': 'Annulla',
    'adversarialAgentsPage.dialog.createError': "Impossibile creare l'agente",
    'adversarialAgentsPage.dialog.updateError':
      "Impossibile aggiornare l'agente",
    'adversarialAgentsPage.dialog.templatesTitle': 'Modelli',
    'adversarialAgentsPage.dialog.useTemplate': 'Usa questo',
  },
});

export default x2aPluginTranslationIt;
