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
import { adoptionInsightsTranslationRef } from './ref';

/**
 * es translation for plugin.adoption-insights.
 * @public
 */
const adoptionInsightsTranslationEs = createTranslationMessages({
  ref: adoptionInsightsTranslationRef,
  full: true,
  messages: {
    'activeUsers.averagePrefix':
      'El promedio del número máximo de usuarios activos fue de',
    'activeUsers.averageSuffix': ' para este período.',
    'activeUsers.averageText': '{{count}} por {{period}}',
    'activeUsers.day': 'día',
    'activeUsers.hour': 'hora',
    'activeUsers.legend.newUsers': 'Nuevos usuarios',
    'activeUsers.legend.returningUsers': 'Usuarios recurrentes',
    'activeUsers.month': 'mes',
    'activeUsers.title': 'Usuarios activos',
    'activeUsers.week': 'semana',
    'catalogEntities.allTitle': 'Todas las entidades del catálogo',
    'catalogEntities.title': 'Entidades principales del catálogo',
    'catalogEntities.topNTitle': '{{count}} entidades principales del catálogo',
    'common.csvFilename': 'active_users',
    'common.downloading': 'Descargando...',
    'common.exportCSV': 'Exportar CSV',
    'common.filteredBy': 'filtrado por',
    'common.invalidDateFormat': 'Formato de fecha no válido',
    'common.loading': 'Cargando',
    'common.noResults': 'No hay resultados para este rango de fechas.',
    'common.numberOfSearches': 'Número de búsquedas',
    'common.readMore': 'Leer más',
    'common.today': 'Hoy',
    'common.yesterday': 'Ayer',
    'filter.all': 'Todo',
    'filter.selectKind': 'Seleccionar tipo',
    'header.dateRange.cancel': 'Cancelar',
    'header.dateRange.dateRange': 'Rango de fechas...',
    'header.dateRange.defaultLabel': 'Últimos 28 días',
    'header.dateRange.endDate': 'Fecha de finalización',
    'header.dateRange.last28Days': 'Últimos 28 días',
    'header.dateRange.lastMonth': 'El mes pasado',
    'header.dateRange.lastWeek': 'La semana pasada',
    'header.dateRange.lastYear': 'El año pasado',
    'header.dateRange.ok': 'Aceptar',
    'header.dateRange.startDate': 'Fecha de inicio',
    'header.dateRange.title': 'Rango de fechas',
    'header.dateRange.today': 'Hoy',
    'header.title': 'Adoption Insights',
    'homepage.topCatalogEntities.empty':
      'Aún no hay datos de uso de entidades del catálogo',
    'homepage.topCatalogEntities.emptyDescription':
      'Cuando se vean entidades del catálogo en su organización, las más populares aparecerán aquí.',
    'homepage.topCatalogEntities.error':
      'No se pudieron cargar los datos de entidades del catálogo',
    'homepage.topCatalogEntities.errorDescription':
      'Algo salió mal al cargar el uso de entidades del catálogo. Compruebe su conexión e inténtelo de nuevo.',
    'homepage.topCatalogEntities.permissionDenied':
      'No tiene permiso para ver los datos de Adoption Insights.',
    'homepage.topCatalogEntities.title': 'Entidades de catálogo principales',
    'homepage.topCatalogEntities.trendTooltip':
      'Tendencia calculada en función de los últimos 28 días',
    'homepage.topCatalogEntities.views': 'vistas',
    'homepage.topPlugins.empty': 'Aún no hay datos de uso de plugins',
    'homepage.topPlugins.emptyDescription':
      'Cuando se usen plugins en su organización, los más populares aparecerán aquí.',
    'homepage.topPlugins.error': 'No se pudieron cargar los datos de plugins',
    'homepage.topPlugins.errorDescription':
      'Algo salió mal al cargar el uso de plugins. Compruebe su conexión e inténtelo de nuevo.',
    'homepage.topPlugins.permissionDenied':
      'No tiene permiso para ver los datos de Adoption Insights.',
    'homepage.topPlugins.title': 'Plugins principales',
    'homepage.topPlugins.trendTooltip':
      'Tendencia calculada en función de los últimos 28 días',
    'homepage.noChange': 'Sin cambios',
    'homepage.topPlugins.visits': 'visitas',
    'homepage.topTemplates.empty': 'Aún no hay datos de uso de plantillas',
    'homepage.topTemplates.emptyDescription':
      'Cuando se usen plantillas de software en su organización, las más populares aparecerán aquí. Este es el uso de toda la organización, no su historial personal.',
    'homepage.topTemplates.error':
      'No se pudieron cargar los datos de plantillas',
    'homepage.topTemplates.errorDescription':
      'Algo salió mal al cargar el uso de plantillas. Compruebe su conexión e inténtelo de nuevo.',
    'homepage.topTemplates.permissionDenied':
      'No tiene permiso para ver los datos de Adoption Insights.',
    'homepage.topTemplates.title': 'Plantillas principales',
    'homepage.topTemplates.trendTooltip':
      'Tendencia calculada en función de los últimos 28 días',
    'homepage.topTemplates.uses': 'usos',
    'homepage.topTechDocs.empty': 'Aún no hay datos de uso de TechDocs',
    'homepage.topTechDocs.emptyDescription':
      'Cuando se consulten TechDocs en su organización, los más populares aparecerán aquí. Este es el uso de toda la organización, no su historial personal.',
    'homepage.topTechDocs.error': 'No se pudieron cargar los datos de TechDocs',
    'homepage.topTechDocs.errorDescription':
      'Algo salió mal al cargar el uso de TechDocs. Compruebe su conexión e inténtelo de nuevo.',
    'homepage.topTechDocs.permissionDenied':
      'No tiene permiso para ver los datos de Adoption Insights.',
    'homepage.topTechDocs.title': 'TechDocs principales',
    'homepage.topTechDocs.trendTooltip':
      'Tendencia calculada en función de los últimos 28 días',
    'homepage.topTechDocs.views': 'vistas',
    'page.title': 'Adoption Insights',
    'permission.description':
      'Para ver el complemento "Adoption Insights", comuníquese con su administrador para que le otorgue permisos a adoption-insights.events.read.',
    'permission.title': 'Permisos faltantes',
    'plugins.allTitle': 'Todos los complementos',
    'plugins.title': 'Complementos principales',
    'plugins.topNTitle': '{{count}} complementos principales',
    'searches.averagePrefix': 'El recuento promedio de búsquedas fue de',
    'searches.averageSuffix': ' para este período.',
    'searches.averageText': '{{count}} por {{period}}',
    'searches.day': 'día',
    'searches.hour': 'hora',
    'searches.month': 'mes',
    'searches.title': 'Búsquedas principales',
    'searches.totalCount': '{{count}} búsquedas',
    'searches.week': 'semana',
    'table.headers.entity': 'Entidad',
    'table.headers.executions': 'Ejecuciones',
    'table.headers.kind': 'Tipo',
    'table.headers.lastUsed': 'Último uso',
    'table.headers.name': 'Nombre',
    'table.headers.totalEstimatedTimeSaved': 'Tiempo estimado ahorrado',
    'table.headers.trend': 'Tendencia',
    'table.headers.views': 'Vistas',
    'table.timeSaved.day_one': '{{count}} día',
    'table.timeSaved.day_other': '{{count}} días',
    'table.timeSaved.hour_one': '{{count}} hora',
    'table.timeSaved.hour_other': '{{count}} horas',
    'table.timeSaved.minute_one': '{{count}} minuto',
    'table.timeSaved.minute_other': '{{count}} minutos',
    'table.pagination.topN': '{{count}} principales',
    'techDocs.allTitle': 'Todos los TechDocs',
    'techDocs.title': 'TechDocs principales',
    'techDocs.topNTitle': '{{count}} TechDocs principales',
    'templates.allTitle': 'Todas las plantillas',
    'templates.title': 'Plantillas principales',
    'templates.topNTitle': '{{count}} plantillas principales',
    'users.haveLoggedIn': 'han iniciado sesión',
    'users.licensed': 'Con licencia',
    'users.licensedNotLoggedIn': 'Con licencia (no conectados)',
    'users.loggedInUsers': 'Usuarios conectados',
    'users.ofTotal': 'de {{total}}',
    'users.title': 'Número total de usuarios',
    'users.tooltip':
      'Establezca el número de usuarios con licencia en app-config.yaml',
  },
});

export default adoptionInsightsTranslationEs;
