# Playgic 部品カタログ

`src/data/site.ts` のサイト名、タグライン、説明、テーマカラー、`STORAGE_PREFIX` を変えると、画面の表示と保存キーの接頭辞が切り替わる。静的ファイル（`public/manifest.webmanifest`、`public/favicon.svg`、`public/robots.txt`、`public/sw.js`）と `astro.config.mjs` の `site` はビルド設定側なので、手で合わせる。

## 部品

### サイト設定

- ファイル: `src/data/site.ts`
- 現在値: 名称 `Playgic`、テーマカラー `#FAF8F5`、`STORAGE_PREFIX` は `playgic_`
- 保存キーは `playgic_` + 名前。戦績は `playgic_stats`

### レイアウト

- ファイル: `src/layouts/BaseLayout.astro`、`src/styles/global.css`、`vendor/gic-kit`
- OGP（title、description、type、url、locale）と Twitter card、絶対 canonical、WebSite の JSON-LD、`google-site-verification`、共通ヘッダーとフッター。フッター末尾の「姉妹リンク」は `/sister-links` だけを開く。一覧の URL は `vendor/gic-kit` の `SISTER_SITES`。現在値は Knowgic `https://knowgic.pages.dev`、Bodic `https://diet-tools.pages.dev`、Playgic `https://playgic.pages.dev`。一覧の見た目は `preset="playgic"`。別の配色は `style` でクラスを渡す。`src/styles/global.css` は `@source "../../vendor/gic-kit"` を読む。
- 確認用メタタグの content はサイトごとに差し替える。現在値は `N1OwlLj1AeqrEHvMDSGzpEjWJ5LrVz0k-2YaGB0U_Mk`。
- Service Worker は本番ビルドのときだけ `/sw.js` を `updateViaCache: 'none'` で登録する。HTML・JS・CSS はネットワーク優先。開発サーバーは登録せず、既存ワーカーの解除と Cache Storage の削除だけを行う。`localStorage` は消さない。

### ゲーム画面

- `/games/[slug]` の VideoGame JSON-LD の `url` は、同じページの canonical（`Astro.url.pathname` と `site`）と一致させる。ディレクトリ出力では末尾スラッシュ付き。
- ゲームページは `BaseLayout` に `play` を渡す。サイトヘッダーとフッターは出さず、48px / 残り / 64px の木枠と緑のフェルトになる（マッチングナンバーズの下段だけ 96px。幅 640px 以下の下段はボタンが収まる高さ）。単一の盤はフェルト中央。ヤッツィー、ジェネララ、マンカラ、ソリティア、フリーセル、ゴルフは横並びの幅を保つ。操作は `.row-actions`、状況は `.status-line`（上段はチップ。手番は名前。幅 640px 以下も文言は1文字に縮めず、補助チップから隠す。ゲーム名は省略記号で切らず、幅 400px 以下は任意の `barTitle`）。対戦とブラックジャックは SVG アバター。テンポ（保存名 `tempo`、`normal` / `fast`、未保存は `normal`）は全プレイ画面の「普 / 速」。`fast` は `sleep` と CSS の `--pace` を 0.55 にする。テーマは `theme`（`light` / `dark`）。ルールセットは `ruleset`（`classic` / `variant`）。切替は `GameMeta.variant` があるゲームだけ出て、ガイドのルールタブに変則の文を出す。変則は盤の拡大や失敗回数ではなく、連鎖・倍率・余波を足す。差分の文は `src/data/games.ts`、処理は各 `src/games/<slug>/logic.ts`。収録56本はすべてこの切替を読む。新規ゲームの画面基準は `docs/GAME_DESIGN_SPEC.md`。AI の手番は `src/games/shared/ai-turn.ts` の `playAiBeat` で、ひとことと吹き出しは出さない。個数の石とチップは `src/games/shared/pile.ts`。ルール、操作、解説は `ガイド` の中のタブ。効果音の保存名は `sound`（`on` / `off`、未保存は再生。名前は `click` / `dice` / `deal` / `place` / `capture` / `score` / `flip` / `win`）。見た目の部品は `src/components/game-ui/`。押せるトランプは `cardButton`（`empty` は空枠、`compact` は列の中）。

### 端末保存とバックアップ

- ファイル: `src/utils/addons/storage.ts`（実装は `vendor/gic-kit` の `storage.ts`）
- `readStorage` / `writeStorage` / `removeStorage` は接頭辞と名前を受け取る。
- `exportSiteData(prefix)` は `version: 1` の JSON で、`^接頭辞[a-z0-9_]+$` に合うキーだけを集める。JSON として読める値はオブジェクトにし、それ以外は文字列のままにする。
- `importSiteData(prefix, value)` は同じ形のオブジェクトを受け取り、一致する既存キーを消してから書き戻す。接頭辞の違うキーは触らない。

### 今日のピックアップ

- ファイル: `src/utils/addons/daily-pick.ts`
- `dailyPick(items, 'YYYY-MM-DD')` は id の昇順にしてから、FNV-1a のハッシュ剰余で1件を決める。配列の元の並びには依存しない。不正な日付は例外。0件は `null`。
- 画面から呼ぶときは `utcDateKey()` を渡すと、ビルド日ではなく開いた日の UTC 日付になる。端末の日付は `localDateKey()`。`shiftIsoDate(isoDate, days)` は暦日を前後に動かす。
- トップの「今日のピックアップ」は、ゲームの slug を `id` にした配列へ `localDateKey()` を渡す。

### 関連ゲーム

- ファイル: `src/utils/addons/related-items.ts`
- `relatedItems(current, items, limit)` は、共通タグの数に同じカテゴリなら 0.25 を足し、スコアの高い順（同点は id 順）に取る。足りなければ同じカテゴリで埋める。自分自身は含めない。
- ゲームページのガイドは、この関数で関連4件を出す。
