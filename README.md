# 証明採点ラボ（Proof Grading Lab）

数学の証明問題の答案画像をアップロードし、論理の厳密性・根拠の妥当性・記述の明確さを自動で採点・フィードバックするライトモードの Web アプリケーションです。

## 主な機能

- **画像アップロード対応**: ドラッグ＆ドロップ、ファイル選択、クリップボード貼り付け（`Ctrl+V` / `Cmd+V`）に対応（PNG / JPEG / WebP、最大 10MB）。
- **サンプル答案ですぐに試用**: 図形の合同証明（模範解答例）と数学的帰納法（添削ポイントあり）のサンプル画像をワンクリックで生成して動作を確認できます。
- **4つの観点による100点満点評価**:
  1. 仮定と結論の整理（25点）
  2. 論理の厳密性（25点）
  3. 根拠と定理の適用（25点）
  4. 記述の明確さ・完結性（25点）
- **ステップ別添削 & 数式レンダリング**: 答案を論理ステップごとに分解して「妥当 / 補足推奨 / 論理不備」で評価し、KaTeX を用いて数式を美しく表示します。
- **模範解答・文字起こし確認**: 改善例の提示や、画像から読み取ったテキストの確認、ブラウザ（`localStorage`）への採点履歴保存に対応しています。

## 技術スタック

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, KaTeX, Lucide React
- **Backend**: Node.js, Express
- **AI**: `@google/genai`（サーバーサイド `/api/grade-proof` 経由で `gemini-4-hydrogen` を使用）

## ローカル環境でのセットアップ

### 必要条件

- Node.js 22.18 以上（または `tsx` 実行環境）
- Gemini API キー

### 手順

1. リポジトリをクローンして依存関係をインストールします。

   ```bash
   git clone <your-repository-url>
   cd proof-grading-lab
   npm install
   ```

2. 環境変数ファイルを作成します。

   ```bash
   cp .env.example .env
   ```

   `.env` を開き、取得した API キーを設定してください（`.env` は `.gitignore` により Git へコミットされません）。

   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```

3. 開発サーバーを起動します（ポート `3000`）。

   ```bash
   npm run dev
   ```

   ブラウザで `http://localhost:3000` にアクセスしてください。

## 本番ビルドと起動

```bash
npm run build
NODE_ENV=production npm start
```

## GitHub Pages での公開方法

このリポジトリには `.github/workflows/deploy-pages.yml` が含まれており、`main` ブランチへプッシュすると自動で GitHub Pages へビルド・デプロイされます。

1. GitHub リポジトリの **Settings > Pages** を開き、**Source** を **GitHub Actions** に変更します。
2. 採点 API（`server.ts`）をホスティングしたバックエンド（Google Cloud Run / Render / Railway 等）の URL を用意します。
3. GitHub リポジトリの **Settings > Secrets and variables > Actions > Variables** で `VITE_API_BASE_URL` を追加し、バックエンドの URL（例: `https://your-backend.example.com`）を設定します。
4. **Actions** タブから `Deploy to GitHub Pages` を実行（または `main` へプッシュ）すると、`https://<ユーザー名>.github.io/<リポジトリ名>/` で公開されます。

## スクリプト一覧

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | Express + Vite ミドルウェア開発サーバーを起動 |
| `npm run build` | フロントエンドを `dist/` に本番ビルド |
| `npm start` | 本番サーバーを起動（`node server.ts`） |
| `npm run lint` | TypeScript の型チェック（`tsc --noEmit`） |

## ディレクトリ構成

```text
├── index.html                 # HTML エントリポイント・フォント読込
├── server.ts                  # Express サーバー・/api/grade-proof エンドポイント
├── src/
│   ├── App.tsx                # メインレイアウト・履歴管理・拡大モーダル
│   ├── index.css              # Tailwind CSS v4・KaTeX スタイル
│   ├── components/
│   │   ├── UploadPanel.tsx    # 画像アップロード・サンプル読込・補足入力
│   │   ├── FeedbackPanel.tsx  # 採点結果・観点別スコア・ステップ別添削
│   │   └── MathText.tsx       # KaTeX 数式混在テキストレンダラー
│   ├── types/
│   │   └── proof.ts           # 採点結果・履歴の型定義
│   └── utils/
│       └── sampleProofs.ts    # サンプル答案画像生成・サムネイル圧縮
└── .env.example               # 環境変数テンプレート
```

## ライセンス

[Apache License 2.0](./LICENSE)
