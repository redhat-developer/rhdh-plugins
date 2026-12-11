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
 * Italian translation for plugin.adoption-insights.
 * @alpha
 */
const adoptionInsightsTranslationIt = createTranslationMessages({
  ref: adoptionInsightsTranslationRef,
  messages: {
    'activeUsers.averagePrefix':
      'Il numero medio di utenti attivi al picco è stato',
    'activeUsers.averageSuffix': ' per questo periodo.',
    'activeUsers.averageText': '{{count}} per {{period}}',
    'activeUsers.day': 'giorno',
    'activeUsers.hour': 'ora',
    'activeUsers.legend.newUsers': 'Nuovi utenti',
    'activeUsers.legend.returningUsers': 'Utenti di ritorno',
    'activeUsers.month': 'mese',
    'activeUsers.title': 'Utenti attivi',
    'activeUsers.week': 'settimana',
    'catalogEntities.allTitle': 'Tutte le entità del catalogo',
    'catalogEntities.title': 'Le migliori entità del catalogo',
    'catalogEntities.topNTitle': 'Le migliori {{count}} entità del catalogo',
    'common.csvFilename': 'utenti_attivi',
    'common.downloading': 'Download in corso...',
    'common.exportCSV': 'Esporta CSV',
    'common.filteredBy': 'filtrato per',
    'common.invalidDateFormat': 'Formato data non valido',
    'common.loading': 'Caricamento',
    'common.noResults': 'Nessun risultato per questo intervallo di date.',
    'common.numberOfSearches': 'Numero di ricerche',
    'common.readMore': 'Leggi altri contenuti',
    'common.today': 'Oggi',
    'common.yesterday': 'Ieri',
    'filter.all': 'Tutto',
    'filter.selectKind': 'Seleziona il tipo',
    'header.dateRange.cancel': 'Annulla',
    'header.dateRange.dateRange': 'Intervallo di date...',
    'header.dateRange.defaultLabel': 'Ultimi 28 giorni',
    'header.dateRange.endDate': 'Data di fine',
    'header.dateRange.last28Days': 'Ultimi 28 giorni',
    'header.dateRange.lastMonth': 'Ultimo mese',
    'header.dateRange.lastWeek': 'Ultima settimana',
    'header.dateRange.lastYear': 'Ultimo anno',
    'header.dateRange.ok': 'OK',
    'header.dateRange.startDate': 'Data di inizio',
    'header.dateRange.title': 'Intervallo di date',
    'header.dateRange.today': 'Oggi',
    'header.title': 'Insights adozione',
    'homepage.topCatalogEntities.empty':
      'Nessun dato di utilizzo delle entità del catalogo',
    'homepage.topCatalogEntities.emptyDescription':
      'Quando le entità del catalogo vengono visualizzate nella tua organizzazione, le più popolari appariranno qui.',
    'homepage.topCatalogEntities.error':
      'Impossibile caricare i dati delle entità del catalogo',
    'homepage.topCatalogEntities.errorDescription':
      "Si è verificato un problema durante il caricamento dell'utilizzo delle entità del catalogo. Controlla la connessione e riprova.",
    'homepage.topCatalogEntities.permissionDenied':
      "Non disponi dell'autorizzazione per visualizzare i dati di Adoption Insights.",
    'homepage.topCatalogEntities.title': 'Entità del catalogo principali',
    'homepage.topCatalogEntities.trendTooltip':
      'Trend calcolato in base agli ultimi 28 giorni',
    'homepage.topCatalogEntities.views': 'visualizzazioni',
    'homepage.topPlugins.empty':
      'Nessun dato di utilizzo dei plugin disponibile',
    'homepage.topPlugins.emptyDescription':
      'Quando i plugin vengono usati nella tua organizzazione, i più popolari appariranno qui.',
    'homepage.topPlugins.error': 'Impossibile caricare i dati dei plugin',
    'homepage.topPlugins.errorDescription':
      "Si è verificato un problema durante il caricamento dell'utilizzo dei plugin. Controlla la connessione e riprova.",
    'homepage.topPlugins.permissionDenied':
      "Non disponi dell'autorizzazione per visualizzare i dati di Adoption Insights.",
    'homepage.topPlugins.title': 'Plugin principali',
    'homepage.topPlugins.trendTooltip':
      'Trend calcolato in base agli ultimi 28 giorni',
    'homepage.noChange': 'Nessuna variazione',
    'homepage.topPlugins.visits': 'visite',
    'homepage.topTemplates.empty':
      'Nessun dato di utilizzo dei modelli disponibile',
    'homepage.topTemplates.emptyDescription':
      "Quando i modelli software vengono usati nella tua organizzazione, i più popolari appariranno qui. Si tratta dell'utilizzo a livello di organizzazione, non della tua cronologia personale.",
    'homepage.topTemplates.error': 'Impossibile caricare i dati dei modelli',
    'homepage.topTemplates.errorDescription':
      "Si è verificato un problema durante il caricamento dell'utilizzo dei modelli. Controlla la connessione e riprova.",
    'homepage.topTemplates.permissionDenied':
      "Non disponi dell'autorizzazione per visualizzare i dati di Adoption Insights.",
    'homepage.topTemplates.title': 'Modelli principali',
    'homepage.topTemplates.trendTooltip':
      'Trend calcolato in base agli ultimi 28 giorni',
    'homepage.topTemplates.uses': 'utilizzi',
    'homepage.topTechDocs.empty':
      'Nessun dato di utilizzo dei TechDocs disponibile',
    'homepage.topTechDocs.emptyDescription':
      "Quando i TechDocs vengono visualizzati nella tua organizzazione, i più popolari appariranno qui. Si tratta dell'utilizzo a livello di organizzazione, non della tua cronologia personale.",
    'homepage.topTechDocs.error': 'Impossibile caricare i dati dei TechDocs',
    'homepage.topTechDocs.errorDescription':
      "Si è verificato un problema durante il caricamento dell'utilizzo dei TechDocs. Controlla la connessione e riprova.",
    'homepage.topTechDocs.permissionDenied':
      "Non disponi dell'autorizzazione per visualizzare i dati di Adoption Insights.",
    'homepage.topTechDocs.title': 'TechDocs principali',
    'homepage.topTechDocs.viewsTooltip':
      'Conteggi delle visualizzazioni basati sugli ultimi 28 giorni',
    'homepage.topTechDocs.views': 'visualizzazioni',
    'page.title': 'Insights adozione',
    'permission.description':
      'Per visualizzare il plugin "Insights adozione", contatta il tuo amministratore per concedere le autorizzazioni adoption-insights.events.read.',
    'permission.title': 'Autorizzazioni mancanti',
    'plugins.allTitle': 'Tutti i plugin',
    'plugins.title': 'I migliori plugin',
    'plugins.topNTitle': 'I migliori {{count}} plugin',
    'searches.averagePrefix': 'Il numero medio di ricerche è stato',
    'searches.averageSuffix': ' per questo periodo.',
    'searches.averageText': '{{count}} per {{period}}',
    'searches.day': 'giorno',
    'searches.hour': 'ora',
    'searches.month': 'mese',
    'searches.title': 'Le migliori ricerche',
    'searches.totalCount': '{{count}} ricerche',
    'searches.week': 'settimana',
    'table.headers.entity': 'Entità',
    'table.headers.executions': 'Esecuzioni',
    'table.headers.kind': 'Tipo',
    'table.headers.lastUsed': 'Ultimo utilizzo',
    'table.headers.name': 'Nome',
    'table.headers.totalEstimatedTimeSaved': 'Tempo stimato risparmiato',
    'table.headers.trend': 'Trend',
    'table.headers.views': 'Visualizzazioni',
    'table.timeSaved.day_one': '{{count}} giorno',
    'table.timeSaved.day_other': '{{count}} giorni',
    'table.timeSaved.hour_one': '{{count}} ora',
    'table.timeSaved.hour_other': '{{count}} ore',
    'table.timeSaved.minute_one': '{{count}} minuto',
    'table.timeSaved.minute_other': '{{count}} minuti',
    'table.pagination.topN': 'Migliori {{count}}',
    'techDocs.allTitle': 'Tutti i TechDocs',
    'techDocs.title': 'I migliori TechDocs',
    'techDocs.topNTitle': 'I migliori {{count}} TechDocs',
    'templates.allTitle': 'Tutti i modelli',
    'templates.title': 'I migliori modelli',
    'templates.topNTitle': 'I migliori {{count}} modelli',
    'users.haveLoggedIn': "che hanno effettuato l'accesso",
    'users.licensed': 'Con licenza',
    'users.licensedNotLoggedIn': 'Con licenza (non loggati)',
    'users.loggedInUsers': 'Utenti loggati',
    'users.ofTotal': 'di {{totale}}',
    'users.title': 'Numero totale di utenti',
    'users.tooltip':
      'Imposta il numero di utenti con licenza nel file app-config.yaml',
  },
});

export default adoptionInsightsTranslationIt;
