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
 * es translation for plugin.ai-catalog.
 * @public
 */
const aiCatalogTranslationEs = createTranslationMessages({
  ref: aiCatalogTranslationRef,
  messages: {
    'chat.welcomeTitle': 'Chatea con un agente',
    'chat.welcome': 'Selecciona un agente y escribe una pregunta para empezar.',
    'chat.welcomeAgent': 'Chatear con {{title}}',
    'chat.welcomeSelected':
      'Haz una pregunta para iniciar una conversación con este agente.',
    'chat.aiNoticeTitle': 'Importante',
    'chat.aiNotice':
      'Esta función utiliza tecnología de IA. No incluyas información personal ni otros datos confidenciales en tus mensajes.',
    'chat.accuracyFootnote':
      'Las respuestas generadas por IA pueden ser incorrectas. Verifica la información importante.',
    'chat.selectAgent': 'Seleccionar un agente',
    'chat.messagePlaceholder': 'Escribe una pregunta',
    'chat.send': 'Enviar',
    'chat.agentLoadError': 'No se pudieron cargar los agentes',
    'chat.noAgents': 'No hay agentes de chat disponibles',
    'chat.agentUnavailable':
      'Este agente no está disponible. Selecciona otro para continuar.',
    'chat.noModel':
      'Configura un modelo para este agente antes de enviar un mensaje.',
    'chat.useInChat': 'Usar en el chat',
    'chat.moreActions': 'Más acciones para {{title}}',
    'chat.chatWithAgent': 'Chatear con este agente',
    'chat.selectPlaceholder': 'Selecciona un agente para chatear…',
    'chat.agentPlaceholder': 'Chatear con «{{title}}»…',
    'chat.copy': 'Copiar respuesta',
    'chat.copied': 'Respuesta copiada',
    'chat.copyError': 'No se pudo copiar la respuesta',
    'chat.previewToolRunning': 'Simulando una búsqueda de políticas…',
    'chat.previewToolComplete': 'Búsqueda simulada de políticas completada',
    'chat.submitted': 'Solicitud aceptada.',
    'chat.simulatedReply': 'Respuesta simulada',
    'chat.runError': 'No se pudo completar la respuesta',
    'chat.resourcesTab': 'Recursos de IA',
    'chat.title': 'Chatear con un agente',
    'chat.history': 'Historial de chat',
    'chat.openHistory': 'Abrir historial',
    'chat.closeHistory': 'Cerrar historial',
    'chat.newChat': 'Nuevo chat',
    'chat.untitled': 'Conversación sin título',
    'chat.conversationActions': 'Acciones para {{title}}',
    'chat.delete': 'Eliminar',
    'chat.cancel': 'Cancelar',
    'chat.searchHistory': 'Buscar en el historial de chat',
    'chat.noHistoryMatch':
      'No hay conversaciones que coincidan con la búsqueda',
    'chat.emptyHistory': 'No hay conversaciones guardadas',
    'chat.listError': 'No se pudo cargar el historial de chat',
    'chat.transcript': 'Transcripción de la conversación',
    'chat.openError': 'No se pudo abrir la conversación',
    'chat.loading': 'Cargando chat',
    'chat.emptyConversation': 'Esta conversación no tiene mensajes',
    'chat.deleteTitle': '¿Eliminar la conversación?',
    'chat.deletePrompt': '¿Eliminar «{{title}}» del historial de chat?',
    'chat.deleteError': 'No se pudo eliminar la conversación',
    'chat.accessDenied': 'No tienes acceso al chat con agentes',
    'catalog.card.sourceTitle': 'Fuente',
    'catalog.card.sourceAssetsTitle': 'Recursos de esta fuente',
    'catalog.page.title': 'Catálogo de IA',
    'catalog.toolbar.allPrefix': 'Todos',
    'catalog.toolbar.search': 'Buscar',
    'catalog.toolbar.viewGrid': 'Vista de tarjetas',
    'catalog.toolbar.viewTable': 'Vista de tabla',
    'catalog.toolbar.filters': 'Filtros',
    'catalog.filter.title': 'Filtros',
    'catalog.filter.all': 'Todos',
    'catalog.filter.type': 'Tipo',
    'catalog.filter.provider': 'Proveedor',
    'catalog.filter.owner': 'Propietario',
    'catalog.filter.tag': 'Etiqueta',
    'catalog.filter.clearAll': 'Borrar todo',
    'catalog.card.assetDetailsTitle': 'Detalles del recurso de IA',
    'catalog.card.descriptionLabel': 'Descripción',
    'catalog.card.viewDetails': 'Ver detalles de {{title}}',
    'catalog.card.tagsLabel': 'Etiquetas',
    'catalog.card.providerLabel': 'Proveedor',
    'catalog.card.usageTitle': 'Uso',
    'catalog.card.versionLabel': 'Versión',
    'catalog.card.usageDownloadZip': 'Descargar ZIP',
    'catalog.card.usageViewSource': 'Ver código fuente',
    'catalog.card.serverTypeLabel': 'Tipo de servidor',
    'catalog.card.apiKeyLabel': 'Clave de API requerida',
    'catalog.card.defaultModelLabel': 'Modelo predeterminado',
    'catalog.card.rationaleLabel': 'Justificación',
    'catalog.card.disciplinesLabel': 'Disciplinas',
    'catalog.card.categoriesLabel': 'Categorías',
    'catalog.card.relatedAgentsLabel': 'Agentes relacionados',
    'catalog.card.ruleCategoryLabel': 'Categoría de regla',
    'catalog.card.toolsLabel': 'Herramientas',
    'catalog.card.remotesLabel': 'Puntos de acceso remotos',
    'catalog.card.definitionLabel': 'Definición',
    'catalog.card.modelsTitle': 'Modelos',
    'catalog.card.modelTitle': 'Modelo',
    'catalog.card.viewModels': 'Ver todos los modelos',
    'catalog.card.modelsDialogTitle': 'Modelos disponibles',
    'catalog.card.modelSearch': 'Buscar modelos',
    'catalog.card.noModelsMatch': 'Ningún modelo coincide con su búsqueda.',
    'catalog.card.instructionsTitle': 'Instrucciones del agente',
    'catalog.card.handoffDescriptionTitle': 'Descripción de transferencia',
    'catalog.card.handoffTargetsTitle': 'Destinos de transferencia',
    'catalog.card.ragEnabledLabel': 'RAG habilitado',
    'catalog.card.yes': 'Sí',
    'catalog.card.no': 'No',
    'catalog.table.name': 'Nombre',
    'catalog.table.type': 'Tipo',
    'catalog.table.owner': 'Propietario',
    'catalog.table.provider': 'Proveedor',
    'catalog.table.description': 'Descripción',
    'catalog.empty.title': 'No hay recursos de IA disponibles',
    'catalog.empty.description':
      'Los recursos de IA aparecen aquí después de ser publicados o sincronizados desde su catálogo. En la primera carga, esto puede tardar un momento.',
    'catalog.empty.refresh': 'Actualizar',
    'catalog.empty.learnMore': 'Cómo publicar',
    'catalog.emptyFiltered.title':
      'Ningún recurso de IA coincide con sus filtros',
    'catalog.emptyFiltered.description':
      'Intente ajustar sus criterios de búsqueda o filtro para encontrar lo que busca.',
    'catalog.emptyFiltered.clearFilters': 'Borrar filtros',
    'catalog.error.title': 'Error al cargar los recursos de IA',
    'catalog.error.description':
      'Hubo un problema al conectar con el catálogo. Verifique su conexión de red e intente nuevamente.',
    'catalog.error.retry': 'Reintentar',
    'nav.aiCatalog': 'Catálogo de IA',
  },
});

export default aiCatalogTranslationEs;
