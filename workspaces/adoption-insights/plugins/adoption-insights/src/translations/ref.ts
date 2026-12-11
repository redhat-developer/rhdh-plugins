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

import { createTranslationRef } from '@backstage/core-plugin-api/alpha';

/**
 * Messages object containing all English translations.
 * This is our single source of truth for translations.
 * @alpha
 */
export const adoptionInsightsMessages = {
  page: {
    title: 'Adoption Insights',
  },
  header: {
    title: 'Adoption Insights',
    dateRange: {
      today: 'Today',
      lastWeek: 'Last week',
      lastMonth: 'Last month',
      last28Days: 'Last 28 days',
      lastYear: 'Last year',
      dateRange: 'Date range...',
      cancel: 'Cancel',
      ok: 'OK',
      defaultLabel: 'Last 28 days',
      title: 'Date range',
      startDate: 'Start date',
      endDate: 'End date',
    },
  },
  activeUsers: {
    title: 'Active users',
    averagePrefix: 'Average peak active user count was',
    averageText: '{{count}} per {{period}}',
    averageSuffix: ' for this period.',
    hour: 'hour',
    day: 'day',
    week: 'week',
    month: 'month',
    legend: {
      newUsers: 'New users',
      returningUsers: 'Returning users',
    },
  },
  templates: {
    title: 'Top templates',
    topNTitle: 'Top {{count}} templates',
    allTitle: 'All templates',
  },
  catalogEntities: {
    title: 'Top catalog entities',
    topNTitle: 'Top {{count}} catalog entities',
    allTitle: 'All catalog entities',
  },
  plugins: {
    title: 'Top plugins',
    topNTitle: 'Top {{count}} plugins',
    allTitle: 'All plugins',
  },
  techDocs: {
    title: 'Top TechDocs',
    topNTitle: 'Top {{count}} TechDocs',
    allTitle: 'All TechDocs',
  },
  searches: {
    title: 'Top searches',
    totalCount: '{{count}} searches',
    averagePrefix: 'Average search count was',
    averageText: '{{count}} per {{period}}',
    averageSuffix: ' for this period.',
    hour: 'hour',
    day: 'day',
    week: 'week',
    month: 'month',
  },
  users: {
    title: 'Total number of users',
    haveLoggedIn: 'have logged in',
    loggedInUsers: 'Logged-in users',
    licensed: 'Licensed',
    licensedNotLoggedIn: 'Licensed (not logged in)',
    ofTotal: 'of {{total}}',
    tooltip: 'Set the number of licensed users in the app-config.yaml',
  },
  table: {
    headers: {
      name: 'Name',
      kind: 'Kind',
      lastUsed: 'Last used',
      views: 'Views',
      executions: 'Executions',
      trend: 'Trend',
      entity: 'Entity',
      totalEstimatedTimeSaved: 'Total Est. Time Saved',
    },
    timeSaved: {
      minute_one: '{{count}} minute',
      minute_other: '{{count}} minutes',
      hour_one: '{{count}} hour',
      hour_other: '{{count}} hours',
      day_one: '{{count}} day',
      day_other: '{{count}} days',
    },
    pagination: {
      topN: 'Top {{count}}',
    },
  },
  filter: {
    all: 'All',
    selectKind: 'Select kind',
  },
  common: {
    noResults: 'No results for this date range.',
    readMore: 'Read more',
    exportCSV: 'Export CSV',
    downloading: 'Downloading...',
    today: 'Today',
    yesterday: 'Yesterday',
    numberOfSearches: 'Number of searches',
    filteredBy: 'filtered by',
    invalidDateFormat: 'Invalid date format',
    csvFilename: 'active_users',
    loading: 'Loading',
  },
  permission: {
    title: 'Missing permissions',
    description:
      'To view "Adoption Insights" plugin, contact your administrator to give the adoption-insights.events.read permissions.',
  },
  homepage: {
    noChange: 'No change',
    topCatalogEntities: {
      title: 'Top catalog entities',
      empty: 'No catalog entity usage data yet',
      emptyDescription:
        'Once catalog entities are viewed in your organization, the most popular ones will appear here.',
      error: "Couldn't load catalog entity data",
      errorDescription:
        'Something went wrong while loading catalog entity usage. Check your connection and try again.',
      permissionDenied:
        'You do not have permission to view adoption insights data.',
      trendTooltip: 'Trend calculated based on the last 28 days',
      views: 'views',
    },
    topPlugins: {
      title: 'Top Plugins',
      empty: 'No plugin usage data yet',
      emptyDescription:
        'Once plugins are used in your organization, the most popular ones will appear here.',
      error: "Couldn't load plugin data",
      errorDescription:
        'Something went wrong while loading plugin usage. Check your connection and try again.',
      permissionDenied:
        'You do not have permission to view adoption insights data.',
      trendTooltip: 'Trend calculated based on the last 28 days',
      visits: 'visits',
    },
    topTemplates: {
      title: 'Top templates',
      empty: 'No template usage data yet',
      emptyDescription:
        'Once software templates are used in your organization, the most popular ones will appear here. This is org-wide usage, not your personal history.',
      error: "Couldn't load template data",
      errorDescription:
        'Something went wrong while loading template usage. Check your connection and try again.',
      permissionDenied:
        'You do not have permission to view adoption insights data.',
      trendTooltip: 'Trend calculated based on the last 28 days',
      uses: 'uses',
    },
    topTechDocs: {
      title: 'Top TechDocs',
      empty: 'No TechDocs usage data yet',
      emptyDescription:
        'Once TechDocs are viewed in your organization, the most popular ones will appear here. This is org-wide usage, not your personal history.',
      error: "Couldn't load TechDocs data",
      errorDescription:
        'Something went wrong while loading TechDocs usage. Check your connection and try again.',
      permissionDenied:
        'You do not have permission to view adoption insights data.',
      trendTooltip: 'Trend calculated based on the last 28 days',
      views: 'views',
    },
  },
};

/**
 * Reference translation for Adoption Insights.
 * Defines all the translation keys used in the plugin.
 * @alpha
 */
export const adoptionInsightsTranslationRef = createTranslationRef({
  id: 'plugin.adoption-insights',
  messages: adoptionInsightsMessages,
});
