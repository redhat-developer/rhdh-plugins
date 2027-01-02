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

import { test, expect, Page, Locator } from '@playwright/test';
import {
  mockJiraAggregationResponse,
  mockGitHubAggregationResponse,
  mockScorecardEntitiesDrillDown,
  mockScorecardEntitiesDrillDownWithSort,
  mockJiraDrillDownMissingPermission,
  mockGitHubDrillDownMissingPermission,
  mockMetricsApi,
  mockApiResponse,
  mockSonarqubeScorecardResponse,
  mockCodeCoverageScorecardResponse,
} from './utils/apiUtils';
import { CatalogPage } from './pages/CatalogPage';
import { ScorecardPage } from './pages/ScorecardPage';
import { HomePage } from './pages/HomePage';
import { ScorecardDrillDownPage } from './pages/ScorecardDrillDownPage';
import {
  customScorecardResponse,
  emptyScorecardResponse,
  unavailableMetricResponse,
  invalidThresholdResponse,
  githubAggregatedResponse,
  emptyGithubAggregatedResponse,
  jiraAggregatedResponse,
  jiraPartiallyAggregatedResponse,
  emptyJiraAggregatedResponse,
  openPrsWeightedAggregatedResponse,
  emptyOpenPrsWeightedAggregatedResponse,
  openPrsWeightedKpiMetadataResponse,
  openPrsWeightedUnsupportedAggregationResponse,
  notAllowedAggregationErrorBody,
  githubEntitiesDrillDownResponse,
  githubEntitiesDrillDownNoDataResponse,
  githubEntitiesDrillDownWithUnavailableRowsResponse,
  githubMetricMetadataResponse,
  jiraEntitiesDrillDownResponse,
  jiraEntitiesDrillDownNoDataResponse,
  jiraEntitiesDrillDownWithCalculationErrorsResponse,
  jiraMetricMetadataResponse,
  sonarqubeScorecardResponse,
  sonarqubeFailedQualityGateResponse,
  fileCheckScorecardResponse,
  codeCoverageScorecardResponse,
  githubCustomAggregatedResponse,
  gitHubPartiallyAggregatedResponse,
  gitHubWeightedPartiallyAggregatedResponse,
  licenseFileExistsAggregatedResponse,
  licenseFileExistsEntitiesDrillDownResponse,
  githubEntitiesDrillDownWithCalculationErrorsResponse,
  weightedKpiEntitiesDrillDownResponse,
} from './utils/scorecardResponseUtils';
import {
  totalOpenBugsAggregatedResponse,
  totalOpenBugsPartiallyAggregatedResponse,
  avgOpenPrsAggregatedResponse,
  avgOpenPrsPartiallyAggregatedResponse,
  entitiesWithOpenPrsAggregatedResponse,
  entitiesWithOpenPrsPartiallyAggregatedResponse,
  maxOpenPrsAggregatedResponse,
  maxOpenPrsPartiallyAggregatedResponse,
  minOpenPrsAggregatedResponse,
  minOpenPrsPartiallyAggregatedResponse,
} from './utils/scalarAggregationTypeResponses';
import {
  ScorecardMessages,
  evaluateMessage,
  formatLastUpdatedDate,
  getTranslations,
  getEntityCount,
  getWeightedStatusScoreCardSnapshot,
  getTableFooterSnapshot,
  getEntitiesTableFooterRowsLabel,
} from './utils/translationUtils';
import {
  mockAllDefaultHomepageAggregationsSuccess,
  mockHomepageAggregationsPermissionDenied,
} from './utils/mockHomepageAggregations';
import {
  addAggregatedScorecardWidgets,
  setupHomepageAggregationCard,
  setupHomepageAllCardsNoData,
} from './utils/homepageWidgetUtils';
import {
  expectWeightedStatusScoreCardCenterPercent,
  verifyWeightedStatusScoreDonutCenterTooltip,
  verifyWeightedStatusScoreCenterTooltipBreakdownRows,
} from './utils/weightedStatusScoreCardAssertions';
import { runAccessibilityTests } from './utils/accessibility';
import { ScorecardRoutes } from './constants/routes';
import {
  AGGREGATED_CARDS_METADATA,
  AGGREGATED_CARDS_METRIC_IDS,
} from './constants/aggregations';
import { SCALAR_AGGREGATED_CARDS_METADATA } from './constants/scalarAggregations';
import { registerScalarAggregationKpiTests } from './utils/registerScalarAggregationKpiTests';
import { registerStatusGroupedAggregationKpiTests } from './utils/registerStatusGroupedAggregationKpiTests';
import { installWebpackDevOverlayGuards } from './utils/devOverlays';

