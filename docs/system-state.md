# astro-micro-starter システム現状

最終更新: 2026-12-02

量産用の静的サイト土台。公開用の記事は未収録で、トップには数値と比較の見本だけがある。公開 URL は未設定で、`astro.config.mjs` は `PUBLIC_SITE_URL` が無いとき `https://example.com` を使う。

## 画面

- `/` … サイト名、タグライン、説明、保存接頭辞、数値とスライダーのサンプル。スライダーの値は2倍にしてその場で表示する。その下に3本の比較バーがある。広告枠とおすすめ商品の挿入位置がある。初期状態ではどちらも要素を出さない。
- `/privacy` `/disclaimer` `/contact` … 法務。問い合わせフォームとメールアドレスは未設置。フッターからリンクする。

## データ

- `src/data/site.ts` … `Starter`、タグライン、説明、テーマカラー `#0f766e`、`STORAGE_PREFIX` `starter_`
- `src/data/recommendations.ts` … 商品1件。URL は空文字。`http` / `https` のリンクが1つも無い商品は表示しない。
- `src/data/entries/reference.json` 2件、`notes.json` 1件。計3件のプレースホルダー。カテゴリは `reference` と `notes`。各件は `slug`、`category`、`title`、`summary`、`body`、`tags`、`sourceTitle`、`sourceUrl`。画面には出さない。

## 保存

- 画面は初期状態で `localStorage` に書き込まない。
- `src/utils/addons/storage.ts` のキーは、呼び出し側の接頭辞（初期値 `starter_`）に名前を足したもの。バックアップは `^接頭辞[a-z0-9_]+$` だけを対象にする。
- `src/utils/addons/progress.ts` は、呼び出し側が使ったときだけ `starter_seen_ids` と `starter_favorite_ids` に id の配列を書く。連続日数は保存しない。日付の計算だけを返す。

## 広告

- `src/components/AdSlot.astro` は `slotId` を受ける。`PUBLIC_ENABLE_ADS` が `"true"` でないとき、要素を出さない。
- トップの解説相当の位置に `slotId="home"` を置いている。タグ本体は未挿入。
- アクセス解析タグはレイアウトに入っていない。

## 収集

- `scripts/auto_collect.py` のモードは `fetch`、`format`、`merge`、`all`。既定の件数は 3。
- カテゴリ、検索語、Wikipedia の URL、User-Agent、モデル名、類似度、出力先は `scripts/collect.config.json`。本文の型、文字数、Gemini に渡す JSON Schema は `scripts/content.schema.json`。プロンプトは `scripts/collect.prompt.txt`。
- 初期カテゴリは `reference`（`reference.json`、接頭辞 `ref`、検索語 `メートル` と `暦`）と `notes`（`notes.json`、接頭辞 `note`、検索語 `記号` と `単位系`）。
- `fetch` は設定された Wikipedia の Action API と REST Summary API から一次情報と出典 URL を集め、`data-staging/raw_sources.json` に保存する。既存の `title`、出典記事名、`sourceUrl` と重なるものは捨てる。リクエスト間隔は 1 秒以上。
- `format` は `.env` の `GEMINI_API_KEY` と `gemini-2.5-flash` の structured output で、`content.schema.json` の形の JSON を `data-staging/candidates.json` に書く。`slug`、`sourceTitle`、`sourceUrl` はモデル出力のあとで付与する。キーが空、または `your_api_key_here` のときはマージせず終了する。
- `merge` は `slug` の重複、`title` の包含とバイグラム類似度 0.75 以上、スキーマの必須項目・文字数・`https` の出典を通し、合格したものだけを `src/data/entries/` のカテゴリ別 JSON へ追記する。不合格はスキップする。
- npm script は `collect:fetch`、`collect:format`、`collect:merge`、`collect:all`。どれも `python scripts/auto_collect.py` を呼ぶ。依存パッケージは `scripts/requirements.txt`（`requests`、`google-genai`、`python-dotenv`）。
- `.github/workflows/auto-collect.yml` は `workflow_dispatch` だけが有効。`schedule` の cron はコメントアウトしてある。手動実行の `count` の既定は 3。秘密情報 `GEMINI_API_KEY` を渡し、`python scripts/auto_collect.py --mode all` を実行する。`src/data/` か `docs/system-state.md` に差分があるときだけ `npm test` と `npm run build` を通し、両方成功した場合に `github-actions[bot]` が `src/data` と `docs/system-state.md` をコミットして push する。差分が無いとき、またはテストかビルドが失敗したときはコミットしない。

## 新サイトで収集を有効にする

