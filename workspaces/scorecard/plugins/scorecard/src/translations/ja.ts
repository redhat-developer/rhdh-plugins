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
import { scorecardTranslationRef } from './ref';

/**
 * Japanese translation for plugin.scorecard.
 * @public
 */
const scorecardTranslationJa = createTranslationMessages({
  ref: scorecardTranslationRef,
  messages: {
    'common.loading': '読み込み中',
    'common.current': '現在',
    'card.menuAriaLabel': 'その他のオプション',
    'card.viewDataSources': 'データソースを表示する',
    'dataSourcesDialog.title': '{{title}} ソース',
    'dataSourcesDialog.close': '閉じる',
    'dataSourcesDialog.unknownPlugin': '不明',
    'dataSourcesDialog.statusTooltip':
      '値 {{value}} はしきい値 {{status}} {{expression}} と一致します',
    'dataSourcesDialog.collectorStatusTooltip':
      'このコレクターは入力データのみを提供します。{{metric}} チェック値はコレクターから計算され、スコアカードのカードに表示されます。',
    'dataSourcesDialog.collectorEmptyValue': '--',
    'dataSourcesDialog.collectorUnavailableStatus': '該当なし',
    'dataSourcesDialog.columns.plugin': 'プラグイン',
    'dataSourcesDialog.columns.check': 'チェック',
    'dataSourcesDialog.columns.value': '値',
    'dataSourcesDialog.columns.status': 'ステータス',
    'dataSourcesDialog.columns.lastSynced': '最終同期',
    'emptyState.altText': 'スコアカードなし',
    'emptyState.button': 'ドキュメントの表示',
    'emptyState.description':
      'スコアカードを使用すると、コンポーネントの健全性を一目で監視できます。まず、セットアップ手順に関するドキュメントを参照してください。',
    'emptyState.title': 'スコアカードはまだ追加されていません',
    'entitiesPage.entitiesTable.footer.allRows': 'すべての行',
    'entitiesPage.entitiesTable.footer.of': '/',
    'entitiesPage.entitiesTable.footer.rows_one': '{{count}} 行',
    'entitiesPage.entitiesTable.footer.rows_other': '{{count}} 行',
    'entitiesPage.entitiesTable.header.entity': 'エンティティー',
    'entitiesPage.entitiesTable.header.kind': '種類',
    'entitiesPage.entitiesTable.header.lastUpdated': '最終更新',
    'entitiesPage.entitiesTable.header.owner': '所有者',
    'entitiesPage.entitiesTable.header.status': 'ステータス',
    'entitiesPage.entitiesTable.header.value': '値',
    'entitiesPage.entitiesTable.title': 'エンティティー',
    'entitiesPage.entitiesTable.titleWithCount': 'エンティティー ({{count}})',
    'entitiesPage.entitiesTable.unavailable': '利用不可',
    'entitiesPage.metricProviderNotRegistered':
      'ID が {{metricId}} のメトリクスプロバイダーは登録されていません。',
    'entitiesPage.missingPermission':
      'スコアカードのメトリクスを表示するには、必要な権限を管理者に付与してもらう必要があります。',
    'entitiesPage.noDataFound':
      'ここにデータを表示するには、このメトリクスに関連する値がエンティティーによって報告されていることを確認してください。',
    'entitiesPage.unknownMetric': '不明なメトリクス',
    'errors.authenticationError': '認証エラー',
    'errors.authenticationErrorMessage':
      'データを表示するには、ログインしてください。',
    'errors.entityMissingProperties':
      'スコアカードの検索に必要なプロパティーがエンティティーにありません',
    'errors.fetchError':
      'スコアカードの取得中にエラーが発生しました: {{error}}',
    'errors.invalidApiResponse': 'スコアカード API からの応答形式が無効です',
    'errors.invalidThresholds': '無効なしきい値',
    'errors.metricDataUnavailable': 'メトリクスデータがありません',
    'errors.missingAggregationId':
      'スコアカードの設定が正しくありません。集計 ID (またはメトリクス ID) プロパティーが指定されていません。',
    'errors.missingPermission': '権限がありません',
    'errors.missingPermissionMessage':
      'スコアカードのメトリクスを表示するには、必要な権限を管理者に付与してもらう必要があります。',
    'errors.noDataFound': 'データが見つかりません',
    'errors.noDataFoundMessage':
      'ここにデータを表示するには、このメトリクスに関連する値がエンティティーによって報告されていることを確認してください。',
    'errors.unsupportedAggregationType':
      'このスコアカードは、このバージョンのプラグインでサポートされていない集計タイプを使用しています。',
    'errors.userNotFoundInCatalogMessage':
      'カタログにユーザーエンティティーが見つかりません。',
    'metric.weightedStatusScoreCenterTooltipMaxLabel': '最高スコア',
    'metric.weightedStatusScoreCenterTooltipTotalLabel': '合計スコア',
    'metric.weightedStatusScoreCenterTooltipBreakdownRow_one':
      '{{status}}: {{count}} エンティティー、スコア: {{score}}',
    'metric.weightedStatusScoreCenterTooltipBreakdownRow_other':
      '{{status}}: {{count}} エンティティー、スコア: {{score}}',
    'metric.weightedStatusScoreLegendTooltipEntitiesEach_one':
      '{{count}} 個のエンティティー、各 {{score}}',
    'metric.weightedStatusScoreLegendTooltipEntitiesEach_other':
      '{{count}} 個のエンティティー、各 {{score}}',
    'metric.weightedStatusScoreLegendTooltipRowTotal': '合計スコア {{total}}',
    'metric.drillDownCalculationFailures':
      'このメトリクスの計算中に 1 つ以上のエンティティーが失敗しました。',
    'metric.dora.deploymentFrequency.description':
      '過去 30 日間に、コードが実稼働環境に正常にデプロイされた頻度を追跡します。Elite パフォーマーは、オンデマンドで (1 日に複数回) デプロイを実行します。',
    'metric.dora.deploymentFrequency.title': 'DORA - デプロイメントの頻度',
    'metric.dora.medianLeadTimeForChanges.description':
      '過去 30 日間における、コードコミットから実稼働環境へのデプロイメントまでの所要時間の中央値を計測します。Elite パフォーマーのリードタイムは 24 時間未満です。',
    'metric.dora.medianLeadTimeForChanges.title':
      'DORA - 変更のリードタイムの中央値',
    'metric.dora.changeFailureRate.description':
      '過去 30 日間の実稼働環境において、障害を引き起こしたデプロイメントの割合を監視します。Elite パフォーマーの変更失敗率は 5% 未満を維持しています。',
    'metric.dora.changeFailureRate.title': 'DORA - 変更失敗率',
    'metric.dora.medianTimeToRestore.description':
      '過去 30 日間のインシデント発生後における、サービス復元時間の中央値を追跡します。Elite パフォーマーは、1 時間未満でサービスを復元します。',
    'metric.dora.medianTimeToRestore.title': 'DORA - 復元時間の中央値',
    'metric.filecheck.description':
      'リポジトリー内に {{name}} ファイルが存在するかどうかを確認します。',
    'metric.filecheck.title': 'ファイルチェック: {{name}}',
    'metric.github.openPRs.description':
      '特定の GitHub リポジトリーにおけるオープン状態のプルリクエストの数。',
    'metric.github.openPRs.title': 'GitHub のオープン状態の PR',
    'metric.github.openIssues.title': 'GitHub のオープン状態のイシュー',
    'metric.github.openIssues.description':
      '特定の GitHub リポジトリーにおけるオープン状態のイシュー (PR を除く) の現在の数。',
    'metric.github.openedIssues7d.title':
      'GitHub でオープンされたイシュー (7 日)',
    'metric.github.openedIssues7d.description':
      '特定の GitHub リポジトリーで過去 7 日間にオープンされたイシューの数。',
    'metric.github.closedIssues7d.title':
      'GitHub でクローズされたイシュー (7 日)',
    'metric.github.closedIssues7d.description':
      '特定の GitHub リポジトリーで過去 7 日間にクローズされたイシューの数。',
    'metric.github.openedPRs7d.title': 'GitHub でオープンされた PR (7 日)',
    'metric.github.openedPRs7d.description':
      '特定の GitHub リポジトリーで過去 7 日間にオープンされたプルリクエストの数。',
    'metric.github.closedPRs7d.title': 'GitHub でクローズされた PR (7 日)',
    'metric.github.closedPRs7d.description':
      '特定の GitHub リポジトリーで過去 7 日間にクローズされたプルリクエストの数。',
    'metric.github.timeToReview.title': 'GitHub PR のレビューまでの時間 (7 日)',
    'metric.github.timeToReview.description':
      '最初のレビューが過去 7 日間に行われた PR について、PR 作成から最初のレビューまでの平均日数。',
    'metric.github.timeToApprove.title': 'GitHub PR の承認までの時間 (7 日)',
    'metric.github.timeToApprove.description':
      '最初の承認が過去 7 日間に行われた PR について、PR 作成から最初の承認までの平均日数。',
    'metric.github.timeToMerge.title': 'GitHub PR のマージまでの時間 (7 日)',
    'metric.github.timeToMerge.description':
      '過去 7 日間にマージされた PR について、PR 作成からマージまでの平均日数。',
    'metric.github.actionsStarted7d.title': '開始された GitHub Actions (7 日)',
    'metric.github.actionsStarted7d.description':
      '過去 7 日間に開始された GitHub Actions ワークフロー実行の数 (run_started_at)。',
    'metric.github.actionsSuccessful7d.title': '成功した GitHub Actions (7 日)',
    'metric.github.actionsSuccessful7d.description':
      '過去 7 日間に正常に完了した GitHub Actions ワークフロー実行の数 (完了済み実行の updated_at)。',
    'metric.github.actionsFailed7d.title': '失敗した GitHub Actions (7 日)',
    'metric.github.actionsFailed7d.description':
      '過去 7 日間に失敗した GitHub Actions ワークフロー実行の数 (完了済み実行の updated_at)。',
    'metric.github.actionsSuccessRatio7d.title': 'GitHub Actions 成功率 (7 日)',
    'metric.github.actionsSuccessRatio7d.description':
      '過去 7 日間の成功実行と成功+失敗実行の比率 (パーセンテージ)。キャンセルおよびスキップされた実行は除外されます。',
    'metric.github.actionsSuccessRatio24h.title':
      'GitHub Actions 成功率 (24 時間)',
    'metric.github.actionsSuccessRatio24h.description':
      '過去 24 時間の成功実行と成功+失敗実行の比率 (パーセンテージ)。キャンセルおよびスキップされた実行は除外されます。',
    'metric.github.prCiFirstTimePassRate7d.title':
      'GitHub PR CI 初回合格率 (7 日)',
    'metric.github.prCiFirstTimePassRate7d.description':
      '初回合格率: 過去 7 日間にオープンされた PR のうち、最初のプッシュですべての CI ステータスが合格した割合 (パーセンテージ)。CI チェックのない PR は除外されます。期間内に CI 付き PR がない場合は省略されます。',
    'metric.github.prCiFirstTimePassRate24h.title':
      'GitHub PR CI 初回合格率 (24 時間)',
    'metric.github.prCiFirstTimePassRate24h.description':
      '初回合格率: 過去 24 時間にオープンされた PR のうち、最初のプッシュですべての CI ステータスが合格した割合 (パーセンテージ)。CI チェックのない PR は除外されます。期間内に CI 付き PR がない場合は省略されます。',
    'metric.homepageEntityCalculationHealth':
      'メトリクス計算エラーのないエンティティー: {{healthy}} / {{total}}',
    'metric.homepageEntityHealthRatio': '{{healthy}}/{{total}} エンティティー',
    'aggregation.min': '最小',
    'aggregation.max': '最大',
    'aggregation.sum': '合計',
    'aggregation.count': 'カウント',
    'aggregation.average': '平均',
    'metric.jira.openIssues.description':
      'Jira で現在オープン状態になっている、重大かつ進行を妨げている課題の数を明示します。',
    'metric.jira.openIssues.title':
      'Jira のオープン状態の進行を妨げているチケット',
    'metric.lastUpdated': '最終更新: {{timestamp}}',
    'metric.lastUpdatedNotAvailable': '最終更新: 利用不可',
    'metric.someEntitiesNotReportingValues':
      'このメトリクスに関連する値を報告していないエンティティーがあります。',
    'metric.sonarqube.codeCoverage.description':
      'SonarQube におけるコードカバレッジ全体の割合。',
    'metric.sonarqube.codeCoverage.title': 'SonarQube のコードカバレッジ',
    'metric.sonarqube.codeDuplications.description':
      'SonarQube の重複行の割合。',
    'metric.sonarqube.codeDuplications.title': 'SonarQube のコード重複',
    'metric.sonarqube.maintainabilityIssues.description':
      'SonarQube におけるオープン状態のコードスメルの数。',
    'metric.sonarqube.maintainabilityIssues.title':
      'SonarQube の保守性に関する問題',
    'metric.sonarqube.maintainabilityRating.description':
      'SonarQube の保守性評価。',
    'metric.sonarqube.maintainabilityRating.title': 'SonarQube の保守性評価',
    'metric.sonarqube.openIssues.description':
      'SonarQube におけるオープン状態のイシュー (OPEN、CONFIRMED、REOPENED) の数。',
    'metric.sonarqube.openIssues.title': 'SonarQube のオープン状態のイシュー',
    'metric.sonarqube.qualityGate.description':
      'プロジェクトが SonarQube の品質基準を合格しているかどうか。',
    'metric.sonarqube.qualityGate.title': 'SonarQube の品質基準ステータス',
    'metric.sonarqube.reliabilityIssues.description':
      'SonarQube におけるオープン状態のバグの数。',
    'metric.sonarqube.reliabilityIssues.title':
      'SonarQube の信頼性に関する問題',
    'metric.sonarqube.reliabilityRating.description':
      'SonarQube の信頼性評価。',
    'metric.sonarqube.reliabilityRating.title': 'SonarQube の信頼性評価',
    'metric.sonarqube.securityHotspots.description':
      'SonarQube で確認すべきセキュリティーホットスポットの数。',
    'metric.sonarqube.securityHotspots.title':
      'SonarQube のセキュリティーホットスポット',
    'metric.sonarqube.securityIssues.description':
      'SonarQube におけるオープン状態のセキュリティー脆弱性の数。',
    'metric.sonarqube.securityIssues.title':
      'SonarQube のセキュリティーに関する問題',
    'metric.sonarqube.securityRating.description':
      'SonarQube のセキュリティー評価。',
    'metric.sonarqube.securityRating.title': 'SonarQube セキュリティー評価',
    'metric.sonarqube.securityReviewRating.description':
      'SonarQube のセキュリティーレビュー評価。',
    'metric.sonarqube.securityReviewRating.title':
      'SonarQube のセキュリティーレビュー評価',
    'notFound.altText': 'ページが見つかりません',
    'notFound.contactSupport': 'サポートにお問い合わせください',
    'notFound.description':
      'このリポジトリーの docs ディレクトリーのルートに {{indexFile}} ファイルを追加することをお試しください。',
    'notFound.goBack': '戻る',
    'notFound.readMore': '続きを読む',
    'notFound.title': '404 該当するページが見つかりませんでした',
    'permissionRequired.altText': '権限が必要',
    'permissionRequired.button': '続きを読む',
    'permissionRequired.description':
      'スコアカードプラグインを表示するには、管理者に連絡して {{permission}} 権限を付与してもらうよう依頼してください。',
    'permissionRequired.title': '権限がありません',
    'thresholds.elite': 'Elite',
    'thresholds.entities_one': '{{count}} 個のエンティティー',
    'thresholds.entities_other': '{{count}} 個のエンティティー',
    'thresholds.error': 'エラー',
    'thresholds.exist': '存在する',
    'thresholds.low': '低',
    'thresholds.medium': '中',
    'thresholds.missing': 'なし',
    'thresholds.noEntities': '{{category}} 状態のエンティティーはありません',
    'thresholds.success': '成功',
    'thresholds.warning': '警告',
  },
});

export default scorecardTranslationJa;