test.describe('Scorecard Plugin Tests', () => {
  let page: Page;
  let catalogPage: CatalogPage;
  let scorecardPage: ScorecardPage;
  let homePage: HomePage;
  let scorecardDrillDownPage: ScorecardDrillDownPage;
  let translations: ScorecardMessages;
  let currentLocale: string;

  test.beforeAll(async ({ browser }, testInfo) => {
    const locale = (testInfo.project.use.locale as string | undefined) ?? 'en';
    const context = await browser.newContext({ locale });
    await context.addInitScript(installWebpackDevOverlayGuards);
    page = await context.newPage();
    currentLocale = await page.evaluate(() => globalThis.navigator.language);
    translations = getTranslations(currentLocale);

    catalogPage = new CatalogPage(page);
    scorecardPage = new ScorecardPage(page, translations);
    homePage = new HomePage(page, translations, currentLocale);
    scorecardDrillDownPage = new ScorecardDrillDownPage(page, translations);

    await catalogPage.loginAndSetLocale(currentLocale);
  });

  test.afterAll(async () => {
    await page?.context()?.close();
  });

  test.describe('Entity Scorecards', () => {
    test('Verify permission required state', async ({ browser }, testInfo) => {
      await mockApiResponse(
        page,
        ScorecardRoutes.SCORECARD_API_ROUTE,
        notAllowedAggregationErrorBody,
        403,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('Red Hat Developer Hub');
      await page.getByText('Scorecard', { exact: true }).click();

      await expect(
        page.getByText(translations.permissionRequired.title),
      ).toBeVisible({ timeout: 10000 });
      await expect(
        page.getByText(
          evaluateMessage(
            translations.permissionRequired.description,
            'scorecard.metric.read',
          ),
        ),
      ).toBeVisible();

      await runAccessibilityTests(page, testInfo);
    });

    test('Verify metrics display correctly', async ({ browser }, testInfo) => {
      await mockApiResponse(
        page,
        ScorecardRoutes.SCORECARD_API_ROUTE,
        customScorecardResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('Red Hat Developer Hub');
      await scorecardPage.openTab();
      await scorecardPage.verifyScorecardValues({
        [translations.metric['github.openPRs'].title]: '9',
        [translations.metric['jira.openIssues'].title]: '8',
      });

      for (const metric of scorecardPage.scorecardMetrics) {
        await scorecardPage.validateScorecardAriaFor(metric);
      }

      await runAccessibilityTests(page, testInfo);
    });

    test('Verify empty state when no metrics available', async ({
      browser,
    }, testInfo) => {
      await mockApiResponse(
        page,
        ScorecardRoutes.SCORECARD_API_ROUTE,
        emptyScorecardResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('Red Hat Developer Hub');
      await scorecardPage.openTab();

      await scorecardPage.expectEmptyState();

      await runAccessibilityTests(page, testInfo);
    });

    test('Verify error state for unavailable metric data', async ({
      browser,
    }, testInfo) => {
      await mockApiResponse(
        page,
        ScorecardRoutes.SCORECARD_API_ROUTE,
        unavailableMetricResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('Red Hat Developer Hub');
      await scorecardPage.openTab();

      const jiraMetric = scorecardPage.scorecardMetrics[1];
      const githubMetric = scorecardPage.scorecardMetrics[0];

      const isJiraVisible = await scorecardPage.isScorecardVisible(
        jiraMetric.title,
      );
      expect(isJiraVisible).toBe(true);

      const isGithubVisible = await scorecardPage.isScorecardVisible(
        githubMetric.title,
      );
      expect(isGithubVisible).toBe(true);

      const errorLocator = page.getByText(
        translations.errors.metricDataUnavailable,
      );
      await expect(errorLocator).toBeVisible();
      await scorecardPage.validateScorecardAriaFor(jiraMetric);

      await runAccessibilityTests(page, testInfo);
    });

    test('Verify error state for invalid threshold configuration', async ({
      browser,
    }, testInfo) => {
      await mockApiResponse(
        page,
        ScorecardRoutes.SCORECARD_API_ROUTE,
        invalidThresholdResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('Red Hat Developer Hub');
      await scorecardPage.openTab();

      const githubMetric = scorecardPage.scorecardMetrics[0];
      const jiraMetric = scorecardPage.scorecardMetrics[1];

      const isGithubVisible = await scorecardPage.isScorecardVisible(
        githubMetric.title,
      );
      expect(isGithubVisible).toBe(true);

      const isJiraVisible = await scorecardPage.isScorecardVisible(
        jiraMetric.title,
      );
      expect(isJiraVisible).toBe(true);

      const errorLocator = page.getByText(
        translations.errors.invalidThresholds,
      );
      await expect(errorLocator).toBeVisible();
      await scorecardPage.validateScorecardAriaFor(jiraMetric);

      await runAccessibilityTests(page, testInfo);
    });

    test('Verify file check metrics display correctly', async ({
      browser,
    }, testInfo) => {
      await mockApiResponse(
        page,
        ScorecardRoutes.SCORECARD_API_ROUTE,
        fileCheckScorecardResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('Red Hat Developer Hub');
      await scorecardPage.openTab();

      const existLabel = translations.thresholds.exist ?? 'Exist';
      const missingLabel = translations.thresholds.missing ?? 'Missing';

      const readmeTitle = evaluateMessage(
        translations.metric.filecheck.title,
        'readme',
      );
      const readmeDescription = evaluateMessage(
        translations.metric.filecheck.description,
        'readme',
      );

      const readmeCard = page
        .locator('[role="article"]')
        .filter({ hasText: readmeTitle })
        .first();
      await expect(readmeCard).toBeVisible();
      await expect(readmeCard.getByText(readmeDescription)).toBeVisible();
      await expect(
        readmeCard.getByText(existLabel, { exact: true }),
      ).toBeVisible();
      await expect(
        readmeCard.getByText(missingLabel, { exact: true }),
      ).toBeVisible();

      const codeownersTitle = evaluateMessage(
        translations.metric.filecheck.title,
        'codeowners',
      );
      const codeownersDescription = evaluateMessage(
        translations.metric.filecheck.description,
        'codeowners',
      );

      const codeownersCard = page
        .locator('[role="article"]')
        .filter({ hasText: codeownersTitle })
        .first();
      await expect(codeownersCard).toBeVisible();
      await expect(
        codeownersCard.getByText(codeownersDescription),
      ).toBeVisible();
      await expect(
        codeownersCard.getByText(existLabel, { exact: true }),
      ).toBeVisible();
      await expect(
        codeownersCard.getByText(missingLabel, { exact: true }),
      ).toBeVisible();

      await runAccessibilityTests(page, testInfo);
    });
  });

  test.describe('Code Coverage Entity Scorecards', () => {
    test('Verify all code coverage metrics display correctly', async ({}, testInfo) => {
      await mockCodeCoverageScorecardResponse(
        page,
        codeCoverageScorecardResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('code-coverage-scorecard-only');
      await page.getByText('Scorecard', { exact: true }).click();

      const expectedTitles = [
        'Code coverage (Lines)',
        'Code coverage - Tracked lines of code',
        'Code coverage - Covered lines of code',
        'Code coverage - Missed lines of code',
        'Code coverage (Branches)',
        'Code coverage - Tracked branches',
        'Code coverage - Covered branches',
        'Code coverage - Missed branches',
      ];

      for (const title of expectedTitles) {
        await expect(
          page.getByText(title, { exact: true }).first(),
        ).toBeVisible({ timeout: 10000 });
      }

      await runAccessibilityTests(page, testInfo);
    });

    test('Verify code coverage metric values', async () => {
      await mockCodeCoverageScorecardResponse(
        page,
        codeCoverageScorecardResponse,
      );

      await catalogPage.openCatalog();
      await catalogPage.openComponent('code-coverage-scorecard-only');
      await page.getByText('Scorecard', { exact: true }).click();

      await expect(
        page.getByText('Code coverage (Lines)', { exact: true }),
      ).toBeVisible({ timeout: 10000 });

      const expectedValues: Record<string, string> = {
        'Code coverage (Lines)': '80',
        'Code coverage - Tracked lines of code': '200',
        'Code coverage - Covered lines of code': '160',
        'Code coverage - Missed lines of code': '40',
        'Code coverage (Branches)': '70',
        'Code coverage - Tracked branches': '50',
        'Code coverage - Covered branches': '35',
        'Code coverage - Missed branches': '15',
      };

      for (const [title, value] of Object.entries(expectedValues)) {
        const card = page
          .locator('[role="article"]')
          .filter({ hasText: title })
          .first();
        await expect(card).toContainText(value);
      }
    });

    test('Verify empty state for code-coverage entity with no metrics', async () => {
      await mockCodeCoverageScorecardResponse(page, emptyScorecardResponse);

      await catalogPage.openCatalog();
      await catalogPage.openComponent('code-coverage-scorecard-only');
      await page.getByText('Scorecard', { exact: true }).click();

      await expect(page.getByText(translations.emptyState.title)).toBeVisible();
    });
  });

  test.describe('Homepage aggregated scorecards', () => {
    test('Verify missing permission on all default homepage scorecard widgets', async () => {
      await mockHomepageAggregationsPermissionDenied(page);
      await addAggregatedScorecardWidgets(homePage);

      const entityCount = getEntityCount(translations, currentLocale, '0');

      const instanceIds = Object.values(AGGREGATED_CARDS_METRIC_IDS);

      for (const instanceId of instanceIds) {
        await expect(homePage.getCard(instanceId)).toContainText(entityCount);
        await expect(homePage.getCard(instanceId)).toContainText(
          translations.errors.missingPermission,
        );
        await homePage.expectCardHasMissingPermission(instanceId);
      }
    });

    test('Verify empty aggregated response shows no data on all default homepage scorecard widgets', async () => {
      await setupHomepageAllCardsNoData(page, homePage);

      for (const instanceId of Object.values(AGGREGATED_CARDS_METRIC_IDS)) {
        await homePage.expectCardHasNoDataFound(instanceId);
      }
    });

    test('Manage scorecards on Home page', async () => {
      await mockAllDefaultHomepageAggregationsSuccess(page);

      await homePage.navigateToHome();
      await homePage.enterEditMode();
      await homePage.clearAllCards();
      await homePage.addCard('Onboarding section');
      await homePage.saveChanges();

      for (const instanceId of Object.values(AGGREGATED_CARDS_METRIC_IDS)) {
        await homePage.expectCardNotVisible(instanceId);
      }

      await addAggregatedScorecardWidgets(homePage);

      for (const instanceId of Object.values(AGGREGATED_CARDS_METRIC_IDS)) {
        await homePage.expectCardVisible(instanceId);
      }
    });

    test.describe('Filecheck homepage KPI - licenseFileExistsKpi', () => {
      let card: Locator;
      const aggregationMetadata =
        AGGREGATED_CARDS_METADATA.licenseFileExistsKpi;
      const aggregatedResponse = licenseFileExistsAggregatedResponse;

      test.beforeAll(async () => {
        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.LICENSE_FILE_EXISTS_KPI_AGGREGATION_ROUTE,
          response: aggregatedResponse,
        });
        await mockScorecardEntitiesDrillDown(
          page,
          licenseFileExistsEntitiesDrillDownResponse,
          'filecheck.license',
        );
        card = homePage.getCard(aggregationMetadata.id);
      });

      test('Verify title and description', async () => {
        await expect(card).toBeVisible();
        await expect(card).toContainText(aggregatedResponse.metadata.title);
        await expect(card).toContainText(
          aggregatedResponse.metadata.description,
        );
      });

      test('Verify exist and missing threshold buckets', async ({}, testInfo) => {
        const existLabel = translations.thresholds.exist ?? 'Exist';
        const missingLabel = translations.thresholds.missing ?? 'Missing';
        await expect(card.getByText(existLabel, { exact: true })).toBeVisible();
        await expect(
          card.getByText(missingLabel, { exact: true }),
        ).toBeVisible();

        await runAccessibilityTests(page, testInfo);
      });

      test('Verify drill-down link', async () => {
        await homePage.clickDrillDownLink(card);
        await scorecardDrillDownPage.expectOnPage('filecheck.license', {
          aggregationId: aggregationMetadata.id,
        });
        await scorecardDrillDownPage.expectPageTitle(
          'filecheck.license',
          aggregatedResponse.metadata.title,
        );
      });
    });

    const getHomepageAggregationKpiTestContext = () => ({
      page,
      homePage,
      scorecardDrillDownPage,
      translations,
      currentLocale,
    });

    registerStatusGroupedAggregationKpiTests(
      {
        describeTitle: 'Deprecated homepage card (metricId only)',
        aggregationMetadata: AGGREGATED_CARDS_METADATA.jiraDeprecatedMetricId,
        route: ScorecardRoutes.JIRA_OPEN_ISSUES_METRIC_AGGREGATION_ROUTE,
        aggregatedResponse: jiraAggregatedResponse,
        titleSource: 'translations',
        thresholds: [
          { state: 'success', count: '6', percentage: '60%' },
          { state: 'warning', count: '3', percentage: '30%' },
          { state: 'error', count: '1', percentage: '10%' },
        ],
        drillDown: { pageTitleSource: 'translations' },
        runAccessibility: true,
      },
      getHomepageAggregationKpiTestContext,
    );

    registerStatusGroupedAggregationKpiTests(
      {
        describeTitle: 'Default aggregation (aggregationId equals metric id)',
        aggregationMetadata: AGGREGATED_CARDS_METADATA.githubDefaultAggregation,
        route: ScorecardRoutes.GITHUB_OPEN_PRS_METRIC_AGGREGATION_ROUTE,
        aggregatedResponse: githubAggregatedResponse,
        titleSource: 'translations',
        thresholds: [
          { state: 'success', count: '3', percentage: '30%' },
          { state: 'warning', count: '5', percentage: '50%' },
          { state: 'error', count: '2', percentage: '20%' },
        ],
        drillDown: {
          testName: 'Verify open drill-down link',
          pageTitleSource: 'translations',
        },
        runAccessibility: true,
      },
      getHomepageAggregationKpiTestContext,
    );

    registerStatusGroupedAggregationKpiTests(
      {
        describeTitle: 'Configured aggregation KPI - "statusGrouped" type',
        aggregationMetadata: AGGREGATED_CARDS_METADATA.githubOpenPrsKpi,
        route: ScorecardRoutes.OPEN_PRS_KPI_AGGREGATION_ROUTE,
        aggregatedResponse: githubCustomAggregatedResponse,
        titleSource: 'apiMetadata',
        descriptionTimeout: 15000,
        snapshot: {
          drillDownAggregationId: AGGREGATED_CARDS_METADATA.githubOpenPrsKpi.id,
          homepageCalculationHealth: {
            healthy: String(
              githubCustomAggregatedResponse.result.entitiesConsidered,
            ),
            total: String(githubCustomAggregatedResponse.result.total),
          },
        },
        thresholds: [
          { state: 'success', count: '2', percentage: '25%' },
          { state: 'warning', count: '1', percentage: '13%' },
          { state: 'error', count: '5', percentage: '63%' },
        ],
        drillDown: {
          link: { healthy: '8', total: '8' },
          pageTitleSource: 'apiMetadata',
        },
        partialResponse: gitHubPartiallyAggregatedResponse,
        runAccessibility: true,
        verifyDataSources: true,
      },
      getHomepageAggregationKpiTestContext,
    );

    test.describe('Configured aggregation KPI - "weightedStatusScore" type', () => {
      const aggregationMetadata =
        AGGREGATED_CARDS_METADATA.githubOpenPrsWeightedKpi;

      test.beforeAll(async () => {
        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.OPEN_PRS_WEIGHTED_KPI_AGGREGATION_ROUTE,
          response: openPrsWeightedAggregatedResponse,
        });
        await mockScorecardEntitiesDrillDown(
          page,
          weightedKpiEntitiesDrillDownResponse,
          'github.openPRs',
        );
      });

      test.describe('Validate "weightedStatusScore" type card content', () => {
        let card: Locator;

        test.beforeAll(async () => {
          await homePage.navigateToHome();
          card = homePage.getCard(aggregationMetadata.id);
        });

        test('Verify title and description', async () => {
          await expect(card).toBeVisible();
          await expect(card).toContainText(
            openPrsWeightedKpiMetadataResponse.title,
          );
          await expect(card).toContainText(
            openPrsWeightedKpiMetadataResponse.description,
          );
        });

        test('Verify last updated date', async () => {
          const lastUpdatedFormatted = formatLastUpdatedDate(
            openPrsWeightedAggregatedResponse.result.timestamp,
            currentLocale,
          );
          await expect(card).toBeVisible();
          await homePage.verifyLastUpdatedTooltip(card, lastUpdatedFormatted);
        });

        test('Verify view data sources shows metric check, percent value, and aggregation status', async () => {
          const metricCheck =
            translations.metric[aggregationMetadata.metricId].description;
          const dialog = await homePage.openDataSourcesDialog(card);
          const formattedScore =
            openPrsWeightedAggregatedResponse.result.weightedStatusScore.toLocaleString(
              currentLocale,
              { maximumFractionDigits: 2 },
            );

          await expect(dialog).toContainText(metricCheck);
          await expect(dialog).not.toContainText(
            openPrsWeightedKpiMetadataResponse.description,
          );
          await expect(dialog).toContainText(formattedScore);
          const tableRows = dialog.locator('tbody [role="row"]');
          await expect(tableRows).toHaveCount(1);
          await expect(tableRows.first()).toContainText(
            translations.thresholds.warning,
          );
          await expect(tableRows.first()).not.toContainText(
            translations.dataSourcesDialog.collectorUnavailableStatus,
          );

          await homePage.closeDataSourcesDialog(dialog);
        });

        test('Verify center score percentage', async () => {
          await expect(card).toBeVisible();
          await expectWeightedStatusScoreCardCenterPercent(card, '51.5%');
        });

        test('Verify center tooltip', async () => {
          await expect(card).toBeVisible();
          await verifyWeightedStatusScoreDonutCenterTooltip(
            page,
            card,
            translations,
            openPrsWeightedAggregatedResponse.result.weightedStatusSum,
            openPrsWeightedAggregatedResponse.result.weightedStatusMaxPossible,
          );
          await verifyWeightedStatusScoreCenterTooltipBreakdownRows(
            page,
            card,
            translations,
            currentLocale,
          );
        });

        test('Verify open drill-down link', async () => {
          await expect(card).toBeVisible();
          await homePage.clickDrillDownLink(card);

          await scorecardDrillDownPage.expectOnPage('github.openPRs', {
            aggregationId: aggregationMetadata.id,
          });
          await scorecardDrillDownPage.expectPageTitle(
            'github.openPRs',
            openPrsWeightedAggregatedResponse.metadata.title,
          );
        });

        test('Verify drill-down entities table', async () => {
          await mockScorecardEntitiesDrillDown(
            page,
            weightedKpiEntitiesDrillDownResponse,
            'github.openPRs',
          );

          await page.goto(
            `/scorecard/aggregations/${aggregationMetadata.id}/metrics/github.openPRs`,
          );

          await scorecardDrillDownPage.expectOnPage('github.openPRs', {
            aggregationId: aggregationMetadata.id,
          });
          await scorecardDrillDownPage.expectTableHeadersVisible();
          await scorecardDrillDownPage.expectEntityNamesVisible([
            'red-hat-developer-hub',
          ]);
        });
      });

      test('Verify empty aggregated response shows no data', async () => {
        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.OPEN_PRS_WEIGHTED_KPI_AGGREGATION_ROUTE,
          response: emptyOpenPrsWeightedAggregatedResponse,
        });

        await homePage.expectCardHasNoDataFound(aggregationMetadata.id);
      });

      test('Verify card shows healthy/total entity ratio when calculation errors exist', async ({}, testInfo) => {
        const partialResponse = gitHubWeightedPartiallyAggregatedResponse;
        const { entitiesConsidered, calculationErrorCount } =
          partialResponse.result;

        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.OPEN_PRS_WEIGHTED_KPI_AGGREGATION_ROUTE,
          response: partialResponse,
        });

        const card = homePage.getCard(aggregationMetadata.id);

        await expect(card).toBeVisible();
        await expect(card).toMatchAriaSnapshot(
          getWeightedStatusScoreCardSnapshot(translations, {
            drillDownMetricId: aggregationMetadata.metricId,
            drillDownAggregationId: aggregationMetadata.id,
            cardTitle: partialResponse.metadata.title,
            cardDescription: partialResponse.metadata.description,
            weightedStatusScoreLabel: `${partialResponse.result.weightedStatusScore}%`,
            homepageCalculationHealth: {
              healthy: String(entitiesConsidered - calculationErrorCount),
              total: String(entitiesConsidered),
            },
          }),
        );
      });
    });

    registerScalarAggregationKpiTests(
      {
        type: 'sum',
        aggregationMetadata: SCALAR_AGGREGATED_CARDS_METADATA.totalOpenBugs,
        route: ScorecardRoutes.TOTAL_OPEN_BUGS_AGGREGATION_ROUTE,
        aggregatedResponse: totalOpenBugsAggregatedResponse,
        partialResponse: totalOpenBugsPartiallyAggregatedResponse,
        runAccessibility: true,
        verifyDataSources: true,
      },
      getHomepageAggregationKpiTestContext,
    );

    registerScalarAggregationKpiTests(
      {
        type: 'average',
        aggregationMetadata: SCALAR_AGGREGATED_CARDS_METADATA.avgOpenPrs,
        route: ScorecardRoutes.AVG_OPEN_PRS_AGGREGATION_ROUTE,
        aggregatedResponse: avgOpenPrsAggregatedResponse,
        partialResponse: avgOpenPrsPartiallyAggregatedResponse,
      },
      getHomepageAggregationKpiTestContext,
    );

    registerScalarAggregationKpiTests(
      {
        type: 'count',
        aggregationMetadata:
          SCALAR_AGGREGATED_CARDS_METADATA.entitiesWithOpenPrs,
        route: ScorecardRoutes.ENTITIES_WITH_OPEN_PRS_AGGREGATION_ROUTE,
        aggregatedResponse: entitiesWithOpenPrsAggregatedResponse,
        partialResponse: entitiesWithOpenPrsPartiallyAggregatedResponse,
      },
      getHomepageAggregationKpiTestContext,
    );

    registerScalarAggregationKpiTests(
      {
        type: 'max',
        aggregationMetadata: SCALAR_AGGREGATED_CARDS_METADATA.maxOpenPrs,
        route: ScorecardRoutes.MAX_OPEN_PRS_AGGREGATION_ROUTE,
        aggregatedResponse: maxOpenPrsAggregatedResponse,
        partialResponse: maxOpenPrsPartiallyAggregatedResponse,
      },
      getHomepageAggregationKpiTestContext,
    );

    registerScalarAggregationKpiTests(
      {
        type: 'min',
        aggregationMetadata: SCALAR_AGGREGATED_CARDS_METADATA.minOpenPrs,
        route: ScorecardRoutes.MIN_OPEN_PRS_AGGREGATION_ROUTE,
        aggregatedResponse: minOpenPrsAggregatedResponse,
        partialResponse: minOpenPrsPartiallyAggregatedResponse,
      },
      getHomepageAggregationKpiTestContext,
    );

    test.describe('Drill down logic', () => {
      test('GitHub scorecard: tooltips, entity drill-down, and metric sort', async () => {
        const aggregationMetadata =
          AGGREGATED_CARDS_METADATA.githubDefaultAggregation;
        const metricId = aggregationMetadata.metricId;

        await mockScorecardEntitiesDrillDownWithSort(
          page,
          githubEntitiesDrillDownResponse,
          metricId,
        );

        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.GITHUB_OPEN_PRS_METRIC_AGGREGATION_ROUTE,
          response: githubAggregatedResponse,
        });

        const lastUpdatedFormatted = formatLastUpdatedDate(
          '2026-01-24T14:10:32.858Z',
          currentLocale,
        );

        await test.step('Verify threshold and last updated tooltips', async () => {
          const githubCard = homePage.getCard(aggregationMetadata.id);
          await homePage.verifyThresholdTooltip(
            githubCard,
            'success',
            '3',
            '30%',
          );
          await homePage.verifyThresholdTooltip(
            githubCard,
            'warning',
            '5',
            '50%',
          );
          await homePage.verifyThresholdTooltip(
            githubCard,
            'error',
            '2',
            '20%',
          );
          await homePage.verifyLastUpdatedTooltip(
            githubCard,
            lastUpdatedFormatted,
          );
        });

        await test.step('Entity drill-down', async () => {
          const title = evaluateMessage(
            translations.metric[metricId].title,
            metricId,
          );
          const description = evaluateMessage(
            translations.metric[metricId].description,
            metricId,
          );

          await homePage.clickDrillDownLink(
            homePage.getCard(aggregationMetadata.id),
          );
          await scorecardDrillDownPage.expectOnPage(metricId, {
            aggregationId: aggregationMetadata.id,
          });
          await scorecardDrillDownPage.expectPageTitle(metricId, title);
          await scorecardDrillDownPage.expectDrillDownCardSnapshot(metricId, {
            aggregationId: aggregationMetadata.id,
            cardTitle: title,
            cardDescription: description,
          });
          await scorecardDrillDownPage.expectNoDrillDownCalculationErrorWarningIcon();
          await scorecardDrillDownPage.expectTableHeadersVisible();
          const rows5Label = getEntitiesTableFooterRowsLabel(translations, 5);
          await scorecardDrillDownPage.expectTableFooterSnapshot(
            getTableFooterSnapshot(translations, {
              start: 1,
              end: 5,
              total: 10,
              rowsLabel: rows5Label,
              disabled: 'first',
            }),
          );
          await scorecardDrillDownPage.openRowsPerPageDropdown(rows5Label);
          await scorecardDrillDownPage.expectRowsPerPageListboxSnapshot(`
          - listbox:
            - option "${rows5Label}" [selected]
            - option "${getEntitiesTableFooterRowsLabel(translations, 10)}"
          `);
          await scorecardDrillDownPage.closeRowsPerPageDropdown();
          // First page: only 5 entities (pageSize=5)
          await scorecardDrillDownPage.expectEntityNamesVisible([
            'all-scorecards-service',
            'red-hat-developer-hub',
            'github-scorecard-only-service',
            'all-scorecards-service-different-owner',
            'backend-api',
          ]);
          // Next page: remaining 5 entities
          await scorecardDrillDownPage.clickNextPage();
          await scorecardDrillDownPage.expectEntityNamesVisible([
            'frontend-app',
            'auth-service',
            'notifications-service',
            'search-indexer',
            'payment-gateway',
          ]);
          await scorecardDrillDownPage.expectTableFooterSnapshot(
            getTableFooterSnapshot(translations, {
              start: 6,
              end: 10,
              total: 10,
              rowsLabel: rows5Label,
              disabled: 'last',
            }),
          );
          await scorecardDrillDownPage.clickPreviousPage();
        });

        await test.step('Verify metric column sort', async () => {
          await scorecardDrillDownPage.verifyMetricColumnSort();
        });

        await test.step('Navigate to entity from drill-down table', async () => {
          await scorecardDrillDownPage.clickEntityLink('red-hat-developer-hub');
          await scorecardDrillDownPage.expectOnEntityPage(
            'red-hat-developer-hub',
          );
        });
      });

      test('GitHub drill-down: calculation errors show warning icon and tooltip', async () => {
        const aggregationMetadata =
          AGGREGATED_CARDS_METADATA.githubDefaultAggregation;
        const partialAggregationResponse = {
          ...githubAggregatedResponse,
          result: {
            ...githubAggregatedResponse.result,
            calculationErrorCount: 2,
          },
        };

        await mockApiResponse(
          page,
          ScorecardRoutes.GITHUB_OPEN_PRS_METRIC_AGGREGATION_ROUTE,
          partialAggregationResponse,
        );
        await mockScorecardEntitiesDrillDown(
          page,
          githubEntitiesDrillDownWithCalculationErrorsResponse,
          'github.openPRs',
        );

        const entitiesResponse = page.waitForResponse(
          res =>
            res
              .url()
              .includes(
                '/api/scorecard/metrics/github.openPRs/catalog/aggregations/entities',
              ) && res.status() === 200,
        );

        await page.goto(
          `/scorecard/aggregations/${aggregationMetadata.id}/metrics/github.openPRs`,
        );
        await entitiesResponse;

        await scorecardDrillDownPage.expectOnPage('github.openPRs', {
          aggregationId: aggregationMetadata.id,
        });
        await scorecardDrillDownPage.expectDrillDownCalculationErrorWarningIcon();
        await scorecardDrillDownPage.verifyEntitiesTableCalculationErrorTooltip();
      });

      test('GitHub drill-down: missing permission', async () => {
        const aggregationMetadata =
          AGGREGATED_CARDS_METADATA.githubDefaultAggregation;

        await mockGitHubDrillDownMissingPermission(
          page,
          githubMetricMetadataResponse,
        );
        await page.goto(
          `/scorecard/aggregations/${aggregationMetadata.id}/metrics/github.openPRs`,
        );
        await scorecardDrillDownPage.expectOnPage('github.openPRs', {
          aggregationId: aggregationMetadata.id,
        });
        await scorecardDrillDownPage.expectPageTitle('github.openPRs');
        await scorecardDrillDownPage.expectTableHeadersVisible();
        await scorecardDrillDownPage.expectCardHasMissingPermission(
          'github.openPRs',
          { aggregationId: aggregationMetadata.id },
        );
        await scorecardDrillDownPage.expectTableHasMissingPermission();
      });

      test('GitHub drill-down: no data found', async () => {
        const aggregationMetadata =
          AGGREGATED_CARDS_METADATA.githubDefaultAggregation;

        await mockMetricsApi(page, githubMetricMetadataResponse);
        await mockGitHubAggregationResponse(
          page,
          emptyGithubAggregatedResponse,
        );
        await mockScorecardEntitiesDrillDown(
          page,
          githubEntitiesDrillDownNoDataResponse,
          'github.openPRs',
        );
        await page.goto(
          `/scorecard/aggregations/${aggregationMetadata.id}/metrics/github.openPRs`,
        );
        await scorecardDrillDownPage.expectOnPage('github.openPRs', {
          aggregationId: aggregationMetadata.id,
        });
        await scorecardDrillDownPage.expectPageTitle('github.openPRs');
        await scorecardDrillDownPage.expectTableHeadersVisible();
        await scorecardDrillDownPage.expectTableNoDataFound();
        await scorecardDrillDownPage.expectCardHasNoDataFound(
          'github.openPRs',
          {
            aggregationId: aggregationMetadata.id,
          },
        );
      });

      test('GitHub drill-down: per-row unavailable metric values', async () => {
        const aggregationMetadata =
          AGGREGATED_CARDS_METADATA.githubDefaultAggregation;
        const partialAggregationResponse = {
          ...githubAggregatedResponse,
          result: {
            ...githubAggregatedResponse.result,
            calculationErrorCount: 2,
          },
        };

        await mockApiResponse(
          page,
          ScorecardRoutes.GITHUB_OPEN_PRS_METRIC_AGGREGATION_ROUTE,
          partialAggregationResponse,
        );
        await mockScorecardEntitiesDrillDown(
          page,
          githubEntitiesDrillDownWithUnavailableRowsResponse,
          'github.openPRs',
        );

        const entitiesResponse = page.waitForResponse(
          res =>
            res
              .url()
              .includes(
                '/api/scorecard/metrics/github.openPRs/catalog/aggregations/entities',
              ) && res.status() === 200,
        );

        await page.goto(
          `/scorecard/aggregations/${aggregationMetadata.id}/metrics/github.openPRs`,
        );
        await entitiesResponse;

        await scorecardDrillDownPage.expectOnPage('github.openPRs', {
          aggregationId: aggregationMetadata.id,
        });
        await scorecardDrillDownPage.expectDrillDownCalculationErrorWarningIcon();
        await scorecardDrillDownPage.expectEntityMetricValueUnavailable(
          'all-scorecards-service',
        );
        await scorecardDrillDownPage.expectEntityMetricValueUnavailable(
          'github-scorecard-only-service',
        );
        await scorecardDrillDownPage.expectEntityMetricValueVisible(
          'red-hat-developer-hub',
          50,
        );
      });

      test('Jira scorecard: tooltips, entity drill-down, and metric sort', async () => {
        const aggregationMetadata = AGGREGATED_CARDS_METADATA.jiraOpenIssuesKpi;

        await mockScorecardEntitiesDrillDownWithSort(
          page,
          jiraEntitiesDrillDownResponse,
          'jira.openIssues',
        );

        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.OPEN_ISSUES_KPI_AGGREGATION_ROUTE,
          response: jiraAggregatedResponse,
        });

        const lastUpdatedFormatted = formatLastUpdatedDate(
          '2026-01-24T14:10:32.776Z',
          currentLocale,
        );

        await test.step('Verify threshold and last updated tooltips', async () => {
          const jiraCard = homePage.getCard(aggregationMetadata.id);
          await homePage.verifyThresholdTooltip(
            jiraCard,
            'success',
            '6',
            '60%',
          );
          await homePage.verifyThresholdTooltip(
            jiraCard,
            'warning',
            '3',
            '30%',
          );
          await homePage.verifyThresholdTooltip(jiraCard, 'error', '1', '10%');
          await homePage.verifyLastUpdatedTooltip(
            jiraCard,
            lastUpdatedFormatted,
          );
        });

        await test.step('Entity drill-down', async () => {
          await homePage.clickDrillDownLink(
            homePage.getCard(aggregationMetadata.id),
          );
          await scorecardDrillDownPage.expectOnPage('jira.openIssues', {
            aggregationId: aggregationMetadata.id,
          });
          await scorecardDrillDownPage.expectPageTitle(
            'jira.openIssues',
            jiraAggregatedResponse.metadata.title,
          );
          await scorecardDrillDownPage.expectDrillDownCardSnapshot(
            'jira.openIssues',
            {
              aggregationId: aggregationMetadata.id,
              cardTitle: jiraAggregatedResponse.metadata.title,
              cardDescription: jiraAggregatedResponse.metadata.description,
            },
          );
          await scorecardDrillDownPage.expectNoDrillDownCalculationErrorWarningIcon();
          await scorecardDrillDownPage.expectTableHeadersVisible();
          await scorecardDrillDownPage.expectEntityNamesVisible([
            'platform-api',
            'backend-svc',
            'frontend-svc',
            'auth-svc',
          ]);
          await scorecardDrillDownPage.expectTableFooterSnapshot(
            getTableFooterSnapshot(translations, {
              start: 1,
              end: 4,
              total: 4,
              disabled: 'only',
            }),
          );
        });

        await test.step('Verify metric column sort', async () => {
          await scorecardDrillDownPage.verifyMetricColumnSort();
        });
      });

      test('Jira drill-down: missing permission', async () => {
        await mockJiraDrillDownMissingPermission(
          page,
          jiraMetricMetadataResponse,
        );
        await page.goto(
          '/scorecard/aggregations/jira.openIssues/metrics/jira.openIssues',
        );
        await scorecardDrillDownPage.expectOnPage('jira.openIssues');
        await scorecardDrillDownPage.expectPageTitle('jira.openIssues');
        await scorecardDrillDownPage.expectTableHeadersVisible();
        await scorecardDrillDownPage.expectCardHasMissingPermission(
          'jira.openIssues',
        );
        await scorecardDrillDownPage.expectTableHasMissingPermission();
      });

      test('Jira drill-down: no data found', async () => {
        await mockMetricsApi(page, jiraMetricMetadataResponse);
        await mockJiraAggregationResponse(page, emptyJiraAggregatedResponse);
        await mockScorecardEntitiesDrillDown(
          page,
          jiraEntitiesDrillDownNoDataResponse,
          'jira.openIssues',
        );
        await page.goto(
          '/scorecard/aggregations/jira.openIssues/metrics/jira.openIssues',
        );
        await scorecardDrillDownPage.expectOnPage('jira.openIssues');
        await scorecardDrillDownPage.expectPageTitle('jira.openIssues');
        await scorecardDrillDownPage.expectTableHeadersVisible();
        await scorecardDrillDownPage.expectTableNoDataFound();
        await scorecardDrillDownPage.expectCardHasNoDataFound(
          'jira.openIssues',
        );
      });

      test('Jira drill-down: calculation errors show warning icon and tooltip', async () => {
        const aggregationMetadata = AGGREGATED_CARDS_METADATA.jiraOpenIssuesKpi;

        await mockApiResponse(
          page,
          ScorecardRoutes.OPEN_ISSUES_KPI_AGGREGATION_ROUTE,
          jiraPartiallyAggregatedResponse,
        );
        await mockScorecardEntitiesDrillDown(
          page,
          jiraEntitiesDrillDownWithCalculationErrorsResponse,
          'jira.openIssues',
        );

        const entitiesResponse = page.waitForResponse(
          res =>
            res
              .url()
              .includes(
                '/api/scorecard/metrics/jira.openIssues/catalog/aggregations/entities',
              ) && res.status() === 200,
        );

        await page.goto(
          `/scorecard/aggregations/${aggregationMetadata.id}/metrics/jira.openIssues`,
        );
        await entitiesResponse;

        await scorecardDrillDownPage.expectOnPage('jira.openIssues', {
          aggregationId: aggregationMetadata.id,
        });
        await scorecardDrillDownPage.expectDrillDownCalculationErrorWarningIcon();
        await scorecardDrillDownPage.verifyEntitiesTableCalculationErrorTooltip();
      });
    });

    test.describe('Unsupported aggregation shape', () => {
      const aggregationMetadata =
        AGGREGATED_CARDS_METADATA.githubOpenPrsWeightedKpi;

      test.beforeAll(async () => {
        await setupHomepageAggregationCard(page, homePage, {
          aggregationMetadata,
          route: ScorecardRoutes.OPEN_PRS_WEIGHTED_KPI_AGGREGATION_ROUTE,
          response: openPrsWeightedUnsupportedAggregationResponse,
        });
      });

      test('Shows unsupported message when the result shape is unrecognized', async () => {
        const card = homePage.getCard(aggregationMetadata.id);
        await expect(card).toContainText(
          translations.errors.unsupportedAggregationType,
        );
        await expect(card).toContainText('customUnknownAggregationKind');
      });
    });
  });
});