1. `scripts/collect.config.json` の `userAgent`、`wikipedia`、`categories`（`id`、`file`、`idPrefix`、`queries`）をサイトの題材に変える。
2. `scripts/content.schema.json` の `responseSchema`、`fieldOrder`、`recordRequired`、`textLimits` を、そのサイトのコンテンツ型に変える。`scripts/collect.prompt.txt` の文面も合わせる。
3. `src/data/entries/` のプレースホルダーを、その型の実データに差し替えるか、空配列にする。
4. `python -m venv .venv` のあと、`.venv` で `python -m pip install -r scripts/requirements.txt` を実行する。`.env.example` を `.env` にコピーし、`GEMINI_API_KEY` を書く。`.env` はコミットしない。
5. GitHub の Actions secrets に `GEMINI_API_KEY` を登録する。値はリポジトリに無い。
6. リポジトリの Settings → Actions → General → Workflow permissions を Read and write permissions にする。
7. 手動実行は Actions の Auto collect content。定期実行は `.github/workflows/auto-collect.yml` の `schedule` と `cron` のコメントを外してから有効になる。外すまで、push や時刻では走らない。

## 設定

- パッケージ名 `astro-micro-starter`。Astro、Tailwind CSS 4（Vite プラグイン）、`@astrojs/sitemap`、Vitest。Node `>=22.23.4`。
- `public/sw.js` のキャッシュ名は `starter-static-v1`。登録は本番ビルドのときだけ。
- `public/robots.txt` の Sitemap は `https://example.com/sitemap-index.xml`。
- `.env.example` は `PUBLIC_SITE_URL=https://example.com`、`PUBLIC_ENABLE_ADS=false`、`GEMINI_API_KEY=your_api_key_here`。実キーは無い。
- `.gitignore` は `.env`、`.venv/`、`data-staging/`、`__pycache__/` を除外する。

## 7. 転用可能な部品・機能カタログ（Reusable Modules）

2026-12-02 時点。使い方の手順は `docs/template-catalog.md`。

### サイト設定

- **部品名・機能概要**: 名称、タグライン、説明、テーマカラー、保存接頭辞を一か所で持つ。
- **関連ファイル一式**: `src/data/site.ts`
- **移植時の差し替えポイント**: 5つの定数。`public/manifest.webmanifest`、`public/favicon.svg`、`public/robots.txt`、`public/sw.js` のキャッシュ名、`astro.config.mjs` の公開 URL。
- **汎用度**: `[軽微な設定変更で可]`

### 共通レイアウト

- **部品名・機能概要**: OGP、絶対 canonical、JSON-LD、ヘッダー、フッター、本番時だけの Service Worker。
- **関連ファイル一式**: `src/layouts/BaseLayout.astro`、`src/styles/global.css`、`public/favicon.svg`、`public/manifest.webmanifest`、`public/robots.txt`、`public/sw.js`、`astro.config.mjs`
- **移植時の差し替えポイント**: `site.ts` と、上の静的ファイル。ヘッダーの「ホーム」。
- **汎用度**: `[軽微な設定変更で可]`

### 広告枠

- **部品名・機能概要**: `PUBLIC_ENABLE_ADS === "true"` のときだけ枠を描画する。
- **関連ファイル一式**: `src/components/AdSlot.astro`
- **移植時の差し替えポイント**: 環境変数名、`slotId`、枠内に貼るタグ。
- **汎用度**: `[軽微な設定変更で可]`

### おすすめ商品

- **部品名・機能概要**: 有効な URL のボタンだけを出し、0件なら非表示。
- **関連ファイル一式**: `src/components/RecommendedItems.astro`、`src/data/recommendations.ts`
- **移植時の差し替えポイント**: 商品名、説明、`groups`、リンクの URL。
- **汎用度**: `[軽微な設定変更で可]`

### 数値とスライダー

- **部品名・機能概要**: 数値欄とレンジの双方向更新。
- **関連ファイル一式**: `src/components/addons/SliderField.astro`
- **移植時の差し替えポイント**: `id`、ラベル、単位、最小、最大、刻み。強調色は `THEME_COLOR`。
- **汎用度**: `[軽微な設定変更で可]`

### 端末保存とバックアップ

- **部品名・機能概要**: 接頭辞つき `localStorage` の読み書きと、JSON 一括エクスポート・インポート。
- **関連ファイル一式**: `src/utils/addons/storage.ts`、`src/utils/__tests__/storage.test.ts`
- **移植時の差し替えポイント**: 接頭辞。初期値は `starter_`。キーの後半は `[a-z0-9_]+`。
- **汎用度**: `[軽微な設定変更で可]`

### 今日の1件

