# スターター部品カタログ

`src/data/site.ts` のサイト名、タグライン、説明、テーマカラー、`STORAGE_PREFIX` を変えると、画面の表示と保存キーの接頭辞が切り替わる。静的ファイル（`public/manifest.webmanifest`、`public/favicon.svg`、`public/robots.txt`、`public/sw.js`）と `astro.config.mjs` の `site` はビルド設定側なので、立ち上げ時に手で合わせる。

## 部品

### サイト設定

- ファイル: `src/data/site.ts`
- 現在値: 名称 `Playgic`、テーマカラー `#FAF8F5`、`STORAGE_PREFIX` は `playgic_`
- 保存キーは `playgic_` + 名前。戦績は `playgic_stats`

### レイアウト

- ファイル: `src/layouts/BaseLayout.astro`、`src/styles/global.css`
- OGP（title、description、type、url、locale）と Twitter card、絶対 canonical、WebSite の JSON-LD、`google-site-verification`、共通ヘッダーとフッター。
- 確認用メタタグの content はサイトごとに差し替える。現在値は `N1OwlLj1AeqrEHvMDSGzpEjWJ5LrVz0k-2YaGB0U_Mk`。
- `/games/[slug]` の VideoGame JSON-LD の `url` は、同じページの canonical（`Astro.url.pathname` と `site`）と一致させる。ディレクトリ出力では末尾スラッシュ付き。
- Service Worker は `import.meta.env.PROD` のときだけ `/sw.js` を登録する。開発サーバーでは登録しない。

### 広告枠

- ファイル: `src/components/AdSlot.astro`
- 有効化: `.env` に `PUBLIC_ENABLE_ADS=true` を書いてビルドする。`"true"` 以外、または未設定のときは要素を出さない。
- タグ本体は `data-ad-unit` の中に、公開前に貼る。

### おすすめ商品

- ファイル: `src/components/RecommendedItems.astro`、`src/data/recommendations.ts`
- `links[].url` が `http:` または `https:` のボタンだけを出す。1件も無ければセクション自体を出さない。
- 初期データの URL は空なので、トップには表示されない。

### 数値とスライダー

- ファイル: `src/components/addons/SliderField.astro`
- 同じ `id` の数値欄と `data-range-for` のレンジが、入力のたびに互いの値を更新する。スライダーの範囲外の数値は、スライダー側だけ範囲内に収める。

### 端末保存とバックアップ

- ファイル: `src/utils/addons/storage.ts`
- `readStorage` / `writeStorage` / `removeStorage` は接頭辞と名前を受け取る。
- `exportSiteData(prefix)` は `version: 1` の JSON で、`^接頭辞[a-z0-9_]+$` に合うキーだけを集める。JSON として読める値はオブジェクトにし、それ以外は文字列のままにする。
- `importSiteData(prefix, value)` は同じ形のオブジェクトを受け取り、一致する既存キーを消してから書き戻す。接頭辞の違うキーは触らない。

### 今日の1件

- ファイル: `src/utils/addons/daily-pick.ts`
- `dailyPick(items, 'YYYY-MM-DD')` は id の昇順にしてから、FNV-1a のハッシュ剰余で1件を決める。配列の元の並びには依存しない。不正な日付は例外。0件は `null`。
- 画面から呼ぶときは `utcDateKey()` を渡すと、ビルド日ではなく開いた日の UTC 日付になる。端末の日付は `localDateKey()`。`shiftIsoDate(isoDate, days)` は暦日を前後に動かす。
- トップの「今日のピックアップ」は、ゲームの slug を `id` にした配列へ `localDateKey()` を渡す。

### 関連ページ

- ファイル: `src/utils/addons/related-items.ts`
- `relatedItems(current, items, limit)` は、共通タグの数に同じカテゴリなら 0.25 を足し、スコアの高い順（同点は id 順）に取る。足りなければ同じカテゴリで埋める。自分自身は含めない。

### 倍率換算

