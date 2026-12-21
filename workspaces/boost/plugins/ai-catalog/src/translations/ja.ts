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
 * ja translation for plugin.ai-catalog.
 * @public
 */
const aiCatalogTranslationJa = createTranslationMessages({
  ref: aiCatalogTranslationRef,
  messages: {
    'chat.welcomeTitle': 'エージェントとチャット',
    'chat.welcome': 'エージェントを選び、質問を入力してください。',
    'chat.welcomeAgent': '{{title}} とチャット',
    'chat.welcomeSelected':
      '質問を入力して、このエージェントとの会話を開始してください。',
    'chat.aiNoticeTitle': '重要',
    'chat.aiNotice':
      'この機能は AI 技術を使用しています。個人情報やその他の機密情報を入力しないでください。',
    'chat.accuracyFootnote':
      'AI が生成した回答は不正確な場合があります。重要な情報は確認してください。',
    'chat.selectAgent': 'エージェントを選択',
    'chat.messagePlaceholder': '質問を入力',
    'chat.send': '送信',
    'chat.agentLoadError': 'エージェントを読み込めませんでした',
    'chat.noAgents': '利用できるチャットエージェントはありません',
    'chat.agentUnavailable':
      'このエージェントは利用できません。別のエージェントを選択してください。',
    'chat.noModel':
      'メッセージを送信する前に、このエージェントのモデルを設定してください。',
    'chat.useInChat': 'チャットで使用',
    'chat.moreActions': '{{title}} のその他のアクション',
    'chat.chatWithAgent': 'このエージェントとチャット',
    'chat.selectPlaceholder': 'チャットするエージェントを選択…',
    'chat.agentPlaceholder': '「{{title}}」とチャット…',
    'chat.copy': '回答をコピー',
    'chat.copied': '回答をコピーしました',
    'chat.copyError': '回答をコピーできませんでした',
    'chat.previewToolRunning': 'ポリシー検索をシミュレート中…',
    'chat.previewToolComplete': 'ポリシー検索のシミュレーションが完了しました',
    'chat.submitted': 'リクエストを受け付けました。',
    'chat.simulatedReply': 'シミュレーション応答',
    'chat.runError': '応答を完了できませんでした',
    'chat.resourcesTab': 'AI リソース',
    'chat.title': 'エージェントとチャット',
    'chat.history': 'チャット履歴',
    'chat.openHistory': '履歴を開く',
    'chat.closeHistory': '履歴を閉じる',
    'chat.newChat': '新しいチャット',
    'chat.untitled': '無題の会話',
    'chat.conversationActions': '{{title}} のアクション',
    'chat.delete': '削除',
    'chat.cancel': 'キャンセル',
    'chat.searchHistory': 'チャット履歴を検索',
    'chat.noHistoryMatch': '検索に一致する会話はありません',
    'chat.emptyHistory': '保存された会話はありません',
    'chat.listError': 'チャット履歴を読み込めませんでした',
    'chat.transcript': '会話の記録',
    'chat.openError': '会話を開けませんでした',
    'chat.loading': 'チャットを読み込み中',
    'chat.emptyConversation': 'この会話にメッセージはありません',
    'chat.deleteTitle': '会話を削除しますか？',
    'chat.deletePrompt': 'チャット履歴から「{{title}}」を削除しますか？',
    'chat.deleteError': '会話を削除できませんでした',
    'chat.accessDenied': 'エージェントチャットへのアクセス権がありません',
    'catalog.card.sourceTitle': 'ソース',
    'catalog.card.sourceAssetsTitle': 'このソースのアセット',
    'catalog.page.title': 'AIカタログ',
    'catalog.toolbar.allPrefix': 'すべて',
    'catalog.toolbar.search': '検索',
    'catalog.toolbar.viewGrid': 'カードビュー',
    'catalog.toolbar.viewTable': 'テーブルビュー',
    'catalog.toolbar.filters': 'フィルター',
    'catalog.filter.title': 'フィルター',
    'catalog.filter.all': 'すべて',
    'catalog.filter.type': 'タイプ',
    'catalog.filter.provider': 'プロバイダー',
    'catalog.filter.owner': 'オーナー',
    'catalog.filter.tag': 'タグ',
    'catalog.filter.clearAll': 'すべてクリア',
    'catalog.card.assetDetailsTitle': 'AIアセットの詳細',
    'catalog.card.descriptionLabel': '説明',
    'catalog.card.viewDetails': '{{title}} の詳細を表示',
    'catalog.card.tagsLabel': 'タグ',
    'catalog.card.providerLabel': 'プロバイダー',
    'catalog.card.usageTitle': '使用方法',
    'catalog.card.versionLabel': 'バージョン',
    'catalog.card.usageDownloadZip': 'ZIPをダウンロード',
    'catalog.card.usageViewSource': 'ソースを表示',
    'catalog.card.serverTypeLabel': 'サーバータイプ',
    'catalog.card.apiKeyLabel': 'APIキーが必要',
    'catalog.card.defaultModelLabel': 'デフォルトモデル',
    'catalog.card.rationaleLabel': '根拠',
    'catalog.card.disciplinesLabel': '分野',
    'catalog.card.categoriesLabel': 'カテゴリー',
    'catalog.card.relatedAgentsLabel': '関連エージェント',
    'catalog.card.ruleCategoryLabel': 'ルールカテゴリー',
    'catalog.card.toolsLabel': 'ツール',
    'catalog.card.remotesLabel': 'リモートエンドポイント',
    'catalog.card.definitionLabel': '定義',
    'catalog.card.modelsTitle': 'モデル',
    'catalog.card.modelTitle': 'モデル',
    'catalog.card.viewModels': 'すべてのモデルを表示',
    'catalog.card.modelsDialogTitle': '利用可能なモデル',
    'catalog.card.modelSearch': 'モデルを検索',
    'catalog.card.noModelsMatch': '検索に一致するモデルはありません。',
    'catalog.card.instructionsTitle': 'エージェントの指示',
    'catalog.card.handoffDescriptionTitle': 'ハンドオフの説明',
    'catalog.card.handoffTargetsTitle': 'ハンドオフ先',
    'catalog.card.ragEnabledLabel': 'RAG有効',
    'catalog.card.yes': 'はい',
    'catalog.card.no': 'いいえ',
    'catalog.table.name': '名前',
    'catalog.table.type': 'タイプ',
    'catalog.table.owner': 'オーナー',
    'catalog.table.provider': 'プロバイダー',
    'catalog.table.description': '説明',
    'catalog.empty.title': '利用可能なAIアセットはありません',
    'catalog.empty.description':
      'AIアセットは、カタログから公開または同期された後にここに表示されます。初回の読み込みには少し時間がかかる場合があります。',
    'catalog.empty.refresh': '更新',
    'catalog.empty.learnMore': '公開方法を学ぶ',
    'catalog.emptyFiltered.title': 'フィルターに一致するAIアセットはありません',
    'catalog.emptyFiltered.description':
      '検索条件やフィルター条件を調整して、お探しのものを見つけてください。',
    'catalog.emptyFiltered.clearFilters': 'フィルターをクリア',
    'catalog.error.title': 'AIアセットの読み込みに失敗しました',
    'catalog.error.description':
      'カタログへの接続中に問題が発生しました。ネットワーク接続を確認して、もう一度お試しください。',
    'catalog.error.retry': '再試行',
    'nav.aiCatalog': 'AIカタログ',
  },
});

export default aiCatalogTranslationJa;