test.describe('Metric Group Cards', () => {
  let page: Page;
  let catalogPage: CatalogPage;
  let scorecardPage: ScorecardPage;
  let translations: ScorecardMessages;

  test.beforeAll(async ({ browser }, testInfo) => {
    const locale = (testInfo.project.use.locale as string | undefined) ?? 'en';
    const context = await browser.newContext({ locale });
    await context.addInitScript(installWebpackDevOverlayGuards);
    page = await context.newPage();
    const currentLocale = await page.evaluate(
      () => globalThis.navigator.language,
    );
    translations = getTranslations(currentLocale);

    catalogPage = new CatalogPage(page);
    scorecardPage = new ScorecardPage(page, translations);

    await catalogPage.loginAndSetLocale(currentLocale);

    await mockSonarqubeScorecardResponse(page, sonarqubeScorecardResponse);
    await catalogPage.openCatalog();
    await catalogPage.openComponent('sonarqube-scorecard-only');
    await page.getByText('Scorecard', { exact: true }).click();
    await expect(
      scorecardPage.getGroupCard('Security Vulnerabilities'),
    ).toBeVisible({
      timeout: 15000,
    });
  });

  test.afterAll(async () => {
    await page?.context()?.close();
  });

  test('Verify group cards render with titles, descriptions, and bucket tiles', async ({}, testInfo) => {
    const securityCard = scorecardPage.getGroupCard('Security Vulnerabilities');
    await expect(securityCard).toBeVisible();
    await expect(
      securityCard.getByText('Track security issues across your repositories'),
    ).toBeVisible();
    await expect(
      scorecardPage.getBucketTile(securityCard, 'success'),
    ).toContainText('1');

    const codeQualityCard = scorecardPage.getGroupCard('Code Quality');
    await expect(codeQualityCard).toBeVisible();
    await expect(
      codeQualityCard.getByText('Code quality and maintainability metrics'),
    ).toBeVisible();
    await expect(
      scorecardPage.getBucketTile(codeQualityCard, 'success'),
    ).toContainText('3');

    const coverageCard = scorecardPage.getGroupCard('SonarQube Coverage');
    await expect(coverageCard).toBeVisible();
    await expect(
      coverageCard.getByText('SonarQube coverage metrics'),
    ).toBeVisible();
    await expect(
      scorecardPage.getBucketTile(coverageCard, 'warning'),
    ).toContainText('2');
    await expect(
      scorecardPage.getBucketTile(coverageCard, 'success'),
    ).toContainText('1');

    await runAccessibilityTests(page, testInfo);
  });

  test('Verify data sources dialog opens from menu', async ({}, testInfo) => {
    const securityCard = scorecardPage.getGroupCard('Security Vulnerabilities');
    const dialog = await scorecardPage.openDataSourcesDialog(securityCard);

    await expect(dialog).toContainText(
      scorecardPage.getDialogTitle('Security Vulnerabilities'),
    );

    const expectedColumns = [
      translations.dataSourcesDialog.columns.plugin,
      translations.dataSourcesDialog.columns.check,
      translations.dataSourcesDialog.columns.value,
      translations.dataSourcesDialog.columns.status,
      translations.dataSourcesDialog.columns.lastSynced,
    ];
    for (const column of expectedColumns) {
      await expect(dialog.getByText(column, { exact: true })).toBeVisible();
    }

    await runAccessibilityTests(page, testInfo, undefined, {
      disableRules: ['color-contrast'],
    });

    await scorecardPage.closeDialog(dialog);
    await expect(dialog).not.toBeVisible();
  });

  test('Verify filter pills filter data sources by threshold in SonarQube Coverage', async () => {
    const coverageCard = scorecardPage.getGroupCard('SonarQube Coverage');
    const dialog = await scorecardPage.openDataSourcesDialog(coverageCard);
    const tableRows = scorecardPage.getTableRows(dialog);

    await expect(tableRows).toHaveCount(3);

    const warningPill = scorecardPage.getFilterPill(dialog, 'warning');
    await warningPill.click();
    await expect(warningPill).toHaveAttribute('aria-pressed', 'true');
    await expect(tableRows).toHaveCount(2);
    for (const row of await tableRows.all()) {
      await expect(row).toContainText(translations.thresholds.warning);
    }

    await warningPill.click();
    await expect(warningPill).toHaveAttribute('aria-pressed', 'false');
    await expect(tableRows).toHaveCount(3);

    const successPill = scorecardPage.getFilterPill(dialog, 'success');
    await successPill.click();
    await expect(successPill).toHaveAttribute('aria-pressed', 'true');
    await expect(tableRows).toHaveCount(1);
    for (const row of await tableRows.all()) {
      await expect(row).toContainText(translations.thresholds.success);
    }

    await scorecardPage.closeDialog(dialog);
  });

  test('Verify clicking bucket tile opens dialog with filter pre-applied', async () => {
    const coverageCard = scorecardPage.getGroupCard('SonarQube Coverage');

    await scorecardPage.getBucketTile(coverageCard, 'warning').click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    const activePill = dialog.locator('[role="button"][aria-pressed="true"]');
    await expect(activePill).toBeVisible();
    const tableRows = scorecardPage.getTableRows(dialog);
    await expect(tableRows).toHaveCount(2);
    for (const row of await tableRows.all()) {
      await expect(row).toContainText(translations.thresholds.warning);
    }

    await scorecardPage.closeDialog(dialog);
  });

  test('Verify ungrouped metrics render as individual cards alongside group cards', async ({}, testInfo) => {
    await mockSonarqubeScorecardResponse(page, sonarqubeScorecardResponse);
    await catalogPage.openCatalog();
    await catalogPage.openComponent('sonarqube-scorecard-only');
    await page.getByText('Scorecard', { exact: true }).click();

    const groupedMetricIds = new Set([
      'sonarqube.qualityGate',
      'sonarqube.codeCoverage',
      'sonarqube.maintainabilityRating',
      'sonarqube.openIssues',
      'sonarqube.securityHotspots',
      'sonarqube.securityRating',
    ]);

    const ungroupedMetricTitles = Object.entries(translations.metric)
      .filter(
        ([key]) => key.startsWith('sonarqube.') && !groupedMetricIds.has(key),
      )
      .map(([, value]) => (value as { title: string }).title);

    for (const title of ungroupedMetricTitles) {
      await expect(page.getByText(title, { exact: true }).first()).toBeVisible({
        timeout: 10000,
      });
    }

    await expect(
      scorecardPage.getGroupCard('Security Vulnerabilities'),
    ).toBeVisible();
    await expect(scorecardPage.getGroupCard('Code Quality')).toBeVisible();
    await expect(
      scorecardPage.getGroupCard('SonarQube Coverage'),
    ).toBeVisible();

    await runAccessibilityTests(page, testInfo);
  });

  test('Verify quality gate failure shows error bucket on Code Quality group card', async () => {
    await mockSonarqubeScorecardResponse(
      page,
      sonarqubeFailedQualityGateResponse,
    );
    await catalogPage.openCatalog();
    await catalogPage.openComponent('sonarqube-scorecard-only');
    await page.getByText('Scorecard', { exact: true }).click();

    const codeQualityCard = scorecardPage.getGroupCard('Code Quality');
    await expect(codeQualityCard).toBeVisible({ timeout: 10000 });
    await expect(
      scorecardPage.getBucketTile(codeQualityCard, 'error'),
    ).toBeVisible();
  });
});
