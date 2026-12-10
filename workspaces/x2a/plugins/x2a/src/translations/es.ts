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
 * Spanish translation for the x2a plugin.
 * @public
 */
const x2aPluginTranslationEs = createTranslationMessages({
  ref: x2aPluginTranslationRef,
  messages: {
    'sidebar.x2a.title': 'Hub de conversión',
    'page.title': 'Hub de conversión',
    'page.subtitle':
      'Inicie y realice el seguimiento de la conversión asíncrona de automatización existente a playbooks Ansible listos para producción.',
    'table.columns.name': 'Nombre',
    'table.columns.status': 'Estado',
    'portfolio.noModules': 'Aún no se han descubierto módulos.',
    'portfolio.published': '{{n}} de {{m}} módulos publicados',
    'portfolio.modulesInError': '{{count}} módulos con error',
    'portfolio.inputTokens': '{{count}} tokens de entrada',
    'portfolio.outputTokens': '{{count}} tokens de salida',
    'portfolio.expand': 'Expandir el resumen de la cartera',
    'portfolio.collapse': 'Contraer el resumen de la cartera',
    'portfolio.modules': 'Módulos',
    'portfolio.projects': 'Proyectos',
    'table.columns.statusSortDisabledTooltip':
      'La ordenación por estado no está disponible cuando el número de proyectos supera {{threshold}}',
    'table.columns.inError': 'Con error',
    'table.columns.inErrorSortDisabledTooltip':
      'La ordenación por errores de módulo no está disponible cuando el número de proyectos supera {{threshold}}',
    'table.columns.sourceRepo': 'Repositorio de origen',
    'table.columns.targetRepo': 'Repositorio de destino',
    'table.columns.createdAt': 'Creado el',
    'table.actions.deleteProject': 'Eliminar proyecto',
    'table.actions.retriggerInit': 'Reiniciar fase de inicio del proyecto',
    'table.actions.expandAll': 'Expandir todas las filas',
    'table.actions.collapseAll': 'Contraer todas las filas',
    'table.actions.expandRow': 'Expandir fila',
    'table.actions.collapseRow': 'Contraer fila',
    'table.projectsCount': 'Proyectos ({{count}})',
    'table.searchPlaceholder': 'Buscar proyectos',
    empty: '-',
    'initPhaseCard.title': 'Fase de descubrimiento',
    'projectDetailsCard.title': 'Detalles del proyecto',
    'projectDetailsCard.name': 'Nombre',
    'projectDetailsCard.status': 'Estado',
    'projectDetailsCard.ownedBy': 'Propiedad de',
    'projectDetailsCard.dirName': 'Nombre del directorio',
    'projectDetailsCard.description': 'Descripción',
    'projectDetailsCard.sourceRepo': 'Repositorio de origen',
    'projectDetailsCard.targetRepo': 'Repositorio de destino',
    'projectDetailsCard.edit': 'Modificar',
    'editProjectDialog.title': 'Modificar proyecto',
    'editProjectDialog.cancel': 'Cancelar',
    'editProjectDialog.update': 'Actualizar',
    'editProjectDialog.updateError': 'No se pudo actualizar el proyecto',
    'editProjectDialog.ownerChangeWarningTitle':
      'Confirmar la transferencia de propiedad',
    'editProjectDialog.ownerChangeWarning':
      'Si modifica el propietario, puede que usted pierda acceso a este proyecto si sus permisos no abarcan al nuevo propietario. Un administrador puede restablecer el acceso si es necesario.',
    'editProjectDialog.ownerChangeConfirm': 'Transferir propiedad',
    'editProjectDialog.nameRequired': 'El nombre es obligatorio',
    'editProjectDialog.ownerFormatHint':
      'Debe ser una referencia a una entidad de Backstage, p. ej., user:default/name o group:default/team',
    'projectModulesCard.title': 'Módulos ({{count}})',
    'projectModulesCard.noModules': 'Aún no se encontraron módulos...',
    'projectModulesCard.toReview': 'revisar',
    'projectModulesCard.published': 'publicado',
    'projectModulesCard.spinner':
      'Ejecutando la fase de descubrimiento y actualizando la lista de módulos a partir del plan de migración…',
    'projectPage.title': 'Proyecto',
    'projectPage.actionsTooltip':
      'Haga clic para abrir el menú para las acciones del proyecto',
    'projectPage.deleteError': 'Error al eliminar el proyecto',
    'projectPage.deleteProject': 'Eliminar este proyecto',
    'projectPage.deleteConfirm.title': '¿Eliminar proyecto "{{name}}"?',
    'projectPage.deleteConfirm.message':
      'Este proyecto, todos sus módulos y trabajos se eliminarán permanentemente. Esta acción no se puede deshacer. Los artefactos persistidos en el repositorio de destino se preservarán.',
    'projectPage.deleteConfirm.cancel': 'Cancelar',
    'projectPage.deleteConfirm.confirm': 'Eliminar',
    'projectTable.deleteError': 'Error al eliminar el proyecto',
    'project.description': 'Descripción',
    'project.id': 'ID',
    'project.ownedBy': 'Propiedad de',
    'project.dirName': 'Nombre del directorio',
    'project.statuses.none': '-',
    'project.statuses.created': 'Creado',
    'project.statuses.initializing': 'Inicializando',
    'project.statuses.initialized': 'Inicializado',
    'project.statuses.inProgress': 'En curso',
    'project.statuses.completed': 'Completado',
    'project.statuses.failed': 'Fallido',
    'project.noModules': 'Aún no se encontraron módulos...',
    'common.newProject': 'Nuevo proyecto',
    'emptyPage.noConversionInitiatedYet':
      'Aún no se ha iniciado ninguna conversión',
    'emptyPage.noConversionInitiatedYetDescription':
      'Inicie y realice el seguimiento de la conversión de automatización existente a Ansible listo para producción',
    'emptyPage.startFirstConversion': 'Iniciar primera conversión',
    'emptyPage.notAllowedTitle': 'Acceso denegado',
    'emptyPage.notAllowedDescription':
      'No tiene permiso para acceder a los proyectos de conversión.',
    'module.phases.init': 'Inicio',
    'module.phases.none': '-',
    'module.phases.analyze': 'Analizar',
    'module.phases.migrate': 'Migrar',
    'module.phases.publish': 'Publicar',
    'module.phases.adversarial-analyze': 'Análisis Adversarial',
    'module.phases.adversarial-migrate': 'Migración Adversarial',
    'module.summary.total': 'Total',
    'module.summary.finished': 'Finalizado',
    'module.summary.waiting': 'En espera',
    'module.summary.pending': 'Pendiente',
    'module.summary.running': 'En ejecución',
    'module.summary.error': 'Error',
    'module.summary.cancelled': 'Cancelado',
    'module.summary.removed': 'Eliminado',
    'module.summary.toReview_one':
      '{{count}} módulo con artefactos para revisar',
    'module.summary.toReview_other':
      '{{count}} módulos con artefactos para revisar',
    'module.actions.runNextPhase': 'Ejecutar la siguiente fase {{phase}}',
    'module.actions.cancelPhase': 'Cancelar la fase {{phase}}',
    'module.actions.cancelPhaseError':
      'Error al cancelar la fase para el módulo',
    'module.actions.runNextPhaseError':
      'Error al ejecutar la siguiente fase para el módulo',
    'module.currentPhase': 'Fase actual',
    'module.lastUpdate': 'Última actualización',
    'module.notStarted': 'No iniciado',
    'module.name': 'Nombre',
    'module.status': 'Estado',
    'module.sourcePath': 'Ruta de origen',
    'module.artifacts': 'Artefactos',
    'artifact.types.migration_plan': 'Plan de migración',
    'artifact.types.module_migration_plan': 'Plan del módulo',
    'module.statuses.none': '-',
    'module.statuses.pending': 'Pendiente',
    'module.statuses.running': 'En ejecución',
    'module.statuses.success': 'Éxito',
    'module.statuses.error': 'Error',
    'module.statuses.cancelled': 'Cancelado',
    'module.statuses.stale': 'Obsoleto',
    'module.statuses.removed': 'Eliminado',
    'artifact.types.migrated_sources': 'Fuentes migradas',
    'artifact.types.project_metadata': 'Metadatos del proyecto',
    'artifact.types.ansible_project': 'Proyecto AAP',
    'modulePage.title': 'Detalles del módulo',
    'modulePage.artifacts.title': 'Artefactos para revisar',
    'modulePage.artifacts.migration_plan':
      'Plan de migración general del proyecto',
    'modulePage.artifacts.module_migration_plan':
      'Plan del módulo por análisis',
    'modulePage.artifacts.migrated_sources': 'Fuentes migradas',
    'modulePage.artifacts.editInCodespaces': 'Editar en Codespaces',
    'modulePage.artifacts.ansible_project': 'Proyecto AAP',
    'modulePage.artifacts.description':
      'Estos artefactos son generados por el proceso de conversión y están disponibles para revisión.',
    'modulePage.phases.title': 'Fases de migración',
    'modulePage.phases.id': 'ID',
    'modulePage.phases.duration': 'Duración',
    'modulePage.phases.k8sJobName': 'Nombre del trabajo de Kubernetes',
    'modulePage.phases.startedAt': 'Iniciado el',
    'modulePage.phases.status': 'Estado',
    'modulePage.phases.errorDetails': 'Detalles del error',
    'modulePage.phases.copyToClipboard': 'Copiar al portapapeles',
    'modulePage.phases.copyFailed': 'No se pudo copiar',
    'modulePage.phases.copyUnavailable': 'Copia no disponible',
    'modulePage.phases.statuses.notStarted': 'No iniciado',
    'modulePage.phases.statuses.pending': 'Pendiente',
    'modulePage.phases.statuses.running': 'En ejecución',
    'modulePage.phases.statuses.success': 'Éxito',
    'modulePage.phases.statuses.error': 'Error',
    'modulePage.phases.statuses.cancelled': 'Cancelado',
    'modulePage.phases.statuses.stale': 'Obsoleto',
    'modulePage.phases.reanalyzeInstructions':
      'El plan de migración del módulo ya existe. Si el plan de migración general del proyecto se ha actualizado, vuelva a ejecutar el análisis para reflejar los cambios.',
    'modulePage.phases.rerunAnalyze': 'Volver a ejecutar el análisis',
    'modulePage.phases.analyzeInstructions':
      'Antes de ejecutar el análisis, revise primero el plan de migración general del proyecto; su contenido guiará el análisis del módulo.',
    'modulePage.phases.runAnalyze': 'Crear plan de migración del módulo',
    'modulePage.phases.migrateInstructions':
      'Antes de ejecutar la migración, revise el plan de migración del módulo. El proceso de migración convertirá el código fuente a Ansible basado en el plan.',
    'modulePage.phases.runMigrate': 'Migrar fuentes del módulo',
    'modulePage.phases.remigrateInstructions':
      'Las fuentes migradas ya existen. Vuelva a ejecutar la migración para recrear el código Ansible convertido.',
    'modulePage.phases.rerunMigrate': 'Recrear fuentes migradas',
    'modulePage.phases.publishInstructions':
      'Antes de publicar, revise las fuentes migradas. El proceso de publicación confirmará el código convertido en el repositorio de destino.',
    'modulePage.phases.runPublish': 'Publicar en el repositorio de destino',
    'modulePage.phases.republishInstructions':
      'El módulo ya ha sido publicado. Vuelva a ejecutar la publicación para actualizar el repositorio de destino.',
    'modulePage.phases.rerunPublish':
      'Volver a publicar en el repositorio de destino',
    'modulePage.phases.cancel': 'Cancelar',
    'modulePage.phases.runError': 'Error al ejecutar la fase para el módulo',
    'modulePage.phases.cancelError': 'Error al cancelar la fase para el módulo',
    'modulePage.phases.attempts': 'Intentos',
    'modulePage.phases.totalElapsed': 'Total transcurrido',
    'modulePage.phases.commitId': 'Último ID de commit',
    'modulePage.phases.viewLog': 'Ver registro',
    'modulePage.phases.hideLog': 'Ocultar registro',
    'modulePage.phases.noLogsAvailable': 'Aún no hay registros disponibles...',
    'modulePage.phases.logWaitingForStream':
      'Esperando la salida de registro del clúster...',
    'modulePage.phases.telemetry.title': 'Telemetría',
    'modulePage.phases.telemetry.noTelemetryAvailable':
      'No hay telemetría disponible',
    'modulePage.phases.telemetry.agentName': 'Nombre del agente',
    'modulePage.phases.telemetry.duration': 'Duración',
    'modulePage.phases.telemetry.inputTokens': 'Tokens de entrada',
    'modulePage.phases.telemetry.outputTokens': 'Tokens de salida',
    'modulePage.phases.telemetry.toolCalls':
      'Cantidad de llamadas de herramientas',
    'modulePage.phases.telemetry.totalInputTokens': 'Tokens de entrada totales',
    'modulePage.phases.telemetry.totalOutputTokens': 'Tokens de salida totales',
    'modulePage.phases.resyncMigrationPlanInstructions':
      'Resincronizar la lista de módulos para que coincida con el plan de migración.',
    'modulePage.phases.staleInstructions':
      'El resultado de esta fase está desactualizado porque se volvió a ejecutar una fase anterior. Vuelva a ejecutarla para actualizar.',
    'time.duration.daysAndHours': '{{days}}d {{hours}}h',
    'time.duration.daysOnly': '{{days}}d',
    'time.duration.hoursAndMinutes': '{{hours}}h {{minutes}}min',
    'time.duration.hoursOnly': '{{hours}}h',
    'time.duration.minutesAndSeconds': '{{minutes}}min {{seconds}}s',
    'time.duration.secondsOnly': '{{seconds}}s',
    'time.ago.daysAndHours': 'hace {{days}}d {{hours}}h',
    'time.ago.daysOnly': 'hace {{days}}d',
    'time.ago.hoursAndMinutes': 'hace {{hours}}h {{minutes}}min',
    'time.ago.hoursOnly': 'hace {{hours}}h',
    'time.ago.minutes': 'hace {{minutes}}min',
    'time.ago.lessThanMinute': 'hace <1min',
    'time.jobTiming.noStartTime': '-',
    'time.jobTiming.running': 'En ejecución desde hace {{duration}}',
    'time.jobTiming.finished': 'Finalizado {{timeAgo}} (duró {{duration}})',
    'bulkRun.projectAction': 'Ejecutar todos los módulos',
    'bulkRun.globalAction': 'Ejecutar todo',
    'bulkRun.projectPageAction': 'Ejecutar todos los módulos',
    'bulkRun.projectConfirm.title':
      '¿Ejecutar todos los módulos en el proyecto "{{name}}"?',
    'bulkRun.projectConfirm.message':
      'Esto activará la siguiente fase de migración para cada módulo en este proyecto cuyo estado actual lo permita. Asegúrese de haber revisado todos los artefactos necesarios en los repositorios de destino antes de ejecutar esta acción. Los módulos que no sean elegibles se omitirán.',
    'bulkRun.globalConfirm.title':
      '¿Ejecutar todos los proyectos y módulos elegibles?',
    'bulkRun.globalConfirm.message':
      'Esto activará la siguiente fase de migración para todos los módulos elegibles en todos los proyectos a los que tiene acceso de escritura, incluidos los proyectos no visibles en la página actual. Asegúrese de haber revisado todos los artefactos necesarios en los repositorios de destino antes de ejecutar esta acción.',
    'bulkRun.globalConfirm.messageInitRetrigger':
      'Algunos proyectos son elegibles para volver a ejecutar la fase de inicio. Su fase de descubrimiento también será reactivada.',
    'bulkRun.globalConfirm.noInitEligible':
      'Actualmente no hay proyectos elegibles para volver a ejecutar la fase de inicio.',
    'bulkRun.globalConfirm.userPromptLabel':
      'Instrucciones del usuario para reinicio de init (opcional)',
    'bulkRun.globalConfirm.userPromptPlaceholder':
      'Si algún proyecto necesita reiniciar su fase de init, estas instrucciones se usarán para personalizar la conversión…',
    'bulkRun.projectPageConfirm.title':
      '¿Ejecutar todos los módulos en "{{name}}"?',
    'bulkRun.projectPageConfirm.message':
      'Esto activará la siguiente fase de migración para cada módulo en este proyecto cuyo estado actual lo permita. Asegúrese de haber revisado todos los artefactos necesarios en los repositorios de destino antes de ejecutar esta acción. Los módulos que no sean elegibles se omitirán.',
    'bulkRun.confirm': 'Ejecutar todo',
    'bulkRun.cancel': 'Cancelar',
    'bulkRun.errorProject':
      'Error al ejecutar los módulos en el proyecto "{{name}}"',
    'bulkRun.errorModuleStart':
      'Error al iniciar la fase "{{phase}}" para el módulo "{{moduleName}}"',
    'bulkRun.errorGlobal': 'Error en la operación masiva',
    'retriggerInit.confirm.title':
      '¿Reiniciar la fase de inicio para "{{name}}"?',
    'retriggerInit.confirm.message':
      'Esto volverá a activar la fase de descubrimiento del proyecto, iniciando un nuevo trabajo de inicialización. Los resultados anteriores de inicialización serán reemplazados.',
    'retriggerInit.confirm.userPromptLabel':
      'Instrucciones del usuario (opcional)',
    'retriggerInit.confirm.userPromptPlaceholder':
      'Proporcione instrucciones adicionales para la conversión…',
    'retriggerInit.confirm.confirmButton': 'Reiniciar',
    'retriggerInit.firstTrigger.title':
      '¿Activar la fase de inicio para "{{name}}"?',
    'retriggerInit.firstTrigger.message':
      'Una vez confirmado, se iniciará la fase de descubrimiento de este proyecto. Es posible que se le soliciten los tokens SCM de origen y destino.',
    'retriggerInit.firstTrigger.userPromptLabel':
      'Instrucciones del usuario (opcional)',
    'retriggerInit.firstTrigger.userPromptPlaceholder':
      'Proporcione instrucciones adicionales para la conversión…',
    'retriggerInit.firstTrigger.confirmButton': 'Activar fase de inicio',
    'retriggerInit.error':
      'Error al reiniciar la fase de inicio del proyecto "{{name}}"',
    'retriggerInit.errorStart':
      'Error al iniciar la inicialización del proyecto',
    'resyncMigrationPlan.action': 'Volver a sincronizar el plan de migración',
    'resyncMigrationPlan.confirm.title':
      '¿Volver a sincronizar el plan de migración para "{{name}}"?',
    'resyncMigrationPlan.confirm.message':
      'Esta acción volverá a leer el plan de migración del repositorio de destino y actualizará la lista de módulos en consecuencia. Se agregarán nuevos módulos y los módulos que ya no estén incluidos en el plan se marcarán como eliminados. Si realiza cambios en el documento, como eliminar un módulo, asegúrese de que el documento siga siendo coherente.',
    'resyncMigrationPlan.confirm.warning':
      'Los módulos marcados como eliminados conservarán su historial de tareas, pero ya no podrán participar en nuevas ejecuciones. Esta acción no se puede deshacer para los módulos eliminados, a menos que se vuelvan a agregar al plan de migración.',
    'resyncMigrationPlan.confirm.confirmButton': 'Volver a sincronizar',
    'resyncMigrationPlan.running':
      'Volviendo a sincronizar la lista de módulos del plan de migración…',
    'resyncMigrationPlan.error':
      'No se pudo volver a sincronizar el plan de migración para el proyecto "{{name}}"',
    'resyncMigrationPlan.errorStart':
      'No se pudo iniciar la resincronización del plan de migración',
    'scaffolder.repoUrlPicker.pickerUnavailable':
      'No se pudo cargar el selector de repositorios. Se trata de un problema de compatibilidad del complemento, infórmelo.',
    'scaffolder.repoUrlPicker.authError':
      'No se pudo obtener un token de acceso de {{provider}}: {{error}}. Compruebe que el proveedor de autenticación "{{provider}}" está configurado para esta instancia.',
    'scaffolder.repoUrlPicker.authRetry': 'Reintentar',
    'scaffolder.repoUrlPicker.hostsHiddenUnset':
      'No se ofrecen hosts de {{provider}} ({{hosts}}): no hay ningún host definido para el inicio de sesión de {{provider}}. Un administrador debe definir {{configKey}}.',
    'scaffolder.repoUrlPicker.hostsHiddenOther':
      'No se ofrecen hosts de {{provider}} distintos de {{authHost}} ({{hosts}}): el inicio de sesión de {{provider}} solo está configurado para {{authHost}}.',
    'scaffolder.repoUrlPicker.hostsHiddenNotListed':
      'No se ofrecen hosts de {{provider}} ({{hosts}}): el inicio de sesión de {{provider}} está configurado para {{authHost}}, que no figura en la configuración de integraciones.',
    'scaffolder.repoUrlPicker.hostRefusedOther':
      'El inicio de sesión de {{provider}} está configurado para {{authHost}}, no para {{host}}. Su token de acceso no se envía a otros hosts.',
    'scaffolder.repoUrlPicker.hostRefusedUnset':
      'No hay ningún host definido para el inicio de sesión de {{provider}}, por lo que no se puede usar ningún token de acceso de {{provider}} para {{host}}. Un administrador debe definir {{configKey}}.',
    'editMigrationPlan.button.edit': 'Editar este documento',
    'editMigrationPlan.button.bitbucketUnsupported':
      'La edición directa aún no está disponible para repositorios de Bitbucket. Use el enlace contiguo para abrir el documento en Bitbucket y editarlo allí.',
    'editMigrationPlan.title': 'Editar: {{document}}',
    'editMigrationPlan.breadcrumb': 'Editar plan de migración',
    'editMigrationPlan.actions.cancel': 'Cancelar',
    'editMigrationPlan.actions.close': 'Cerrar',
    'editMigrationPlan.actions.reload': 'Recargar',
    'editMigrationPlan.actions.save': 'Guardar',
    'editMigrationPlan.tabs.edit': 'Editar',
    'editMigrationPlan.tabs.preview': 'Vista previa',
    'editMigrationPlan.editorLabel': 'Código fuente Markdown',
    'editMigrationPlan.loading': 'Cargando el documento desde el repositorio…',
    'editMigrationPlan.unsavedChanges': 'Tiene cambios sin guardar.',
    'editMigrationPlan.authorize.message':
      'Se necesita acceso a {{provider}} para leer y confirmar el documento. Autorícelo para continuar.',
    'editMigrationPlan.authorize.button': 'Autorizar {{provider}}',
    'editMigrationPlan.authorize.error':
      'No se pudo obtener un token de acceso para {{provider}}: {{message}}',
    'editMigrationPlan.notAllowed':
      'No tiene permiso para editar este proyecto. Solicite acceso al propietario del proyecto o a un administrador.',
    'editMigrationPlan.loadError':
      'No se pudo cargar el documento. Inténtelo de nuevo con el botón Recargar.',
    'editMigrationPlan.saveError':
      'No se pudo guardar el documento. Sus cambios se conservan en el editor.',
    'editMigrationPlan.saved':
      'Guardado. Se creó una nueva confirmación (commit) en el repositorio.',
    'editMigrationPlan.resyncNote':
      'Editar el documento no actualiza la lista de módulos. Después, use «Resincronizar plan de migración» en la página del proyecto para aplicar cambios como módulos añadidos o eliminados. Para eliminar un módulo, elimínelo de todo el documento: la lista de módulos se vuelve a leer con un modelo de IA a partir de todo el texto, por lo que un módulo que se siga mencionando en otro lugar (incluidas indicaciones como «tres módulos») puede conservarse.',
    'editMigrationPlan.tooLarge':
      'El documento es demasiado grande para guardarlo desde aquí (el límite es {{limit}} kB). Edítelo directamente en el repositorio.',
    'editMigrationPlan.dialogs.keepEditing': 'Seguir editando',
    'editMigrationPlan.dialogs.cancel.title': '¿Descartar los cambios?',
    'editMigrationPlan.dialogs.cancel.message':
      'Se perderán todos los cambios sin guardar y volverá a la página anterior.',
    'editMigrationPlan.dialogs.cancel.confirm': 'Descartar cambios',
    'editMigrationPlan.dialogs.reload.title': '¿Recargar desde el repositorio?',
    'editMigrationPlan.dialogs.reload.message':
      'Se perderán todos los cambios sin guardar y se cargará la última versión del documento desde el repositorio.',
    'editMigrationPlan.dialogs.reload.confirm': 'Recargar',
    'editMigrationPlan.dialogs.save.title': '¿Guardar los cambios?',
    'editMigrationPlan.dialogs.save.message':
      'Se creará una nueva confirmación (commit) con sus cambios en la rama «{{branch}}» del repositorio de destino.',
    'editMigrationPlan.dialogs.save.commitMessageLabel':
      'Mensaje de confirmación',
    'editMigrationPlan.dialogs.save.confirm': 'Guardar',
    'scaffolder.rulesAcceptance.loadingRules': 'Cargando reglas…',
    'scaffolder.rulesAcceptance.noRulesConfigured':
      'No hay reglas configuradas.',
    'scaffolder.rulesAcceptance.required': 'requerido',
    'scaffolder.rulesAcceptance.fetchError':
      'No se pudieron extraer las reglas',
    'scaffolder.rulesAcceptance.readMore': 'Leer más',
    'scaffolder.rulesAcceptance.close': 'Cerrar',
    'rulesPage.title': 'Reglas de conversión',
    'rulesPage.subtitle':
      'Gestione las reglas que los proyectos deben aceptar en el momento de su creación.',
    'rulesPage.addRule': 'Agregar regla',
    'rulesPage.manageRules': 'Gestionar reglas',
    'rulesPage.notAllowed': 'No tiene permiso para gestionar las reglas.',
    'rulesPage.table.id': 'ID',
    'rulesPage.table.title': 'Título',
    'rulesPage.table.description': 'Descripción',
    'rulesPage.table.required': 'Requerida',
    'rulesPage.table.optional': 'Opcional',
    'rulesPage.table.createdAt': 'Creado',
    'rulesPage.table.editRule': 'Modificar regla',
    'rulesPage.table.deleteRule': 'Eliminar regla',
    'rulesPage.table.noRules': 'Aún no se definieron reglas.',
    'rulesPage.deleteConfirm.title': '¿Eliminar la regla "{{title}}"?',
    'rulesPage.deleteConfirm.message':
      'Esta regla se eliminará de forma permanente. Los proyectos existentes que ya hayan aceptado esta regla no se verán afectados.',
    'rulesPage.deleteConfirm.confirm': 'Eliminar',
    'rulesPage.deleteConfirm.cancel': 'Cancelar',
    'rulesPage.deleteConfirm.deleteError': 'No se pudo eliminar la regla',
    'rulesPage.dialog.createTitle': 'Crear regla',
    'rulesPage.dialog.editTitle': 'Modificar regla',
    'rulesPage.dialog.titleField': 'Título',
    'rulesPage.dialog.descriptionField': 'Descripción',
    'rulesPage.dialog.requiredField': 'Obligatorio para todos los proyectos',
    'rulesPage.dialog.save': 'Guardar',
    'rulesPage.dialog.cancel': 'Cancelar',
    'rulesPage.dialog.createError': 'No se pudo crear la regla',
    'rulesPage.dialog.updateError': 'No se pudo actualizar la regla',
    'rulesPage.dialog.descriptionCharCount': '{{count}} / {{max}} caracteres',
    'rulesPage.dialog.descriptionTooLong':
      'La descripción debe tener {{max}} caracteres o menos ({{count}} usados).',
    'modulePage.phases.runAdversarialReview': 'Ejecutar revisión adversaria',
    'modulePage.phases.adversarialReview': 'Revisión adversaria',
    'modulePage.phases.adversarialNoRuns': 'Aún no hay ejecuciones',
    'modulePage.phases.adversarialRunning':
      'La revisión adversaria está en ejecución…',
    'modulePage.phases.adversarialCriticalAgentsWarning':
      'Los agentes adversarios críticos están configurados, pero no se ejecutaron en esta fase.',
    'modulePage.phases.adversarialAgentLabel': 'adversario',
    'modulePage.phases.adversarialCriticalFindings': 'Hallazgos críticos',
    'modulePage.phases.adversarialWarningFindings': 'Hallazgos de advertencia',
    'modulePage.phases.adversarialCompleted': 'Completado',
    'modulePage.phases.adversarialNoFindings': 'Sin hallazgos',
    'modulePage.phases.adversarialResult': 'Resultado',
    'modulePage.phases.adversarialAgents.title': 'Agentes adversarios',
    'modulePage.phases.adversarialAgents.placeholder': 'Elegir agentes…',
    'modulePage.phases.adversarialAgents.noAgentsAvailable':
      'No hay agentes adversarios disponibles para esta fase. Cree agentes en la página "Agentes adversarios".',
    'modulePage.phases.adversarialAgents.loadingError':
      'No se pudieron cargar los agentes adversarios',
    'modulePage.phases.adversarialRunError':
      'No se pudo iniciar la revisión adversaria',
    'artifact.types.adversarial_report': 'Informe adversario',
    'artifact.types.adversarial_report_json': 'Informe adversario (JSON)',
    'adversarialAgentsPage.title': 'Agentes adversarios',
    'adversarialAgentsPage.subtitle':
      'Gestionar agentes de IA que revisen los resultados de migración para detectar problemas de seguridad, deficiencias funcionales y errores de corrección.',
    'adversarialAgentsPage.manageAdversarialAgents':
      'Gestionar agentes adversarios',
    'adversarialAgentsPage.addAgent': 'Agregar agente',
    'adversarialAgentsPage.notAllowed':
      'No tiene permiso para gestionar agentes adversarios.',
    'adversarialAgentsPage.table.name': 'Nombre',
    'adversarialAgentsPage.table.prompt': 'Indicación',
    'adversarialAgentsPage.table.phases': 'Fases',
    'adversarialAgentsPage.table.severity': 'Gravedad',
    'adversarialAgentsPage.table.critical': 'Crítica',
    'adversarialAgentsPage.table.warning': 'Advertencia',
    'adversarialAgentsPage.table.createdAt': 'Creado',
    'adversarialAgentsPage.table.createdBy': 'Creado por',
    'adversarialAgentsPage.table.editAgent': 'Modificar agente',
    'adversarialAgentsPage.table.deleteAgent': 'Eliminar agente',
    'adversarialAgentsPage.table.noAgents':
      'Aún no se definieron agentes adversarios.',
    'adversarialAgentsPage.table.fetchError':
      'No se pudieron extraer los agentes adversarios',
    'adversarialAgentsPage.deleteConfirm.title':
      '¿Eliminar el agente "{{name}}"?',
    'adversarialAgentsPage.deleteConfirm.message':
      'Esta acción no se puede deshacer.',
    'adversarialAgentsPage.deleteConfirm.confirm': 'Eliminar',
    'adversarialAgentsPage.deleteConfirm.cancel': 'Cancelar',
    'adversarialAgentsPage.deleteConfirm.deleteError':
      'No se pudo eliminar el agente',
    'adversarialAgentsPage.dialog.createTitle': 'Crear agente adversario',
    'adversarialAgentsPage.dialog.editTitle': 'Modificar agente adversario',
    'adversarialAgentsPage.dialog.nameField': 'Nombre',
    'adversarialAgentsPage.dialog.namePlaceholder':
      'p. ej., comprobación de escalada de privilegios',
    'adversarialAgentsPage.dialog.promptField': 'Indicación',
    'adversarialAgentsPage.dialog.promptPlaceholder':
      'Describa qué debería comprobar este agente…',
    'adversarialAgentsPage.dialog.promptHelper':
      'Indique con precisión qué buscar y cómo informar los hallazgos (50-5000 caracteres)',
    'adversarialAgentsPage.dialog.promptCharacterCount':
      '/5000 caracteres (mínimo 50)',
    'adversarialAgentsPage.dialog.phasesField': 'Fases del flujo de trabajo',
    'adversarialAgentsPage.dialog.phasesHelper':
      'Seleccionar en qué fases del flujo de trabajo se ejecutará este agente',
    'adversarialAgentsPage.dialog.phaseAnalyze': 'Analizar',
    'adversarialAgentsPage.dialog.phaseMigrate': 'Migrar',
    'adversarialAgentsPage.dialog.criticalField': 'Agente crítico',
    'adversarialAgentsPage.dialog.criticalHelper':
      'Los agentes críticos producen hallazgos de gravedad crítica; los agentes no críticos producen advertencias',
    'adversarialAgentsPage.dialog.nameValidation':
      'El nombre debe tener entre 3 y 100 caracteres',
    'adversarialAgentsPage.dialog.phasesValidation':
      'Se requiere al menos una fase',
    'adversarialAgentsPage.dialog.save': 'Guardar',
    'adversarialAgentsPage.dialog.cancel': 'Cancelar',
    'adversarialAgentsPage.dialog.createError': 'No se pudo crear el agente',
    'adversarialAgentsPage.dialog.updateError':
      'No se pudo actualizar el agente',
    'adversarialAgentsPage.dialog.templatesTitle': 'Plantillas',
    'adversarialAgentsPage.dialog.useTemplate': 'Usar esta',
  },
});

export default x2aPluginTranslationEs;
