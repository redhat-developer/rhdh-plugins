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
 * de translation for plugin.adoption-insights.
 * @public
 */
const adoptionInsightsTranslationDe = createTranslationMessages({
  ref: adoptionInsightsTranslationRef,
  full: true,
  messages: {
    'activeUsers.averagePrefix':
      'Durchschnittliche max. Anzahl aktiver Benutzer:',
    'activeUsers.averageSuffix': ' für diesen Zeitraum.',
    'activeUsers.averageText': '{{count}} pro {{period}}',
    'activeUsers.day': 'Tag',
    'activeUsers.hour': 'Stunde',
    'activeUsers.legend.newUsers': 'Neue Benutzer',
    'activeUsers.legend.returningUsers': 'Wiederkehrende Benutzer',
    'activeUsers.month': 'Monat',
    'activeUsers.title': 'Aktive Benutzer',
    'activeUsers.week': 'Woche',
    'catalogEntities.allTitle': 'Alle Katalog-Entitys',
    'catalogEntities.title': 'Häufigste Katalog-Entitys',
    'catalogEntities.topNTitle': 'Häufigste {{count}} Katalog-Entitys',
    'common.csvFilename': 'active_users',
    'common.downloading': 'Download...',
    'common.exportCSV': 'CSV exportieren',
    'common.filteredBy': 'gefiltert nach',
    'common.invalidDateFormat': 'Ungültiges Datumsformat',
    'common.loading': 'Ladevorgang',
    'common.noResults': 'Für diesen Zeitraum wurden keine Ergebnisse gefunden.',
    'common.numberOfSearches': 'Anzahl der Suchanfragen',
    'common.readMore': 'Weitere Informationen',
    'common.today': 'Heute',
    'common.yesterday': 'Gestern',
    'filter.all': 'Alle',
    'filter.selectKind': 'Art auswählen',
    'header.dateRange.cancel': 'Abbrechen',
    'header.dateRange.dateRange': 'Datumsbereich...',
    'header.dateRange.defaultLabel': 'Letzte 28 Tage',
    'header.dateRange.endDate': 'Enddatum',
    'header.dateRange.last28Days': 'Letzte 28 Tage',
    'header.dateRange.lastMonth': 'Letzten Monat',
    'header.dateRange.lastWeek': 'Letzte Woche',
    'header.dateRange.lastYear': 'Letztes Jahr',
    'header.dateRange.ok': 'OK',
    'header.dateRange.startDate': 'Startdatum',
    'header.dateRange.title': 'Datumsbereich',
    'header.dateRange.today': 'Heute',
    'header.title': 'Adoption Insights',
    'homepage.topCatalogEntities.empty':
      'Noch keine Katalogentitäts-Nutzungsdaten',
    'homepage.topCatalogEntities.emptyDescription':
      'Sobald Katalogentitäten in Ihrer Organisation angesehen werden, erscheinen die beliebtesten hier.',
    'homepage.topCatalogEntities.error':
      'Katalogentitätsdaten konnten nicht geladen werden',
    'homepage.topCatalogEntities.errorDescription':
      'Beim Laden der Katalogentitätsnutzung ist etwas schiefgelaufen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    'homepage.topCatalogEntities.permissionDenied':
      'Sie haben keine Berechtigung, Adoption-Insights-Daten anzuzeigen.',
    'homepage.topCatalogEntities.title': 'Top-Katalogentitäten',
    'homepage.topCatalogEntities.trendTooltip':
      'Trend berechnet auf Basis der letzten 28 Tage',
    'homepage.topCatalogEntities.views': 'Aufrufe',
    'homepage.topPlugins.empty': 'Noch keine Plugin-Nutzungsdaten',
    'homepage.topPlugins.emptyDescription':
      'Sobald Plugins in Ihrer Organisation verwendet werden, erscheinen die beliebtesten hier.',
    'homepage.topPlugins.error': 'Plugin-Daten konnten nicht geladen werden',
    'homepage.topPlugins.errorDescription':
      'Beim Laden der Plugin-Nutzung ist etwas schiefgelaufen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    'homepage.topPlugins.permissionDenied':
      'Sie haben keine Berechtigung, Adoption-Insights-Daten anzuzeigen.',
    'homepage.topPlugins.title': 'Top-Plugins',
    'homepage.topPlugins.trendTooltip':
      'Trend berechnet auf Basis der letzten 28 Tage',
    'homepage.noChange': 'Keine Änderung',
    'homepage.topPlugins.visits': 'Besuche',
    'homepage.topTemplates.empty': 'Noch keine Vorlagen-Nutzungsdaten',
    'homepage.topTemplates.emptyDescription':
      'Sobald Softwarevorlagen in Ihrer Organisation verwendet werden, erscheinen die beliebtesten hier. Dies ist die organisationsweite Nutzung, nicht Ihr persönlicher Verlauf.',
    'homepage.topTemplates.error':
      'Vorlagen-Daten konnten nicht geladen werden',
    'homepage.topTemplates.errorDescription':
      'Beim Laden der Vorlagen-Nutzung ist etwas schiefgelaufen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    'homepage.topTemplates.permissionDenied':
      'Sie haben keine Berechtigung, Adoption-Insights-Daten anzuzeigen.',
    'homepage.topTemplates.title': 'Top-Vorlagen',
    'homepage.topTemplates.trendTooltip':
      'Trend berechnet auf Basis der letzten 28 Tage',
    'homepage.topTemplates.uses': 'Verwendungen',
    'homepage.topTechDocs.empty': 'Noch keine TechDocs-Nutzungsdaten',
    'homepage.topTechDocs.emptyDescription':
      'Sobald TechDocs in Ihrer Organisation angesehen werden, erscheinen die beliebtesten hier. Dies ist die organisationsweite Nutzung, nicht Ihr persönlicher Verlauf.',
    'homepage.topTechDocs.error': 'TechDocs-Daten konnten nicht geladen werden',
    'homepage.topTechDocs.errorDescription':
      'Beim Laden der TechDocs-Nutzung ist etwas schiefgelaufen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    'homepage.topTechDocs.permissionDenied':
      'Sie haben keine Berechtigung, Adoption-Insights-Daten anzuzeigen.',
    'homepage.topTechDocs.title': 'Top-TechDocs',
    'homepage.topTechDocs.trendTooltip':
      'Trend berechnet auf Basis der letzten 28 Tage',
    'homepage.topTechDocs.views': 'Aufrufe',
    'page.title': 'Adoption Insights',
    'permission.description':
      'Um das Plugin „Adoption Insights“ anzuzeigen, wenden Sie sich an den Administrator, um die Berechtigung „adoption-insights.events.read“ zu erhalten.',
    'permission.title': 'Fehlende Berechtigungen',
    'plugins.allTitle': 'Alle Plugins',
    'plugins.title': 'Häufigste Plugins',
    'plugins.topNTitle': 'Häufigste {{count}} Plugins',
    'searches.averagePrefix': 'Durchschn. Anzahl Suchanfragen:',
    'searches.averageSuffix': ' für diesen Zeitraum.',
    'searches.averageText': '{{count}} pro {{period}}',
    'searches.day': 'Tag',
    'searches.hour': 'Stunde',
    'searches.month': 'Monat',
    'searches.title': 'Häufigste-Suchanfragen',
    'searches.totalCount': '{{count}} Suchanfragen',
    'searches.week': 'Woche',
    'table.headers.entity': 'Entity',
    'table.headers.executions': 'Ausführungen',
    'table.headers.kind': 'Art',
    'table.headers.lastUsed': 'Zuletzt verwendet',
    'table.headers.name': 'Name',
    'table.headers.totalEstimatedTimeSaved': 'Gesamt geschätzte Zeit gespart',
    'table.headers.trend': 'Trend',
    'table.headers.views': 'Ansichten',
    'table.timeSaved.day_one': '{{count}} Tag',
    'table.timeSaved.day_other': '{{count}} Tage',
    'table.timeSaved.hour_one': '{{count}} Stunde',
    'table.timeSaved.hour_other': '{{count}} Stunden',
    'table.timeSaved.minute_one': '{{count}} Minute',
    'table.timeSaved.minute_other': '{{count}} Minuten',
    'table.pagination.topN': 'Häufigste {{count}}',
    'techDocs.allTitle': 'Alle TechDocs',
    'techDocs.title': 'Häufigste TechDocs',
    'techDocs.topNTitle': 'Häufigste {{count}} TechDocs',
    'templates.allTitle': 'Alle Vorlagen',
    'templates.title': 'Häufigste Vorlagen',
    'templates.topNTitle': 'Häufigste {{count}} Vorlagen',
    'users.haveLoggedIn': 'haben sich angemeldet',
    'users.licensed': 'Lizenziert',
    'users.licensedNotLoggedIn': 'Lizenziert (nicht angemeldet)',
    'users.loggedInUsers': 'Angemeldete Benutzer',
    'users.ofTotal': 'von {{total}}',
    'users.title': 'Gesamtzahl der Benutzer',
    'users.tooltip':
      'Legen Sie die Anzahl der lizenzierten Benutzer in der Datei „app-config.yaml“ fest.',
  },
});

export default adoptionInsightsTranslationDe;
