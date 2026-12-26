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

import { intelligentAssistantTranslationRef } from './ref';

/**
 * Japanese translation for plugin.intelligent-assistant.
 * @public
 */
const intelligentAssistantTranslationJa = createTranslationMessages({
  ref: intelligentAssistantTranslationRef,
  full: true,
  messages: {
    'aria.chatHistoryMenu': 'チャット履歴メニュー',
    'modelSelector.visionScreenshot.line1': '画像分析に対応しています。',
    'modelSelector.visionScreenshot.line2':
      'メッセージにスクリーンショットが含まれます。',
    'modelSelector.visionScreenshot.ariaLabel':
      'ビジョンモデルのスクリーンショットコンテキスト',
    'modelSelector.disabledTooltip':
      '各チャットセッションは、1 つのモデルのみをサポートします。モデルを切り替えるには、新しいチャットを開きます。',
    'aria.chatbotSelector': 'チャットボットセレクター',
    'aria.close': 'チャットボットを閉じる',
    'aria.closeDrawerPanel': 'ドロワーパネルを閉じる',
    'aria.important': '重要',
    'aria.options.label': 'オプション',
    'aria.resize': 'サイズ変更',
    'aria.scroll.down': '一番下に戻る',
    'aria.scroll.up': '一番上に戻る',
    'aria.search.placeholder': '検索',
    'aria.searchPreviousConversations': '以前の会話の検索',
    'attach.menu.description':
      'JSON、YAML、または TXT ファイルをアタッチします',
    'attach.menu.title': '割り当て',
    'button.newChat': '新しいチャット',
    'chatbox.emptyState.noPinnedChats':
      'チャットをピン留めして上部に固定します',
    'chatbox.emptyState.noRecentChats': '最近のチャットがありません',
    'chatbox.emptyState.noResults.body':
      '検索クエリーを調整して再試行してください。スペルを確認するか、より一般的な用語をお試しください。',
    'chatbox.emptyState.noResults.title': '結果が見つかりません',
    'chatbox.fileUpload.failed': 'ファイルのアップロードに失敗しました',
    'chatbox.fileUpload.infoText':
      'サポートされているファイルの種類は、.txt、.yaml、.json です。最大ファイルサイズは 25 MB です。',
    'chatbox.header.title': 'Developer Hub Intelligent Assistant',
    'chatbox.message.placeholder': 'プロンプトを入力してください。',
    'skills.title': 'スキル',
    'skills.loading': 'スキルを読み込み中...',
    'skills.noMatch': '一致するスキルが見つかりません。',
    'skills.empty': '利用可能なスキルはありません。',
    'skills.error': 'スキルを読み込めません。チャットは引き続き利用できます。',
    'skills.permissionDenied':
      'スキルにアクセスする権限がありません。チャットは引き続き利用できます。',
    'chatbox.provider.other': 'その他',
    'chatbox.search.placeholder': '検索',
    'chatbox.welcome.description': '今日は何をお手伝いしましょうか?',
    'chatbox.welcome.greeting': 'こんにちは、{{userName}}',
    'common.cancel': 'キャンセル',
    'common.close': '閉じる',
    'common.loading': '読み込み中',
    'common.noSearchResults': '検索に一致する結果がありません',
    'common.readMore': '続きを読む',
    'common.retry': '再試行してください',
    'conversation.addToPinnedChats': '固定',
    'conversation.announcement.responseStopped': '応答が停止しました。',
    'conversation.stream.error':
      '応答の生成中に問題が発生しました。もう一度お試しください。',
    'conversation.announcement.userMessage':
      'ユーザーからのメッセージ: {{prompt}}。ボットからのメッセージを読み込んでいます。',
    'conversation.category.pinnedChats': 'ピン留めされたチャット',
    'conversation.category.recent': 'チャット',
    'conversation.category.savedPrompts': '保存済みプロンプト',
    'conversation.delete': '削除',
    'conversation.delete.confirm.action': '削除',
    'conversation.delete.confirm.message':
      'このチャットはここに表示されなくなります。これにより、アクティビティーからプロンプト、応答、フィードバックなどの関連するアクティビティーも削除されます。',
    'conversation.delete.confirm.title': '"{{chatName}}" を削除しますか?',
    'conversation.removeFromPinnedChats': '固定解除',
    'conversation.rename': '名前の変更',
    'conversation.rename.confirm.action': '名前の変更',
    'conversation.rename.confirm.title': 'チャットの名前を変更しますか?',
    'conversation.rename.placeholder': 'チャット名',
    disclaimer:
      'この機能は AI テクノロジーを使用します。入力内容に個人情報やその他の機密情報を含めないでください。やり取りの内容は、Red Hat の製品やサービスを改善するために使用される場合があります。',
    'error.context.fileAttachment':
      'useFileAttachmentContext は FileAttachmentContextProvider 内で使用する必要があります',
    'feedback.completion.body':
      'ご回答を受け取りました。ご意見をお聞かせいただきありがとうございました!',
    'feedback.completion.title': 'フィードバックを送信しました',
    'feedback.form.submitWord': '送信',
    'feedback.form.textAreaPlaceholder':
      'その他ご意見をお聞かせください (任意)',
    'feedback.form.title': 'なぜこの評価を選んだのですか?',
    'feedback.quickResponses.negative.didntAnswer':
      '質問に対する答えが得られなかった',
    'feedback.quickResponses.negative.hardToUnderstand': 'わかりにくい',
    'feedback.quickResponses.negative.notHelpful': '役に立たない',
    'feedback.quickResponses.positive.easyToUnderstand': 'わかりやすい',
    'feedback.quickResponses.positive.helpful': '情報が役に立つ',
    'feedback.quickResponses.positive.resolvedIssue': '問題が解決した',
    'feedback.tooltips.badResponse': '回答内容が悪い',
    'feedback.tooltips.copied': 'コピー済み',
    'feedback.tooltips.copy': 'コピー',
    'feedback.tooltips.goodResponse': '回答内容が良い',
    'feedback.tooltips.listen': '聞き取り',
    'feedback.tooltips.listening': '聞き取り中',
    'file.upload.error.alreadyExists': 'ファイルがすでに存在します。',
    'file.upload.error.fileTooLarge':
      'ファイルサイズが大きすぎます。ファイルサイズが 25 MB 未満であることを確認してください。',
    'file.upload.error.multipleFiles': '複数のファイルをアップロードしました。',
    'file.upload.error.readFailed':
      'ファイルの読み取りに失敗しました: {{errorMessage}}',
    'file.upload.error.unsupportedType':
      'サポートされていないファイルタイプです。サポートされているタイプは、.txt、.yaml、.json です。',
    'footer.accuracy.label':
      'Red Hat Developer Hub Intelligent Assistant は AI を使用します。誤りがないか確認してください。',
    'footer.accuracy.notebook.label':
      'AI のコンテンツは不正確な場合があります。使用前に確認してください。',
    'icon.lightspeed.alt': 'Intelligent Assistant アイコン',
    'lcore.loadError.description':
      'Intelligent Assistant のバックエンドはモデルリストを返しませんでした。サービスが稼働していてアクセス可能であることを確認してから、再試行してください。',
    'lcore.loadError.title': 'モデルを読み込めませんでした',
    'lcore.notConfigured.backendDocs':
      'Intelligent Assistant のバックエンドセットアップ',
    'lcore.notConfigured.description':
      'Intelligent Assistant には、登録済みの LLM が必要です。セットアップを完了するには、組織のプラットフォーム管理者に問い合わせてください。',
    'lcore.notConfigured.developerLightspeedDocs':
      'Developer Hub Intelligent Assistant の設定',
    'lcore.notConfigured.title': 'まず LLM を接続してください',
    'mcp.settings.closeAriaLabel': 'MCP 設定を閉じる',
    'mcp.settings.closeConfigureModalAriaLabel': '設定モーダルを閉じる',
    'mcp.settings.configureServerTitle': '{{serverName}} MCP サーバー設定',
    'mcp.settings.edit': '編集',
    'mcp.settings.editServerAriaLabel': '{{serverName}} の編集',
    'mcp.settings.enabled': '有効化済み',
    'mcp.settings.enterToken': 'トークンの入力',
    'mcp.settings.loading': 'MCP サーバーを読み込んでいます...',
    'mcp.settings.modalDescription':
      '認証情報は暗号化され、操作はお客様の正確な権限に基づいて実行されます。',
    'mcp.settings.modalDescriptionDcr':
      'このサーバーは動的クライアント登録 (DCR) を使用しています。トークンは Backstage のアイデンティティーを使用して自動的に発行されます — 手動でのトークン入力は不要です。',
    'mcp.settings.authenticationToken': '認証トークン',
    'mcp.settings.modal.authenticationHeading': '認証',
    'mcp.settings.modal.credentialMode.organization':
      '組織のデフォルトトークンを使用する',
    'mcp.settings.modal.credentialMode.organizationDescription':
      '管理者によって設定されたトークンを使用します。',
    'mcp.settings.modal.credentialMode.personal': '個人トークンを使用する',
    'mcp.settings.modal.toolsHeading': 'ツール ({{count}})',
    'mcp.settings.modal.loadingTools': 'ツールを読み込んでいます...',
    'mcp.settings.modal.fetchingStatus': 'ステータスを取得中...',
    'mcp.settings.modal.loadingStatus': '切断中...',
    'mcp.settings.modal.tokenRemovedWarning':
      'トークンは削除されました。この MCP サーバーを再度使用するには、新しいトークンを入力してください。',
    'mcp.settings.modal.noToolsAvailable': '利用できるツールはありません。',
    'mcp.settings.modal.toolsLoadFailed': 'ツールの読み込みに失敗しました。',
    'mcp.settings.modal.enabledDescription':
      'このサーバーはアクティブで、チャットで利用可能です。',
    'mcp.settings.modal.enabledDescriptionOff':
      'このサーバーは無効化されており、チャットは利用できません。',
    'mcp.settings.modal.enabledDescriptionTokenRequired':
      'このサーバーは現在無効化されています。有効化するためのトークンを入力します。',
    'mcp.settings.name': '名前',
    'mcp.settings.noneAvailable': '利用可能な MCP サーバーがありません。',
    'mcp.settings.personalAccessToken': 'Personal Access Token',
    'mcp.settings.removePersonalToken': '個人用トークンの削除',
    'mcp.settings.savedToken': '保存されたトークン',
    'mcp.settings.selectedCount': '{{selectedCount}}/{{totalCount}} を選択済み',
    'mcp.settings.status': 'ステータス',
    'mcp.settings.status.disabled': '無効',
    'mcp.settings.status.failed': '失敗',
    'mcp.settings.status.manyTools': '{{count}} 個のツール',
    'mcp.settings.status.oneTool': '{{count}} 個のツール',
    'mcp.settings.status.tokenRequired': 'トークンは必須です',
    'mcp.settings.status.unknown': '不明',
    'mcp.settings.tableAriaLabel': 'MCP サーバーの表',
    'mcp.settings.title': 'MCP サーバー',
    'mcp.settings.toggleServerAriaLabel': '{{serverName}} の切り替え',
    'mcp.settings.token.clearAriaLabel': 'トークン入力のクリア',
    'mcp.settings.token.connectionSuccessful': '接続成功',
    'mcp.settings.token.invalidCredentials':
      '認証情報が無効です。サーバーの URL とトークンを確認してください。',
    'mcp.settings.token.savingAndValidating':
      'トークンを保存して検証しています...',
    'mcp.settings.token.urlUnavailableForValidation':
      'サーバーの URL が利用できないため、トークンを検証できません。',
    'mcp.settings.token.validating': 'トークンを検証しています...',
    'mcp.settings.token.validationFailed':
      '検証に失敗しました。サーバーの URL とトークンを確認してください。',
    'menu.newConversation': '新しいチャット',
    'message.options.label': 'オプション',
    'modal.cancel': 'キャンセル',
    'modal.close': '閉じる',
    'modal.edit': '編集',
    'modal.save': '保存',
    'modal.title.edit': '添付ファイルの編集',
    'modal.title.preview': '添付ファイルのプレビュー',
    'notebook.document.rename': '名前の変更',
    'notebook.document.rename.tooltip': 'クリックして名前を変更する',
    'notebook.document.rename.error':
      '"{{documentName}}" の名前変更に失敗しました。',
    'notebook.document.rename.conflict': '名前はすでに存在します。',
    'notebook.document.rename.tooLong': '名前が長すぎます (最大 255 文字)。',
    'notebook.document.delete': '削除',
    'notebook.document.delete.action': '削除',
    'notebook.document.delete.description':
      'このノートブックから <documentName/> を削除してもよろしいですか?この操作は元に戻せません。',
    'notebook.document.delete.success':
      '"{{documentName}}" が正常に削除されました。',
    'notebook.document.delete.title': 'リソースを削除しますか?',
    'notebook.overwrite.modal.action': 'アップロード ({{count}})',
    'notebook.overwrite.modal.back': '戻る',
    'notebook.overwrite.modal.description':
      'このノートブックにはすでに {{duplicateCount}} 個のファイルが存在します。 重複にかかわらず、新たに {{newCount}} 個のリソースが追加されます。',
    'notebook.overwrite.modal.ignore': '重複ファイルを無視する',
    'notebook.overwrite.modal.replace': '既存のファイルを置き換える',
    'notebook.overwrite.modal.title': 'ファイルがすでに存在します',
    'notebook.overwrite.modal.title.one': 'ファイルがすでに存在します',
    'notebook.overwrite.modal.title.other': 'ファイルはすでに存在します',
    'notebook.overwrite.modal.description.one':
      'このノートブックにはすでに {{duplicateCount}} 個のファイルが存在します。 重複にかかわらず、新たに {{newCount}} 個のリソースが追加されます。',
    'notebook.overwrite.modal.description.other':
      'このノートブックにはすでに {{duplicateCount}} 個のファイルが存在します。 重複にかかわらず、新たに {{newCount}} 個のリソースが追加されます。',
    'notebook.upload.error.fileTooLarge':
      'アップロードエラー: ファイルサイズが 25 MB の制限を超えています。',
    'notebook.upload.error.tooManyFiles':
      'アップロードエラー: アップロードできるファイルは最大 {{max}} 件です。',
    'notebook.upload.error.unsupportedType':
      'アップロードエラー: 非対応形式のファイルが見つかりました。対応形式のファイルだけをアップロードしてください。',
    'notebook.upload.failed': '"{{fileName}}" のアップロードに失敗しました。',
    'notebook.upload.modal.addButton': '追加 ({{count}})',
    'notebook.upload.modal.addButtonEmpty': '追加',
    'notebook.upload.modal.browseButton': 'アップロード',
    'notebook.upload.modal.dragDropTitle':
      'ファイルをここにドラッグアンドドロップするか、クリックしてファイルを選択します',
    'notebook.upload.modal.infoText':
      '対応ファイル形式: .md、.txt、.pdf、.json、.yaml、.log',
    'notebook.upload.modal.maxFileSize': '最大ファイルサイズは 25 MB です。',
    'notebook.upload.modal.supportedFormats': '対応フォーマット:',
    'notebook.upload.modal.removeFile': '{{fileName}} の削除',
    'notebook.upload.modal.selectedFiles':
      '{{count}} / {{max}} 個のファイルを選択済み',
    'notebook.upload.modal.separator': 'または',
    'notebook.create.modal.title': '新しいノートブックを作成',
    'notebook.create.modal.nameLabel': 'ノートブック名',
    'notebook.create.modal.createButton': '作成',
    'notebook.create.modal.createButtonWithCount': '作成 ({{count}})',
    'notebook.create.modal.clearName': 'ノートブック名をクリア',
    'notebook.create.error.generic':
      'ノートブックの作成に失敗しました。もう一度お試しください。',
    'notebook.upload.modal.title': 'リソースを追加する',
    'notebook.view.close': 'ノートブックを閉じる',
    'notebook.view.documents.add': '追加',
    'notebook.view.documents.count_zero': 'リソースなし',
    'notebook.view.documents.count_one': '{{count}} 個のリソース',
    'notebook.view.documents.count_other': '{{count}} 個のリソース',
    'notebook.view.documents.maxReached':
      '最大 10 個のリソースが許可されます。新しいリソースをアップロードするには、リソースを削除してください。',
    'notebook.view.documents.uploading': 'リソースをアップロードする',
    'notebook.view.documents.uploadsInProgress':
      'リソースを追加する前に、現在のアップロードが完了するまでお待ちください。',
    'notebook.view.input.disabledTooltip':
      'チャットを始めるには、読み込み済みのリソースを 1 つ以上選択してください',
    'notebook.view.input.placeholder': 'リソースについて質問します...',
    'notebook.view.sidebar.collapse': 'サイドバーを折りたたむ',
    'notebook.view.sidebar.expand': 'サイドバーを展開する',
    'notebook.view.sidebar.resize': 'サイドバーのサイズを変更する',
    'notebook.view.title': '無題のノートブック',
    'notebook.view.upload.action': 'リソースを追加する',
    'notebook.view.processing.description':
      'ファイルはインデックス化されています。処理が完了したら、質問を開始できます。',
    'notebook.view.processing.heading': 'リソースの処理中...',
    'notebook.view.upload.heading': 'リソースを追加して使い始めます',
    'notebooks.actions.delete': '削除',
    'notebooks.actions.rename': '名前の変更',
    'notebooks.card.openAria': 'ノートブック {{name}} を開く',
    'notebooks.delete.action': '削除',
    'notebooks.delete.message':
      'このノートブックはここに表示されなくなります。これにより、アクティビティーからプロンプト、応答、フィードバックなどの関連するアクティビティーも削除されます。',
    'notebooks.delete.title': '{{name}} を削除しますか?',
    'notebooks.delete.toast': 'ノートが削除されました!',
    'notebooks.documents_zero': 'リソースなし',
    'notebooks.documents_one': '{{count}} 個のリソース',
    'notebooks.documents_other': '{{count}} 個のリソース',
    'notebooks.empty.action': '新しいノートブックの作成',
    'notebooks.empty.description':
      'ソースを整理し、AI を活用したインサイトを生成するには、新しいノートブックを作成してください。',
    'notebooks.empty.title': 'ノートブックが作成されていません',
    'notebooks.prompts.accessIssue.title':
      'アクセスに関する問題でサポートが必要です',
    'notebooks.prompts.coreConcepts.title': 'コアコンセプトは何ですか?',
    'notebooks.prompts.vulnerabilities.title': '重大な脆弱性を表示します',
    'notebooks.rename.inline.tooltip': 'クリックして名前を変更する',
    'notebooks.rename.inline.error':
      '"{{notebookName}}" の名前変更に失敗しました。',
    'notebooks.title': 'マイノートブック',
    'notebooks.updated.days': '{{days}} 日前に更新',
    'notebooks.updated.on': '更新日',
    'notebooks.updated.today': '今日更新',
    'notebooks.updated.yesterday': '1 日前に更新',
    'page.subtitle': 'AI 搭載開発アシスタント',
    'page.title': 'Intelligent assistant',
    'prompts.codeOptimization.message':
      'コードを最適化してパフォーマンスを向上させるための一般的な方法を提案してくれませんか?',
    'prompts.codeOptimization.title': 'コードの最適化を提案する',
    'prompts.codeReadability.message':
      'コードの可読性と保守性を高めるための手法を提案してくれませんか?',
    'prompts.codeReadability.title': 'コードの可読性に関するヘルプを利用する',
    'prompts.debugging.message':
      'アプリケーションがデータベースに接続しようとするとエラーが発生します。問題の特定を手伝ってくれませんか?',
    'prompts.debugging.title': 'デバッグに関するヘルプを利用する',
    'prompts.developmentConcept.message':
      'マイクロサービスアーキテクチャーの仕組みと、モノリシックな設計と比べた利点について説明してくれませんか?',
    'prompts.developmentConcept.title': '開発コンセプトを説明する',
    'prompts.documentation.message':
      'Web アプリケーションでの OAuth 2.0 認証の実装に関するドキュメントを要約してくれませんか?',
    'prompts.documentation.title': 'ドキュメントの要約',
    'prompts.eventDriven.message':
      'イベント駆動型アーキテクチャーとは何か、またそれをソフトウェア開発でどのようなときに使用すると有益かを説明してくれませんか?',
    'prompts.eventDriven.title': 'イベント駆動型アーキテクチャーを理解する',
    'prompts.gitWorkflows.message':
      '既存の作業内容を失うことなく、別のブランチのコードに変更を加えたいです。Git を使用してこれを行うにはどうすればよいですか?',
    'prompts.gitWorkflows.title': 'Git を使用したワークフロー',
    'prompts.openshift.message':
      'コンテナー化されたアプリケーション用に OpenShift で新しいデプロイメントを作成する手順を説明してくれませんか?',
    'prompts.openshift.title': 'OpenShift デプロイメントの作成',
    'prompts.rhdh.message':
      'ソフトウェアカタログの探索やサービスの追加など、開発者が Developer Hub を利用する際にまず何をすべきか教えてくれませんか?',
    'prompts.rhdh.title': 'Red Hat Developer Hub を使い始める',
    'prompts.sortingAlgorithms.message':
      'クイックソートとマージソートのアルゴリズムの違いと、それぞれの使用タイミングについて説明してくれませんか?',
    'prompts.sortingAlgorithms.title':
      'ソートのアルゴリズムをわかりやすく説明する',
    'prompts.tekton.message':
      'Tekton パイプラインを使用してアプリケーションのデプロイを自動化するのを手伝ってくれませんか?',
    'prompts.tekton.title': 'Tekton を使用したデプロイ',
    'prompts.testingStrategies.message':
      '堅牢でエラーのないアプリケーションを構築するための一般的なテスト方法をいくつか提案してくれませんか?',
    'prompts.testingStrategies.title': 'テスト方法を提案する',
    'reasoning.thinking': '思考を表示する',
    'settings.displayMode.docked': 'ウィンドウにドッキング',
    'settings.displayMode.fullscreen': '全画面表示',
    'settings.displayMode.label': '表示モード',
    'settings.displayMode.overlay': 'オーバーレイ',
    'settings.panel.title': '設定',
    'settings.menu.label': '設定',
    'settings.menu.badge': '新規',
    'settings.preferences.tab.title': '基本設定',
    'settings.preferences.pinnedChats.label': 'ピン留めされたチャット',
    'settings.preferences.pinnedChats.description':
      '会話履歴パネルにピン留めされたチャットを表示します。',
    'settings.preferences.savedPrompts.label': '保存済みプロンプト',
    'settings.preferences.savedPrompts.description':
      '会話履歴パネルに保存済みプロンプトを表示します。',
    'settings.preferences.screenContext.label': '画面コンテキスト',
    'settings.preferences.screenContext.description':
      'メッセージ送信時に現在の画面をアシスタントと共有します。デフォルトはオフです。',
    'settings.pinned.disable': 'チャットの固定の無効化',
    'settings.pinned.disabled.description': 'チャットの固定は現在無効です',
    'settings.pinned.enable': 'チャットの固定の有効化',
    'settings.pinned.enabled.description': 'チャットの固定は現在有効です',
    'settings.savedPrompts.disable': '保存済みプロンプトを無効にする',
    'settings.savedPrompts.disabled.description':
      '保存済みプロンプトは現在無効です',
    'settings.savedPrompts.enable': '保存済みプロンプトを有効にする',
    'settings.savedPrompts.enabled.description':
      '保存済みプロンプトは現在有効です',
    'settings.screenContext.enable': '画面コンテキストを有効にする',
    'settings.screenContext.disable': '画面コンテキストを無効にする',
    'settings.screenContext.enabled.description':
      '画面コンテキストの共有は現在有効です',
    'settings.screenContext.disabled.description':
      '画面コンテキストの共有は現在無効です',
    'contextChip.label.paused': 'コンテキスト: 一時停止中',
    'contextChip.label.unavailable': 'コンテキスト: 利用不可',
    'contextChip.label.softwareTemplates': 'ソフトウェアテンプレート',
    'contextChip.tooltip.askAbout': '{{label}}について質問する。',
    'contextChip.tooltip.template':
      '{{label}}テンプレートの記入方法を質問する。',
    'contextChip.tooltip.search': '検索内容について質問する: {{label}}。',
    'contextChip.tooltip.paused':
      '画面コンテキストは一時停止中です。クリックすると、現在の画面の共有をインテリジェントアシスタントに再開します。',
    'contextChip.tooltip.unavailable':
      'フルスクリーンモードでは画面コンテキストを利用できません。有効にするには、オーバーレイまたはウィンドウにドッキングモードに切り替えてください。',
    'contextChip.tooltip.line2.fullContext':
      'ページのテキストとスクリーンショットがメッセージと一緒に送信されます。',
    'contextChip.tooltip.line2.adminLimited':
      '画面コンテキストの共有は管理者の設定により制限されています。',
    'contextChip.tooltip.line2.screenshotOnly':
      'テキスト抽出は管理者によって無効になっています。スクリーンショットのみ。',
    'contextChip.tooltip.line2.domOffNoVision':
      'テキスト抽出は管理者によって無効になっています。ご利用のモデルは画像分析に対応していません。',
    'contextChip.tooltip.line2.textOnlyNoVision':
      'テキストコンテキストのみ - ご利用のモデルは画像分析に対応していません。',
    'contextChip.tooltip.line2.textOnlyAdminScreenshotsOff':
      'テキストコンテキストのみ - スクリーンショットの取得は管理者によって無効になっています。',
    'contextChip.tooltip.line2.textOnlyCombined':
      'テキストコンテキストのみ - ご利用のモデルは画像分析に対応しておらず、スクリーンショットの取得も管理者によって無効になっています。',
    'contextChip.aria.pause': '画面コンテキストを一時停止: {{label}}',
    'contextChip.aria.resume': '画面コンテキストを再開',
    'savedPrompts.tab.title': '保存済みプロンプト',
    'savedPrompts.disabled.title': '保存済みプロンプトは無効です',
    'savedPrompts.disabled.body':
      '保存済みプロンプトはチャット履歴パネルで非表示になっています。サイドバーに表示するには有効にしてください。',
    'savedPrompts.disabled.enableLink': '保存済みプロンプトを有効にする',
    'savedPrompts.count.zero': 'プロンプトなし',
    'savedPrompts.count_one': '1件のプロンプト',
    'savedPrompts.count_other': '{{count}}件のプロンプト',
    'savedPrompts.newPrompt': '+ 新しいプロンプト',
    'savedPrompts.form.titleLabel': 'タイトル',
    'savedPrompts.form.titlePlaceholder': 'プロンプトのタイトル',
    'savedPrompts.form.contentLabel': 'プロンプト',
    'savedPrompts.form.contentPlaceholder': 'プロンプトの内容',
    'savedPrompts.form.save': '保存',
    'savedPrompts.form.cancel': 'キャンセル',
    'savedPrompts.validation.titleMaxLength':
      'タイトルは{{max}}文字以内である必要があります。',
    'savedPrompts.validation.contentMaxLength':
      'プロンプトは{{max}}文字以内である必要があります。',
    'savedPrompts.limitReached':
      'プロンプトの上限に達しました。新しいプロンプトを作成するには、既存のプロンプトを削除してください。',
    'savedPrompts.actions.apply': '入力ボックスに適用',
    'savedPrompts.actions.send': '直接送信',
    'savedPrompts.actions.sendDisabledStreaming':
      '応答が完了するまでお待ちください',
    'savedPrompts.actions.delete': '削除',
    'savedPrompts.actions.menuAriaLabel': '{{name}} のアクション',
    'savedPrompts.delete.confirm.title': '「{{name}}」を削除しますか?',
    'savedPrompts.delete.confirm.message':
      'この保存済みプロンプトは完全に削除されます。',
    'savedPrompts.delete.confirm.action': '削除',
    'savedPrompts.empty.description':
      'よく使うプロンプトを保存して、会話で再入力せずにすばやく再利用できます。保存済みプロンプトは、チャット履歴パネルにも表示され、すばやくアクセスできます。',
    'savedPrompts.sidebar.showAll': 'すべて表示',
    'savedPrompts.sidebar.showLess': '表示を減らす',
    'savedPrompts.sidebar.openSettings': '保存済みプロンプトの設定を開く',
    'savedPrompts.sidebar.empty': '保存済みプロンプトはまだありません',
    'sort.alphabeticalAsc': '名前 (A-Z)',
    'sort.alphabeticalDesc': '名前 (Z-A)',
    'sort.label': '会話の並べ替え',
    'sort.newest': '日付 (新しい順)',
    'sort.oldest': '日付 (古い順)',
    'sources.chip.label_one': '{{count}} 件のソース',
    'sources.chip.label_other': '{{count}} 件のソース',
    'sources.modal.description':
      '以下のソースは、この AI の回答の生成および補足情報の提供に使用されました:',
    'sources.modal.title': 'ソース',
    'sources.popover.closeAriaLabel': 'ソースを閉じる',
    'tabs.ariaLabel': 'Intelligent Assistant ビュー',
    'tabs.chat': 'チャット',
    'tabs.notebooks': 'ノートブック',
    'tabs.notebooks.devPreview': '開発者プレビュー',
    'tabs.notebooks.empty': 'ここにノートブックの内容が表示されます。',
    'toolCall.copyResponse': '応答のコピー',
    'toolCall.executing': 'ツールを実行しています...',
    'toolCall.executionTime': '実行時間:',
    'toolCall.header': 'ツールの応答: {{toolName}}',
    'toolCall.loading': 'ツールを実行しています...',
    'toolCall.mcpServer': 'MCP サーバー',
    'toolCall.parameters': 'パラメーター',
    'toolCall.response': '応答',
    'toolCall.showLess': '簡易表示',
    'toolCall.showMore': '詳細表示',
    'toolCall.summary': '応答の概要は以下のとおりです',
    'toolCall.thinking': '{{seconds}} 秒間思考しました',
    'tooltip.attach': '割り当て',
    'tooltip.backToBottom': '一番下に戻る',
    'tooltip.backToTop': '一番上に戻る',
    'tooltip.chatHistoryMenu': 'チャット履歴メニュー',
    'tooltip.close': '閉じる',
    'tooltip.collapseHistoryPanel': 'チャット履歴を折りたたむ',
    'tooltip.expandHistoryPanel': 'チャット履歴を展開する',
    'tooltip.fab.close': 'Intelligent Assistant を閉じる',
    'tooltip.fab.open': 'Intelligent Assistant を開く',
    'tooltip.microphone.active': '聞き取りを停止',
    'tooltip.microphone.inactive': 'マイクを使用する',
    'tooltip.quickNewChat': '新しいチャット',
    'tooltip.responseRecorded': '回答が記録されました',
    'tooltip.send': '送信',
    'tooltip.settings': 'チャットボットのオプション',
    'user.guest': 'ゲスト',
    'user.loading': '...',
  },
});

export default intelligentAssistantTranslationJa;