- ファイル: `src/utils/addons/scale.ts`
- `evaluateScale` は入力 × `multiplier`。有限な数値以外は例外。
- `formatScaleResult` は `resultTemplate` の `{value}` と `{input}` を置き換える。
- `personalScaleText` は `profile[basis]` があるときだけ `template` の `{value}` を置き換える。`basis` の名前は呼び出し側が決める。
- トップはこの関数を呼ばない。

### 比較バー

- ファイル: `src/components/addons/ComparisonBars.astro`、`src/utils/addons/comparison.ts`
- 渡した数値の最大を 100% にする。0 が最大のときは棒の長さも 0。
- `heading` の初期値は「数値の比較」。色は `site.ts` のテーマカラー。トップには置いていない。
- `%` と `℃` は数値の直後に付け、それ以外の単位はスペースを挟む。

### 閲覧進捗とお気に入り

- ファイル: `src/utils/addons/progress.ts`
- `markSeen(prefix, id)` は `seen_ids` に id を足す。同じ id は増えない。
- `toggleFavorite(prefix, id)` は `favorite_ids` にあれば外し、無ければ足す。
- `advanceStreak(previous, today)` は、`today` が前日なら `count` を 1 増やす。同じ日は据え置く。それ以外は 1 に戻す。この関数は `localStorage` に書かない。
- トップはこれらの関数を呼ばない。

### コンテンツ収集

- ファイル: `scripts/auto_collect.py`、`scripts/collect.config.json`、`scripts/content.schema.json`、`scripts/collect.prompt.txt`
- 初回は `python -m venv .venv` と、有効化した `.venv` で `python -m pip install -r scripts/requirements.txt`。
- `.env.example` を `.env` にコピーし、`GEMINI_API_KEY` を入れる。`your_api_key_here` のままでは `format` は走らない。
- 実行は `npm run collect:fetch -- --count 3`、`npm run collect:format`、`npm run collect:merge`、または `npm run collect:all`。`--category` は `reference` か `notes`。
- 本番データは `src/data/entries/`。初期状態はプレースホルダー 3 件で、ページには出さない。
- 定期実行は `.github/workflows/auto-collect.yml` の `schedule` をコメントのままにしておく。有効にする手順は `docs/system-state.md` の「新サイトで収集を有効にする」。

## 新規サイトの初期設定

1. `src/data/site.ts` の名称、タグライン、説明、`THEME_COLOR`、`STORAGE_PREFIX` をサイト専用の値にする。接頭辞は他サイトと被らない短い英字とアンダースコアにする。
2. `astro.config.mjs` は `PUBLIC_SITE_URL` を `site` に使う。未設定時は `https://playgic.pages.dev`。別オリジンで出すときは `.env` の `PUBLIC_SITE_URL` をその URL にする。`.env.example` の見本は `https://example.com` のままにする。
3. `public/robots.txt` の Sitemap 行を、そのオリジンの `/sitemap-index.xml` に変える。
4. `public/manifest.webmanifest` の `name`、`short_name`、`description`、`theme_color` を `site.ts` と揃える。
5. `public/favicon.svg` の色と形を差し替える。`public/sw.js` の `CACHE` もサイト名に変える。
6. `src/pages/privacy.astro`、`disclaimer.astro`、`contact.astro` を読み、サイト名以外に直す事実（計測の有無、広告の有無、連絡手段）があれば更新する。連絡先を置いていない状態のまま公開しない。
7. 広告を出すビルドだけ `PUBLIC_ENABLE_ADS=true` にする。商品ボタンは `src/data/recommendations.ts` に有効な URL が入ったときだけ出る。
8. `npm test` と `npm run build` が通ることを確認する。
9. 収集を使うサイトは、`scripts/collect.config.json` と `scripts/content.schema.json` を題材のカテゴリと型に差し替え、`src/data/entries/` の見本を入れ替える。GitHub Secrets に `GEMINI_API_KEY` を登録し、Actions の Workflow permissions を Read and write にする。定期実行は、そのあとで workflow の cron のコメントを外す。
