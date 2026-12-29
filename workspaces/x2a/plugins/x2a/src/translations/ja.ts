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
 * Japanese translation for plugin.x2a.
 * @public
 */
const x2aPluginTranslationJa = createTranslationMessages({
  ref: x2aPluginTranslationRef,
  full: true,
  messages: {
    'modelProfiles.default': 'システムのデフォルト',
    'modelProfiles.unknownProfile': '不明なプロファイル ({{profileId}})',
    'modelProfiles.loading': 'モデルプロファイルを読み込み中...',
    'modelProfiles.fetchError': 'モデルプロファイルを取得できませんでした',
    'modelProfiles.inheritProjectProfile': 'プロジェクトのプロファイルを使用',
    'modelProfiles.inheritedFromProject': 'プロジェクトから継承',
    'modelProfiles.currentProjectProfile':
      '現在のプロジェクトプロファイル: {{profile}}',
    'modelProfiles.model': 'モデル: {{model}}',
    'sidebar.x2a.title': 'Conversion Hub',
    'page.title': 'Conversion Hub',
    'page.subtitle':
      '既存の自動化を実稼働環境に対応した Ansible Playbook に非同期で変換する作業を開始し、その進捗を追跡します。',
    'projectPage.title': 'プロジェクト',
    'projectPage.deleteProject': 'このプロジェクトを削除する',
    'projectPage.actionsTooltip': 'クリックしてプロジェクト操作メニューを開く',
    'projectPage.deleteError': 'プロジェクトの削除に失敗しました',
    'projectPage.deleteConfirm.title': 'プロジェクト {{name}} を削除しますか?',
    'projectModulesCard.title': 'モジュール ({{count}})',
    'projectModulesCard.published': '公開済み',
    'initPhaseCard.title': '検出フェーズ',
    'modulePage.title': 'モジュールの詳細',
    'modulePage.modelProfile.label': 'モデルプロファイル',
    'modulePage.modelProfile.edit': 'モデルプロファイルを編集',
    'modulePage.modelProfile.editTitle': 'モデルプロファイルを編集',
    'modulePage.modelProfile.cancel': 'キャンセル',
    'modulePage.modelProfile.update': '更新',
    'modulePage.modelProfile.updateError':
      'モデルプロファイルを更新できませんでした',
    'modulePage.artifacts.title': 'レビュー対象のアーティファクト',
    'modulePage.artifacts.migration_plan': 'プロジェクト全体の移行計画',
    'modulePage.artifacts.module_migration_plan': '分析に基づくモジュール計画',
    'modulePage.artifacts.migrated_sources': '移行済みソース',
    'modulePage.artifacts.editInCodespaces': 'Codespaces で編集',
    'modulePage.artifacts.ansible_project': 'AAP プロジェクト',
    'modulePage.artifacts.aap_config': 'AAP 設定ドラフト',
    'modulePage.artifacts.publishAapConfig': '設定を公開',
    'modulePage.artifacts.description':
      'これらのアーティファクトは変換プロセスによって生成されたものであり、レビューに使用できます。',
    'modulePage.phases.title': '移行フェーズ',
    'modulePage.phases.modelProfile': 'プロファイル名',
    'modulePage.phases.model': 'モデル',
    'modulePage.phases.modelNotRecorded': '未記録',
    'modulePage.phases.id': 'ID',
    'modulePage.phases.duration': '期間',
    'modulePage.phases.k8sJobName': 'Kubernetes ジョブ名',
    'modulePage.phases.startedAt': '開始日時',
    'modulePage.phases.status': 'ステータス',
    'modulePage.phases.errorDetails': 'エラーの詳細',
    'modulePage.phases.copyToClipboard': 'クリップボードにコピー',
    'modulePage.phases.copyFailed': 'コピーに失敗しました',
    'modulePage.phases.copyUnavailable': 'コピーは利用できません',
    'modulePage.phases.statuses.notStarted': '開始前',
    'modulePage.phases.statuses.pending': '保留中',
    'modulePage.phases.statuses.running': '実行中',
    'modulePage.phases.statuses.success': '成功',
    'modulePage.phases.statuses.error': 'エラー',
    'modulePage.phases.statuses.cancelled': 'キャンセル済み',
    'modulePage.phases.resyncMigrationPlanInstructions':
      '移行計画と一致するようにモジュールリストを再同期してください。',
    'modulePage.phases.reanalyzeInstructions':
      'モジュール移行計画はすでに存在します。プロジェクト全体の移行計画が更新された場合は、変更を反映するために分析を再トリガーしてください。',
    'modulePage.phases.analyzeInstructions':
      '分析を実行する前に、まずプロジェクト全体の移行計画を確認してください。その内容に基づいてモジュールの分析が実行されます。',
    'modulePage.phases.migrateInstructions':
      '移行を実行する前に、モジュール移行計画を確認してください。移行プロセスでは、計画に基づいてソースコードを Ansible に変換します。',
    'modulePage.phases.remigrateInstructions':
      '移行済みソースはすでに存在しています。移行を再トリガーして、変換済みの Ansible コードを再作成してください。',
    'modulePage.phases.rerunMigrate': '移行済みソースの再作成',
    'modulePage.phases.publishInstructions':
      '公開する前に、移行済みソースを確認してください。公開プロセスを実行すると、変換済みのコードがターゲットリポジトリーにコミットされます。',
    'modulePage.phases.republishInstructions':
      'このモジュールはすでに公開されています。ターゲットリポジトリーを更新するために、公開を再トリガーしてください。',
    'modulePage.phases.rerunPublish': 'ターゲットリポジトリーへの再公開',
    'modulePage.phases.cancel': 'キャンセル',
    'modulePage.phases.runError': 'モジュールのフェーズを実行できませんでした',
    'modulePage.phases.cancelError':
      'モジュールのフェーズをキャンセルできませんでした',
    'modulePage.phases.commitId': '最終コミット ID',
    'modulePage.phases.viewLog': 'ログを表示する',
    'modulePage.phases.hideLog': 'ログを非表示にする',
    'modulePage.phases.noLogsAvailable': 'ログはまだ利用できません...',
    'modulePage.phases.logWaitingForStream':
      'クラスターからのログ出力を待っています...',
    'modulePage.phases.telemetry.title': 'テレメトリー',
    'modulePage.phases.telemetry.noTelemetryAvailable':
      'テレメトリーデータは利用できません',
    'modulePage.phases.telemetry.agentName': 'エージェント名',
    'modulePage.phases.telemetry.duration': '期間',
    'modulePage.phases.telemetry.inputTokens': '入力トークン',
    'modulePage.phases.telemetry.outputTokens': '出力トークン',
    'modulePage.phases.telemetry.toolCalls': 'ツール呼び出し回数',
    'table.columns.name': '名前',
    'table.columns.status': 'ステータス',
    'table.columns.statusSortDisabledTooltip':
      'プロジェクト数が {{threshold}} を超えている場合、ステータスによる並べ替えは利用できません',
    'table.columns.targetRepo': 'ターゲットリポジトリー',
    'table.columns.createdAt': '作成日時',
    'table.actions.deleteProject': 'プロジェクトの削除',
    'table.actions.retriggerInit': 'プロジェクト初期化フェーズの再トリガー',
    'table.actions.expandAll': 'すべての行を展開する',
    'table.actions.collapseAll': 'すべての行を折りたたむ',
    'table.actions.expandRow': '行を展開する',
    'table.actions.collapseRow': '行を折りたたむ',
    'table.projectsCount': 'プロジェクト ({{count}})',
    'table.searchPlaceholder': 'プロジェクトを検索',
    'common.newProject': '新しいプロジェクト',
    'emptyPage.noConversionInitiatedYet': '変換はまだ開始されていません',
    'emptyPage.noConversionInitiatedYetDescription':
      '既存の自動化を実稼働環境対応の Ansible に変換する作業を開始し、その進捗を追跡します',
    'emptyPage.startFirstConversion': '最初の変換の開始',
    'emptyPage.notAllowedTitle': 'アクセス拒否',
    'emptyPage.notAllowedDescription':
      '変換プロジェクトへのアクセスが許可されていません。',
    'bulkRun.projectAction': 'すべてのモジュールの実行',
    'bulkRun.globalAction': 'すべて実行',
    'bulkRun.projectPageAction': 'すべてのモジュールの実行',
    'bulkRun.projectConfirm.title':
      '"{{name}}" プロジェクト内のすべてのモジュールを実行しますか?',
    'bulkRun.cancel': 'キャンセル',
    'bulkRun.errorProject':
      'プロジェクト "{{name}}" のモジュールの実行に失敗しました',
    empty: '-',
    'adversarialAgentsPage.addAgent': 'エージェントを追加する',
    'adversarialAgentsPage.deleteConfirm.title':
      'エージェント "{{name}}" を削除しますか?',
    'adversarialAgentsPage.notAllowed':
      '敵対的エージェントを管理する権限がありません。',
    'adversarialAgentsPage.subtitle':
      'セキュリティー、機能上のギャップ、および正確性の問題に関して移行出力をレビューする AI エージェントを管理します。',
    'adversarialAgentsPage.table.createdAt': '作成済み',
    'adversarialAgentsPage.table.createdBy': '作成者',
    'adversarialAgentsPage.table.critical': '重大',
    'adversarialAgentsPage.table.deleteAgent': 'エージェントの削除',
    'adversarialAgentsPage.table.editAgent': 'エージェントを編集する',
    'adversarialAgentsPage.table.fetchError':
      '敵対的エージェントの取得に失敗しました',
    'adversarialAgentsPage.table.name': '名前',
    'adversarialAgentsPage.table.noAgents':
      '敵対的エージェントはまだ定義されていません。',
    'adversarialAgentsPage.table.phases': 'フェーズ',
    'adversarialAgentsPage.table.prompt': 'プロンプト',
    'adversarialAgentsPage.table.severity': '重大度',
    'adversarialAgentsPage.table.warning': '警告',
    'adversarialAgentsPage.title': '敵対的エージェント',
    'editProjectDialog.cancel': 'キャンセル',
    'editProjectDialog.nameRequired': '名前は必須です',
    'editProjectDialog.ownerChangeConfirm': '所有権の譲渡',
    'editProjectDialog.ownerChangeWarning':
      'オーナーを変更すると、あなたの権限が新しいオーナーに適用されていない場合、このプロジェクトへのアクセス権を失う可能性があります。管理者は必要に応じてアクセス権を復元できます。',
    'editProjectDialog.ownerChangeWarningTitle': '所有権の譲渡を確認する',
    'editProjectDialog.ownerFormatHint':
      'Backstage エンティティー参照である必要があります (例: user:default/name または group:default/team)',
    'editProjectDialog.title': 'プロジェクトを編集する',
    'editProjectDialog.update': '更新',
    'editProjectDialog.updateError': 'プロジェクトの更新に失敗しました',
    'modulePage.phases.adversarialAgentLabel': '敵対的',
    'modulePage.phases.adversarialAgents.loadingError':
      '敵対的エージェントの読み込みに失敗しました',
    'modulePage.phases.adversarialAgents.noAgentsAvailable':
      'このフェーズでは、敵対的エージェントは利用できません。敵対的エージェントのページでエージェントを作成します。',
    'modulePage.phases.adversarialAgents.placeholder':
      'エージェントを選択します…',
    'modulePage.phases.adversarialAgents.title': '敵対的エージェント',
    'modulePage.phases.adversarialCriticalAgentsWarning':
      '重大な敵対的エージェントは設定済みですが、このフェーズでは実行されていません。',
    'modulePage.phases.adversarialCriticalFindings': '重大な検出事項',
    'modulePage.phases.adversarialNoRuns': 'まだ実行されていません',
    'modulePage.phases.adversarialReview': '敵対的レビュー',
    'modulePage.phases.adversarialRunError':
      '敵対的レビューの開始に失敗しました',
    'modulePage.phases.adversarialRunning': '敵対的レビューを実行中…',
    'modulePage.phases.adversarialWarningFindings': '警告レベルの検出事項',
    'modulePage.phases.attempts': '試み',
    'modulePage.phases.runAdversarialReview': '敵対的レビューを実行する',
    'modulePage.phases.staleInstructions':
      'アップストリームのフェーズが再実行されたため、このフェーズの結果は古くなっています。更新するには再実行します。',
    'modulePage.phases.statuses.stale': '古くなった状態',
    'modulePage.phases.telemetry.totalInputTokens': '入力トークン合計',
    'modulePage.phases.telemetry.totalOutputTokens': '出力トークン合計',
    'modulePage.phases.totalElapsed': '経過時間合計',
    'projectModulesCard.spinner':
      'ディスカバリーフェーズを実行し、移行計画からモジュールリストを更新しています…',
    'resyncMigrationPlan.action': '移行計画を再同期する',
    'resyncMigrationPlan.confirm.title':
      '"{{name}}" の移行計画を再同期しますか?',
    'resyncMigrationPlan.error':
      'プロジェクト "{{name}}" の移行計画の再同期に失敗しました',
    'resyncMigrationPlan.running':
      '移行計画からモジュールリストを再同期しています…',
    'rulesPage.addRule': 'ルールを追加する',
    'rulesPage.deleteConfirm.title': 'ルール "{{title}}" を削除しますか?',
    'rulesPage.manageRules': 'ルールを管理する',
    'rulesPage.notAllowed': 'ルールを管理する権限がありません。',
    'rulesPage.subtitle':
      'プロジェクト作成時に提示される受諾必須のルールを管理します。',
    'rulesPage.table.createdAt': '作成済み',
    'rulesPage.table.deleteRule': 'ルールを削除する',
    'rulesPage.table.description': '説明',
    'rulesPage.table.editRule': 'ルールを編集する',
    'rulesPage.table.id': 'ID',
    'rulesPage.table.noRules': '定義されているルールはまだありません。',
    'rulesPage.table.optional': '任意',
    'rulesPage.table.required': '必須',
    'rulesPage.table.title': 'タイトル',
    'rulesPage.title': '変換ルール',
    'adversarialAgentsPage.deleteConfirm.cancel': 'キャンセル',
    'adversarialAgentsPage.deleteConfirm.confirm': '削除',
    'adversarialAgentsPage.deleteConfirm.deleteError':
      'エージェントの削除に失敗しました',
    'adversarialAgentsPage.deleteConfirm.message': 'この操作は元に戻せません。',
    'adversarialAgentsPage.dialog.cancel': 'キャンセル',
    'adversarialAgentsPage.dialog.createError':
      'エージェントの作成に失敗しました',
    'adversarialAgentsPage.dialog.createTitle': '敵対的エージェントを作成する',
    'adversarialAgentsPage.dialog.criticalField': '重大エージェント',
    'adversarialAgentsPage.dialog.criticalHelper':
      '重大エージェントは重大レベルの検出を、非重大エージェントは警告レベルの検出を生成します',
    'adversarialAgentsPage.dialog.editTitle': '敵対的エージェントを編集する',
    'adversarialAgentsPage.dialog.nameField': '名前',
    'adversarialAgentsPage.dialog.namePlaceholder': '例: 特権昇格チェック',
    'adversarialAgentsPage.dialog.nameValidation':
      '名前は 3 文字以上 100 文字以内で入力する必要があります',
    'adversarialAgentsPage.dialog.phaseAnalyze': '分析',
    'adversarialAgentsPage.dialog.phaseMigrate': '移行',
    'adversarialAgentsPage.dialog.phasesField': 'ワークフローのフェーズ',
    'adversarialAgentsPage.dialog.phasesHelper':
      'このエージェントが実行されるワークフローフェーズを選択します',
    'adversarialAgentsPage.dialog.phasesValidation':
      '少なくとも 1 つのフェーズが必要です',
    'adversarialAgentsPage.dialog.promptCharacterCount':
      '/5000 文字 (最小 50 文字)',
    'adversarialAgentsPage.dialog.promptField': 'プロンプト',
    'adversarialAgentsPage.dialog.promptHelper':
      '調査対象と調査結果の報告方法について具体的に記述してください (50-5000 文字)',
    'adversarialAgentsPage.dialog.promptPlaceholder':
      'このエージェントが確認すべき項目を記述してください...',
    'adversarialAgentsPage.dialog.save': '保存',
    'adversarialAgentsPage.dialog.updateError':
      'エージェントの更新に失敗しました',
    'adversarialAgentsPage.manageAdversarialAgents':
      '敵対的エージェントを管理する',
    'artifact.types.adversarial_report': '敵対的レポート',
    'artifact.types.adversarial_report_json': '敵対的レポート (JSON)',
    'module.statuses.removed': '削除済み',
    'module.statuses.stale': '古くなった状態',
    'module.summary.removed': '削除済み',
    'project.dirName': 'ディレクトリー名',
    'project.ownedBy': '所有者',
    'projectDetailsCard.dirName': 'ディレクトリー名',
    'projectDetailsCard.edit': '編集',
    'projectDetailsCard.ownedBy': '所有者',
    'resyncMigrationPlan.confirm.confirmButton': '再同期',
    'resyncMigrationPlan.confirm.message':
      'これにより、移行計画が対象リポジトリーから再読み込みされ、それに応じてモジュールリストが更新されます。新しいモジュールが追加され、計画に含まれなくなったモジュールは削除済みとしてマークされます。モジュールを削除するなど、ドキュメントに変更を加える場合は、ドキュメントの整合性が保たれていることを確認してください。',
    'resyncMigrationPlan.confirm.warning':
      '削除済みとしてマークされたモジュールは、ジョブ履歴を保持しますが、新たなフェーズ実行の対象から外れます。削除されたモジュールについては、移行計画に再度追加しない限り、この操作を取り消すことはできません。',
    'resyncMigrationPlan.errorStart': '移行計画の再同期を開始できませんでした',
    'rulesPage.deleteConfirm.cancel': 'キャンセル',
    'rulesPage.deleteConfirm.confirm': '削除',
    'rulesPage.deleteConfirm.deleteError': 'ルールの削除に失敗しました',
    'rulesPage.deleteConfirm.message':
      'このルールは完全に削除されます。このルールをすでに受け入れている既存プロジェクトには影響はありません。',
    'rulesPage.dialog.cancel': 'キャンセル',
    'rulesPage.dialog.createError': 'ルールの作成に失敗しました',
    'rulesPage.dialog.createTitle': 'ルールを作成する',
    'rulesPage.dialog.descriptionField': '説明',
    'rulesPage.dialog.editTitle': 'ルールを編集する',
    'rulesPage.dialog.requiredField': 'すべてのプロジェクトで必須です',
    'rulesPage.dialog.save': '保存',
    'rulesPage.dialog.titleField': 'タイトル',
    'rulesPage.dialog.updateError': 'ルールの更新に失敗しました',
    'rulesPage.dialog.descriptionCharCount': '{{count}} / {{max}} 文字',
    'rulesPage.dialog.descriptionTooLong':
      '説明は{{max}}文字以内で入力してください（現在{{count}}文字）。',
    'scaffolder.repoUrlPicker.pickerUnavailable':
      'リポジトリピッカーを読み込めませんでした。これはプラグインの互換性の問題です。報告してください。',
    'scaffolder.repoUrlPicker.authError':
      '{{provider}} のアクセストークンを取得できませんでした: {{error}}。このインスタンス用に「{{provider}}」認証プロバイダーが設定されているか確認してください。',
    'scaffolder.repoUrlPicker.authRetry': '再試行',
    'scaffolder.repoUrlPicker.hostsHiddenUnset':
      '{{provider}} のホストは表示されません ({{hosts}}): {{provider}} のサインイン用のホストが設定されていません。管理者が {{configKey}} を設定する必要があります。',
    'scaffolder.repoUrlPicker.hostsHiddenOther':
      '{{authHost}} 以外の {{provider}} のホストは表示されません ({{hosts}}): {{provider}} のサインインは {{authHost}} 専用に設定されています。',
    'scaffolder.repoUrlPicker.hostsHiddenNotListed':
      '{{provider}} のホストは表示されません ({{hosts}}): {{provider}} のサインインは {{authHost}} 用に設定されていますが、このホストは統合設定に含まれていません。',
    'scaffolder.repoUrlPicker.hostRefusedOther':
      '{{provider}} のサインインは {{host}} ではなく {{authHost}} 用に設定されています。そのアクセストークンは他のホストには送信されません。',
    'scaffolder.repoUrlPicker.hostRefusedUnset':
      '{{provider}} のサインイン用のホストが設定されていないため、{{host}} には {{provider}} のアクセストークンを使用できません。管理者が {{configKey}} を設定する必要があります。',
    'scaffolder.rulesAcceptance.fetchError': 'ルールの取得に失敗しました',
    'scaffolder.rulesAcceptance.loadingRules': 'ルールの読み込み中...',
    'scaffolder.rulesAcceptance.noRulesConfigured':
      'ルールは設定されていません。',
    'scaffolder.rulesAcceptance.required': '必須',
    'scaffolder.rulesAcceptance.readMore': '続きを読む',
    'scaffolder.rulesAcceptance.close': '閉じる',
    'projectPage.deleteConfirm.message':
      'このプロジェクトと、そのすべてのモジュールおよびジョブが完全に削除されます。この操作は元に戻せません。ターゲットリポジトリーに保存されたアーティファクトは保持されます。',
    'projectPage.deleteConfirm.cancel': 'キャンセル',
    'projectPage.deleteConfirm.confirm': '削除',
    'projectTable.deleteError': 'プロジェクトの削除に失敗しました',
    'projectDetailsCard.title': 'プロジェクトの詳細',
    'projectDetailsCard.name': '名前',
    'projectDetailsCard.status': 'ステータス',
    'projectDetailsCard.description': '説明',
    'projectDetailsCard.sourceRepo': 'ソースリポジトリー',
    'projectDetailsCard.targetRepo': 'ターゲットリポジトリー',
    'projectDetailsCard.modelProfile': 'モデルプロファイル',
    'projectModulesCard.noModules': 'モジュールはまだ見つかりません...',
    'projectModulesCard.toReview': 'レビュー',
    'modulePage.phases.rerunAnalyze': '分析の再実行',
    'modulePage.phases.runAnalyze': 'モジュール移行計画の作成',
    'modulePage.phases.runMigrate': 'モジュールソースの移行',
    'modulePage.phases.runPublish': 'ターゲットリポジトリーへの公開',
    'modulePage.phases.adversarialCompleted': '完了',
    'modulePage.phases.adversarialNoFindings': '検出事項なし',
    'modulePage.phases.adversarialResult': '結果',
    'portfolio.noModules': 'モジュールはまだ検出されていません。',
    'portfolio.published': '{{m}} 個中 {{n}} 個のモジュールが公開済み',
    'portfolio.modulesInError': 'エラー状態のモジュール: {{count}} 個',
    'portfolio.inputTokens': '入力トークン: {{count}}',
    'portfolio.outputTokens': '出力トークン: {{count}}',
    'portfolio.expand': 'ポートフォリオの概要を展開する',
    'portfolio.collapse': 'ポートフォリオの概要を折りたたむ',
    'portfolio.modules': 'モジュール',
    'portfolio.projects': 'プロジェクト',
    'table.columns.inError': 'エラーあり',
    'table.columns.inErrorSortDisabledTooltip':
      'プロジェクト数が {{threshold}} を超えている場合、モジュールエラーによる並べ替えは利用できません',
    'table.columns.sourceRepo': 'ソースリポジトリー',
    'project.description': '説明',
    'project.id': 'ID',
    'project.statuses.none': '-',
    'project.statuses.created': '作成済み',
    'project.statuses.initializing': '初期化中',
    'project.statuses.initialized': '初期化済み',
    'project.statuses.inProgress': '進行中',
    'project.statuses.completed': '完了',
    'project.statuses.failed': '失敗',
    'project.noModules': 'モジュールはまだ見つかりません...',
    'bulkRun.projectConfirm.message':
      'これにより、このプロジェクト内で現在の状態が実行可能なすべてのモジュールに対して、次の移行フェーズがトリガーされます。この操作を実行する前に、ターゲットリポジトリー内の必要なアーティファクトをすべてレビューしたことを確認してください。対象外のモジュールはスキップされます。',
    'bulkRun.globalConfirm.title':
      '対象となるすべてのプロジェクトとモジュールを実行しますか?',
    'bulkRun.globalConfirm.message':
      'これにより、現在のページに表示されていないプロジェクトを含め、書き込みアクセス権があるすべてのプロジェクトの対象モジュールに対して、次の移行フェーズがトリガーされます。この操作を実行する前に、ターゲットリポジトリー内の必要なアーティファクトをすべてレビューしたことを確認してください。',
    'bulkRun.globalConfirm.messageInitRetrigger':
      '一部のプロジェクトは初期化フェーズの再実行の対象です。それらの検出フェーズも再トリガーされます。',
    'bulkRun.globalConfirm.noInitEligible':
      '現在、初期化フェーズの再実行の対象となるプロジェクトはありません。',
    'bulkRun.globalConfirm.userPromptLabel':
      '初期化の再トリガー用のユーザープロンプト (任意)',
    'bulkRun.globalConfirm.userPromptPlaceholder':
      '初期化フェーズの再トリガーが必要なプロジェクトがある場合、このプロンプトを使用して変換をカスタマイズします…',
    'bulkRun.projectPageConfirm.title':
      '"{{name}}" 内のすべてのモジュールを実行しますか?',
    'bulkRun.projectPageConfirm.message':
      'これにより、このプロジェクト内で現在の状態が実行可能なすべてのモジュールに対して、次の移行フェーズがトリガーされます。この操作を実行する前に、ターゲットリポジトリー内の必要なアーティファクトをすべてレビューしたことを確認してください。対象外のモジュールはスキップされます。',
    'bulkRun.confirm': 'すべて実行',
    'bulkRun.errorModuleStart':
      'モジュール "{{moduleName}}" のフェーズ "{{phase}}" の開始に失敗しました',
    'bulkRun.errorGlobal': '一括操作の実行に失敗しました',
    'retriggerInit.confirm.title':
      '"{{name}}" の初期化フェーズを再トリガーしますか?',
    'retriggerInit.confirm.message':
      'これにより、プロジェクトの検出フェーズが再トリガーされ、新しい初期化ジョブが開始されます。以前の初期化結果はすべて置き換えられます。',
    'retriggerInit.confirm.userPromptLabel': 'ユーザープロンプト (任意)',
    'retriggerInit.confirm.userPromptPlaceholder':
      '変換に関する追加の指示を入力してください…',
    'retriggerInit.confirm.confirmButton': '再トリガー',
    'retriggerInit.firstTrigger.title':
      '"{{name}}" の初期化フェーズをトリガーしますか?',
    'retriggerInit.firstTrigger.message':
      '確定すると、このプロジェクトの検出フェーズが開始されます。ソースおよびターゲットの SCM トークンの入力を求められる場合があります。',
    'retriggerInit.firstTrigger.userPromptLabel': 'ユーザープロンプト (任意)',
    'retriggerInit.firstTrigger.userPromptPlaceholder':
      '変換に関する追加の指示を入力してください…',
    'retriggerInit.firstTrigger.confirmButton': '初期化フェーズをトリガーする',
    'retriggerInit.error':
      'プロジェクト "{{name}}" の初期化の再トリガーに失敗しました',
    'retriggerInit.errorStart': 'プロジェクトの初期化を開始できませんでした',
    'module.phases.init': '初期化',
    'module.phases.none': '-',
    'module.phases.analyze': '分析',
    'module.phases.migrate': '移行',
    'module.phases.publish': '公開',
    'module.phases.adversarial-analyze': '敵対的分析',
    'module.phases.adversarial-migrate': '敵対的移行',
    'module.summary.total': '合計',
    'module.summary.finished': '完了',
    'module.summary.waiting': '待機中',
    'module.summary.pending': '保留中',
    'module.summary.running': '実行中',
    'module.summary.error': 'エラー',
    'module.summary.cancelled': 'キャンセル済み',
    'module.summary.toReview_one':
      'レビュー対象のアーティファクトがあるモジュール: {{count}} 個',
    'module.summary.toReview_other':
      'レビュー対象のアーティファクトがあるモジュール: {{count}} 個',
    'module.actions.runNextPhase': '次の {{phase}} フェーズを実行する',
    'module.actions.cancelPhase': '{{phase}} フェーズをキャンセルする',
    'module.actions.cancelPhaseError':
      'モジュールのフェーズをキャンセルできませんでした',
    'module.actions.runNextPhaseError':
      'モジュールの次のフェーズを実行できませんでした',
    'module.currentPhase': '現在のフェーズ',
    'module.lastUpdate': '最終更新',
    'module.notStarted': '開始前',
    'module.name': '名前',
    'module.status': 'ステータス',
    'module.sourcePath': 'ソースパス',
    'module.artifacts': 'アーティファクト',
    'module.statuses.none': '-',
    'module.statuses.pending': '保留中',
    'module.statuses.running': '実行中',
    'module.statuses.success': '成功',
    'module.statuses.error': 'エラー',
    'module.statuses.cancelled': 'キャンセル済み',
    'artifact.types.migration_plan': 'プロジェクト移行計画',
    'artifact.types.module_migration_plan': 'モジュール移行計画',
    'artifact.types.migrated_sources': '移行済みソース',
    'artifact.types.project_metadata': 'プロジェクトメタデータ',
    'artifact.types.ansible_project': 'AAP プロジェクト',
    'artifact.types.aap_config': 'AAP 設定ドラフト',
    'time.duration.daysAndHours': '{{days}} 日 {{hours}} 時間',
    'time.duration.daysOnly': '{{days}} 日',
    'time.duration.hoursAndMinutes': '{{hours}} 時間 {{minutes}} 分',
    'time.duration.hoursOnly': '{{hours}} 時間',
    'time.duration.minutesAndSeconds': '{{minutes}} 分 {{seconds}} 秒',
    'time.duration.secondsOnly': '{{seconds}} 秒',
    'time.ago.daysAndHours': '{{days}} 日 {{hours}} 時間前',
    'time.ago.daysOnly': '{{days}} 日前',
    'time.ago.hoursAndMinutes': '{{hours}} 時間 {{minutes}} 分前',
    'time.ago.hoursOnly': '{{hours}} 時間前',
    'time.ago.minutes': '{{minutes}} 分前',
    'time.ago.lessThanMinute': '1 分未満前',
    'time.jobTiming.noStartTime': '-',
    'time.jobTiming.running': '{{duration}} 実行中',
    'time.jobTiming.finished': '{{timeAgo}}に完了 (所要時間: {{duration}})',
    'adversarialAgentsPage.dialog.templatesTitle': 'テンプレート',
    'adversarialAgentsPage.dialog.useTemplate': 'これを使用',
  },
});

export default x2aPluginTranslationJa;
