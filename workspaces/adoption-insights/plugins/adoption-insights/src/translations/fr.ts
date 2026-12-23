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
 * fr translation for plugin.adoption-insights.
 * @alpha
 */
const adoptionInsightsTranslationFr = createTranslationMessages({
  ref: adoptionInsightsTranslationRef,
  full: true,
  messages: {
    'activeUsers.averagePrefix':
      "Le nombre moyen maximal d'utilisateurs actifs était de",
    'activeUsers.averageSuffix': ' pour cette période.',
    'activeUsers.averageText': '{{count}} par {{period}}',
    'activeUsers.day': 'derniers jours',
    'activeUsers.hour': 'heure',
    'activeUsers.legend.newUsers': 'Nouveaux utilisateurs',
    'activeUsers.legend.returningUsers': 'Utilisateurs de retour',
    'activeUsers.month': 'mois',
    'activeUsers.title': 'Utilisateurs actifs',
    'activeUsers.week': '1 semaine',
    'catalogEntities.allTitle': 'Toutes les entités du catalogue',
    'catalogEntities.title': 'Entités principales du catalogue',
    'catalogEntities.topNTitle': 'Entités de catalogue principales {{count}}',
    'common.csvFilename': 'Utilisateurs actifs',
    'common.downloading': 'Téléchargement',
    'common.exportCSV': 'Exporter au format CSV',
    'common.filteredBy': 'filtré par',
    'common.invalidDateFormat': 'Format de date invalide',
    'common.loading': 'Chargement',
    'common.noResults': 'Aucun résultat pour cette période.',
    'common.numberOfSearches': 'Nombre de recherches',
    'common.readMore': 'En savoir plus',
    'common.today': "Aujourd'hui",
    'common.yesterday': 'Hier',
    'filter.all': 'Tous',
    'filter.selectKind': 'Sélectionnez le type',
    'header.dateRange.cancel': 'Annuler',
    'header.dateRange.dateRange': 'Période couverte',
    'header.dateRange.defaultLabel': 'Les 28 derniers jours',
    'header.dateRange.endDate': 'Date de fin',
    'header.dateRange.last28Days': 'Les 28 derniers jours',
    'header.dateRange.lastMonth': 'Mois dernier',
    'header.dateRange.lastWeek': 'La semaine dernière',
    'header.dateRange.lastYear': "L'année dernière",
    'header.dateRange.ok': 'OK',
    'header.dateRange.startDate': 'Date de début',
    'header.dateRange.title': 'Période couverte',
    'header.dateRange.today': "Aujourd'hui",
    'header.title': "Perspectives sur l'adoption",
    'homepage.topCatalogEntities.empty':
      "Pas encore de données d'utilisation des entités du catalogue",
    'homepage.topCatalogEntities.emptyDescription':
      'Une fois les entités du catalogue consultées dans votre organisation, les plus populaires apparaîtront ici.',
    'homepage.topCatalogEntities.error':
      'Impossible de charger les données des entités du catalogue',
    'homepage.topCatalogEntities.errorDescription':
      "Un problème est survenu lors du chargement de l'utilisation des entités du catalogue. Vérifiez votre connexion et réessayez.",
    'homepage.topCatalogEntities.permissionDenied':
      "Vous n'avez pas l'autorisation de consulter les données Adoption Insights.",
    'homepage.topCatalogEntities.title':
      'Entités de catalogue les plus consultées',
    'homepage.topCatalogEntities.trendTooltip':
      'Tendance calculée sur les 28 derniers jours',
    'homepage.topCatalogEntities.views': 'vues',
    'homepage.topPlugins.empty':
      "Pas encore de données d'utilisation des plugins",
    'homepage.topPlugins.emptyDescription':
      'Une fois les plugins utilisés dans votre organisation, les plus populaires apparaîtront ici.',
    'homepage.topPlugins.error':
      'Impossible de charger les données des plugins',
    'homepage.topPlugins.errorDescription':
      "Un problème est survenu lors du chargement de l'utilisation des plugins. Vérifiez votre connexion et réessayez.",
    'homepage.topPlugins.permissionDenied':
      "Vous n'avez pas l'autorisation de consulter les données Adoption Insights.",
    'homepage.topPlugins.title': 'Plugins les plus utilisés',
    'homepage.topPlugins.trendTooltip':
      'Tendance calculée sur les 28 derniers jours',
    'homepage.noChange': 'Aucun changement',
    'homepage.topPlugins.visits': 'visites',
    'homepage.topTemplates.empty':
      "Pas encore de données d'utilisation des modèles",
    'homepage.topTemplates.emptyDescription':
      "Une fois les modèles logiciels utilisés dans votre organisation, les plus populaires apparaîtront ici. Il s'agit de l'utilisation à l'échelle de l'organisation, et non de votre historique personnel.",
    'homepage.topTemplates.error':
      'Impossible de charger les données des modèles',
    'homepage.topTemplates.errorDescription':
      "Un problème est survenu lors du chargement de l'utilisation des modèles. Vérifiez votre connexion et réessayez.",
    'homepage.topTemplates.permissionDenied':
      "Vous n'avez pas l'autorisation de consulter les données Adoption Insights.",
    'homepage.topTemplates.title': 'Modèles les plus utilisés',
    'homepage.topTemplates.trendTooltip':
      'Tendance calculée sur les 28 derniers jours',
    'homepage.topTemplates.uses': 'utilisations',
    'homepage.topTechDocs.empty':
      "Pas encore de données d'utilisation des TechDocs",
    'homepage.topTechDocs.emptyDescription':
      "Une fois les TechDocs consultés dans votre organisation, les plus populaires apparaîtront ici. Il s'agit de l'utilisation à l'échelle de l'organisation, et non de votre historique personnel.",
    'homepage.topTechDocs.error': 'Impossible de charger les données TechDocs',
    'homepage.topTechDocs.errorDescription':
      "Un problème est survenu lors du chargement de l'utilisation des TechDocs. Vérifiez votre connexion et réessayez.",
    'homepage.topTechDocs.permissionDenied':
      "Vous n'avez pas l'autorisation de consulter les données Adoption Insights.",
    'homepage.topTechDocs.title': 'TechDocs les plus consultés',
    'homepage.topTechDocs.trendTooltip':
      'Tendance calculée sur les 28 derniers jours',
    'homepage.topTechDocs.views': 'vues',
    'page.title': "Perspectives sur l'adoption",
    'permission.description':
      "Pour consulter le plugin « Adoption Insights », contactez votre administrateur afin qu'il lui accorde les autorisations adoption-insights.events.read.",
    'permission.title': 'Autorisations manquantes',
    'plugins.allTitle': 'Tous les plugins',
    'plugins.title': 'Meilleurs plugins',
    'plugins.topNTitle': 'Meilleurs plugins {{count}}',
    'searches.averagePrefix': 'Le nombre moyen de recherches était',
    'searches.averageSuffix': ' pour cette période.',
    'searches.averageText': '{{count}} par {{period}}',
    'searches.day': 'derniers jours',
    'searches.hour': 'heure',
    'searches.month': 'mois',
    'searches.title': 'Recherches les plus populaires',
    'searches.totalCount': '{{count}} recherches',
    'searches.week': '1 semaine',
    'table.headers.entity': 'Entité',
    'table.headers.executions': 'Exécutions',
    'table.headers.kind': 'Type',
    'table.headers.lastUsed': 'Dernière utilisation',
    'table.headers.name': 'Nom',
    'table.headers.totalEstimatedTimeSaved': 'Temps estimé économisé',
    'table.headers.trend': "S'orienter",
    'table.headers.views': 'Vues',
    'table.timeSaved.day_one': '{{count}} jour',
    'table.timeSaved.day_other': '{{count}} jours',
    'table.timeSaved.hour_one': '{{count}} heure',
    'table.timeSaved.hour_other': '{{count}} heures',
    'table.timeSaved.minute_one': '{{count}} minute',
    'table.timeSaved.minute_other': '{{count}} minutes',
    'table.pagination.topN': 'Top {{count}}',
    'techDocs.allTitle': 'Tous les documents techniques',
    'techDocs.title': 'Meilleurs documents techniques',
    'techDocs.topNTitle': 'Top {{count}} TechDocs',
    'templates.allTitle': 'Tous les modèles',
    'templates.title': 'Meilleurs modèles',
    'templates.topNTitle': 'Meilleurs modèles {{count}}',
    'users.haveLoggedIn': 'vous êtes connecté',
    'users.licensed': 'Autorisé',
    'users.licensedNotLoggedIn': 'Autorisé (non connecté)',
    'users.loggedInUsers': 'Utilisateurs connectés',
    'users.ofTotal': 'de {{total}}',
    'users.title': "Nombre total d'utilisateurs",
    'users.tooltip':
      "Définissez le nombre d'utilisateurs sous licence dans le fichier app-config.yaml.",
  },
});

export default adoptionInsightsTranslationFr;
