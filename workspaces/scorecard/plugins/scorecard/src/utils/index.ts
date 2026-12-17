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

export {
  getHeightForCenterLabel,
  getYOffsetForCenterLabel,
} from './chartLabelUtils';
export {
  SCORECARD_ENTITIES_TABLE_HEADERS,
  SCORECARD_ERROR_STATE_COLOR,
  TIME_SERIES_DEFAULT_RANGE_DAYS,
} from './constants';
export { getLastUpdatedLabel } from './entityTableUtils';
export {
  formatNumericMetricValue,
  formatWithMetricUnit,
} from './formatMetricUnit';
export { getDefaultTimeSeriesRange } from './timeSeriesRange';
export {
  formatAggregatedTimeSeriesErrors,
  getLatestNumericSparklineValue,
  getLatestSuccessfulThresholdEvaluation,
  getSparklineYDomain,
  toAggregationSparklinePoints,
  toMetricSparklinePoints,
  toSparklineChartData,
} from './timeSeriesChartData';
export type {
  SparklineChartPoint,
  TimeSeriesChartInputPoint,
} from './timeSeriesChartData';
export { isSparklineVisualization } from './metricVisualization';
export {
  isDistributionAggregationResult,
  isScalarAggregationResult,
  isScalarAggregationType,
  isWeightedStatusScoreResult,
} from './isScalarAggregation';
export {
  getMatchingThresholdKey,
  matchesThresholdExpression,
} from './matchThresholdRule';
export {
  getStatusConfig,
  getTranslatedStatus,
  resolveStatusColor,
} from './statusUtils';
export { getThresholdRuleColor, getThresholdRuleIcon } from './thresholdUtils';
export {
  formatThresholdLegendLabel,
  getSparklineLineStyle,
  toSparklineLegendItems,
  SPARKLINE_DASHED_STROKE,
  SPARKLINE_DOTTED_STROKE,
} from './sparklineLegend';
export type { SparklineLegendItem } from './sparklineLegend';
export { toSparklineChartModel } from './sparklineChartModel';
export type { SparklineChartModel } from './sparklineChartModel';
export {
  resolveMetricTranslation,
  extractPluginName,
  getTranslatedTextWithFallback,
  translateDynamic,
} from './translationUtils';