- **部品名・機能概要**: `YYYY-MM-DD` のハッシュから、id 順の配列で毎日1件を決める。ローカル日付と、日付の前後移動も返す。
- **関連ファイル一式**: `src/utils/addons/daily-pick.ts`、`src/utils/__tests__/daily-pick.test.ts`
- **移植時の差し替えポイント**: 要素は `id: string` を持つ。日付の渡し方（`utcDateKey` か `localDateKey`）。
- **汎用度**: `[そのまま移植可]`

### 関連項目

- **部品名・機能概要**: 共通タグと同じカテゴリの重みで、次に見せる項目を選ぶ。
- **関連ファイル一式**: `src/utils/addons/related-items.ts`、`src/utils/__tests__/related-items.test.ts`
- **移植時の差し替えポイント**: `id`、`tags`、`category`。リンク先のパスは呼び出し側。
- **汎用度**: `[そのまま移植可]`

### 倍率換算

- **部品名・機能概要**: 入力 × 倍率を表示用の数値と、`{value}` を置き換えた文面にする。プロフィールの任意のキーにも同じ計算を適用する。
- **関連ファイル一式**: `src/utils/addons/scale.ts`、`src/utils/__tests__/scale.test.ts`、`src/pages/index.astro`
- **移植時の差し替えポイント**: `multiplier`、`resultTemplate`、`basis` のキー名、`template`。トップの見本は倍率 2。
- **汎用度**: `[そのまま移植可]`

### 比較バー

- **部品名・機能概要**: 最大値を 100% にした横棒。0 が最大のときは 0%。色は `--site-theme`。
- **関連ファイル一式**: `src/components/addons/ComparisonBars.astro`、`src/utils/addons/comparison.ts`、`src/utils/__tests__/comparison.test.ts`
- **移植時の差し替えポイント**: `label`、`value`、`unit`、`heading`。`%` と `℃` は数値にスペースを入れない。
- **汎用度**: `[軽微な設定変更で可]`

### 閲覧進捗とお気に入り

- **部品名・機能概要**: id の配列を閲覧済みとお気に入りとして読み書きする。連続日数は、渡した日付が前日なら加算する。
- **関連ファイル一式**: `src/utils/addons/progress.ts`、`src/utils/addons/storage.ts`、`src/utils/__tests__/progress.test.ts`
- **移植時の差し替えポイント**: 接頭辞。キー名は `seen_ids` と `favorite_ids`。画面は初期状態で呼ばない。
- **汎用度**: `[軽微な設定変更で可]`

### コンテンツ収集パイプライン

- **部品名・機能概要**: Wikipedia から一次ソースを集め、Gemini の structured output でスキーマどおりの JSON にし、`slug`・類似度・型を通過したものだけ本番 JSON へ追記する。
- **関連ファイル一式**: `scripts/auto_collect.py`、`scripts/collect.config.json`、`scripts/content.schema.json`、`scripts/collect.prompt.txt`、`scripts/requirements.txt`、`package.json`、`.env.example`、`src/data/entries/*.json`、`src/utils/__tests__/entries.test.ts`
- **移植時の差し替えポイント**: `userAgent` の URL、カテゴリ id と JSON ファイル名と `idPrefix`、検索語、`GEMINI_API_KEY`、モデル名 `gemini-2.5-flash`、`responseSchema`、文字数、`data-staging/raw_sources.json` と `candidates.json`。類似度は 0.75。
- **汎用度**: `[軽微な設定変更で可]`

### GitHub Actions の収集

- **部品名・機能概要**: 手動実行で収集し、差分があるときだけテストとビルドのあとコミットする。定期実行の cron はコメントアウトしてある。
- **関連ファイル一式**: `.github/workflows/auto-collect.yml`、`scripts/auto_collect.py`、`scripts/requirements.txt`、`package-lock.json`
- **移植時の差し替えポイント**: secret 名 `GEMINI_API_KEY`、cron、`count` の既定 3、コミット対象（`src/data` と `docs/system-state.md`）、コミットメッセージ。secret の値はワークフローに書かない。有効化は上の「新サイトで収集を有効にする」。
- **汎用度**: `[軽微な設定変更で可]`

### 法務ページ

- **部品名・機能概要**: プライバシーポリシー、免責事項、お問い合わせ。localStorage、未設置の解析、将来の第三者配信広告と Cookie 無効化の案内を含む。
- **関連ファイル一式**: `src/pages/privacy.astro`、`src/pages/disclaimer.astro`、`src/pages/contact.astro`
- **移植時の差し替えポイント**: 連絡手段、解析を入れた事実、広告を有効にした事実。サイト名と接頭辞は `site.ts` を参照する。
- **汎用度**: `[軽微な設定変更で可]`
