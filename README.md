# HANATo SNS Studio — local MVP

HANATo（@hanato.kg）専用のSNS投稿制作Webアプリです。テーマ入力、下書き編集、画像案の確認・再生成、明示承認、履歴、Muse用JSON書き出しまでをローカルで試せます。

## 起動

Node.js だけを使い、追加パッケージはインストールしません。

```powershell
cd "C:\Users\Suzuki Sota\Documents\ChatGPT\３D\hanato-sns-studio"
npm run dev
```

ブラウザで `http://127.0.0.1:4173` を開きます。停止はターミナルで `Ctrl+C` です。

## テスト

```powershell
npm test
npm run check
```

## MVPの安全境界

- Claude下書き、画像生成、Muse連携は通信しないモックです。
- 編集内容と履歴はブラウザの `localStorage` にだけ保存します。
- 承認後にダウンロードできるJSONは、手動受け渡し用です。
- Instagramの認証情報は扱わず、公開APIも呼びません。
- 「承認」はローカル記録であり、実投稿や課金は発生しません。

## 本番連携への差し替え箇所

- `src/core.mjs` の `createDraft`: Claude APIまたは手動貼り付けアダプター
- `src/core.mjs` の `createPosterDataUrl`: OpenAI Images API、ChatGPTで作成した画像の手動アップロード、またはComfyUI
- `createHandoffBundle`: Museの公式インポート仕様が確認できた場合のアダプター
- Instagram公開: Meta公式Graph APIのみ。別途、権限・アプリ審査・直前の明示承認が必要

本番用のAPIキーをフロントエンドや `localStorage` に保存しないでください。

調査内容と採用判断は [docs/integration-notes.md](./docs/integration-notes.md) にまとめています。
