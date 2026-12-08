# 外部連携の確認結果（2026-12-09）

## 採用した安全方針

- Claude、OpenAI画像生成、Museへは自動送信しない。
- ChatGPT／Claudeのチャット購読を、Webアプリ用APIとして扱わない。
- 承認後もInstagramへ公開せず、Muse用JSONを書き出すだけにする。
- 将来の実投稿は、Museの非公開手段や画面自動化ではなくMeta公式APIを別アダプターとして検討する。

## Muse

今回の文脈に最も近いのはMetaのAIエージェント「Muse」ですが、同名製品が複数あります。Meta公式情報ではInstagramをConnectorとして接続でき、承認なしに公開・送信・課金しない方針は確認できます。一方、外部WebアプリからMuseへ投稿素材をpushする公開APIは確認できませんでした。

- [Muse connectors — Meta Help](https://www.meta.com/en-gb/help/superintelligence/1687253048996149/)
- [Muse for business — Meta](https://eventsmanager.facebook.com/business/learn/lessons/muse-business-setup)
- [Muse — Meta AI](https://ai.meta.com/muse/)

そのためMVPでは、画像、本文、ハッシュタグ、代替テキスト、生成指示をJSONにまとめ、Museへ手動で受け渡します。使用中のMuseが別製品の場合は、製品名またはURLの確認後にアダプターを再設計します。

## ChatGPT / OpenAI と Claude

ChatGPT Plus等の購読とOpenAI API、Claudeの有料プランとClaude APIは、原則として別の課金体系です。チャット内で利用できる画像生成やClaudeへの入力を、ローカルWebアプリから自動利用できるとは扱いません。

- [ChatGPT Plus — OpenAI Help](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus)
- [ChatGPTとAPIの請求管理 — OpenAI Help](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)
- [ClaudeのプランとAPI請求 — Anthropic Support](https://support.claude.com/en/articles/9876003-why-is-claude-api-usage-billed-separately-from-my-paid-claude-plan)

追加課金なしの段階では、モックまたはチャット画面への手動コピー／貼り戻しを使います。将来APIを有効化する場合は、ユーザーによる明示opt-in、予算上限、Auto Recharge無効、APIキーのサーバー側保管が必要です。

## 8つのGitHubツール

今回の静止画投稿MVPには、いずれも新規依存として追加していません。

| ツール | ローカル確認 | MVP判断 |
| --- | --- | --- |
| HyperFrames | 導入済み資産あり | 将来のReels候補。今回は未使用 |
| Remotion | スキル／関連ソースあり | 将来の動画候補。今回は未使用 |
| html2canvas | 導入を確認できず | 画像書き出し時に再検討 |
| instagram-agent-skill | 導入を確認できず | 下書き構造の参考のみ |
| FireRed-OpenStoryline | 導入を確認できず | 動画フェーズまで不要 |
| instagram-skills | 導入を確認できず | 下書き構造の参考のみ |
| ComfyUI | 導入を確認できず | 導入済み確認後のみ任意provider化 |
| ComfyUI-Manager | 導入を確認できず | ComfyUI保守用。MVP不要 |

HyperFramesとRemotion以外を導入済みとは扱いません。外部APIや追加モデルを自動導入する処理もありません。

## 既存環境

別フォルダに既存の `hanato-sns-ops` CLI、SQLite台帳、n8n Composeが存在します。既存データの上書きを避けるため、本MVPは独立したブラウザ保存領域を使います。Docker Desktopデーモン、WSLディストリビューション、Google Driveマウント、Museへの受け渡しは今回起動・変更していません。
