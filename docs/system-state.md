# Playgic システム現状

最終更新: 2026-12-03

世界各国のダイス、ボードゲーム、数字パズルを遊ぶ静的サイト。公開 URL は `https://playgic.pages.dev`。`astro.config.mjs` は `PUBLIC_SITE_URL` が無いときこの URL を `site` に使う。`@astrojs/sitemap` が `sitemap-index.xml` を出力し、`public/robots.txt` の Sitemap は `https://playgic.pages.dev/sitemap-index.xml`。

## 画面

- `/` … ヘッダーは `Playgic`、`ゲーム一覧`、`戦績・記録`。ファーストビューは端末のローカル日付で決まる「今日のピックアップ」1件。その下にカテゴリタブ（すべて / ダイス＆カード / ボードゲーム / 数字・パズル / 記憶・反射 / 2人対戦可）、検索、56件のカード。カードはゲーム名、原産地、一言、人数、自分の勝利数または自己ベストだけを出す。該当 0 件のときだけ「該当するゲームはまだありません。」`<title>` は `Playgic`。meta description は `src/data/site.ts` の `SITE_DESCRIPTION`。canonical と `og:url` は `https://playgic.pages.dev/`。OGP は `og:title`、`og:description`、`og:type`、`og:locale`、`og:url` と Twitter card。JSON-LD は `WebSite`。
- `/games/[slug]` … `src/data/games.ts` の `GAMES` から静的生成。対戦ゲームは「VS AI」とローカル対戦を切り替えられる。ルールは折りたたみの1行。終了時に「もう一度遊ぶ」と「結果をコピー」。`<title>` は `ゲーム名 | Playgic`。meta description は各ゲームの `description`。canonical、`og:url`、`VideoGame` の `url` は同じ `https://playgic.pages.dev/games/<slug>/`。OGP はトップと同じ5項目と Twitter card。JSON-LD は `WebSite` と `VideoGame`。
- `/privacy` `/disclaimer` `/contact` … 法務。問い合わせフォームとメールアドレスは未設置。フッターからリンクする。フッターには Bodic（`https://diet-tools.pages.dev`）と Knowgic（`https://knowgic.pages.dev`）もある。

広告枠、おすすめ商品、スライダー、比較バーはリポジトリに残っているが、どの画面にも載せていない。

## 収録ゲーム（56）

メタデータは `src/data/games.ts`。ロジックは `src/games/<slug>/logic.ts`、画面は同ディレクトリの `ui.ts`、ページへの取り付けは `src/components/games/*.astro`。

| slug | タイトル | カテゴリ | 原産 | 記録 |
| --- | --- | --- | --- | --- |
| `yahtzee` | ヤッツィー | ダイス＆カード | 米国・北欧 | 最高点 |
| `number-match` | マッチングナンバーズ | 数字・パズル | 欧州 | 最高点 |
| `mancala` | マンカラ | ボードゲーム | アフリカ・中東 | 勝利 |
| `ludo` | ルドー | ボードゲーム | インド・英国 | 勝利 |
| `shut-the-box` | シャット・ザ・ボックス | ダイス＆カード | 英国 | 最少残点 |
| `nine-mens-morris` | ナイン・メンズ・モリス | ボードゲーム | 古代ローマ | 勝利 |
| `reversi` | リバーシ | ボードゲーム | 英国 | 勝利 |
| `connect-4` | 四目並べ | ボードゲーム | 米国・欧州 | 勝利 |
| `farkle` | ファーケル | ダイス＆カード | 中世欧州 | 勝利 |
| `pig` | ピッグ・ダイス | ダイス＆カード | 米国 | 勝利 |
| `generala` | ジェネララ | ダイス＆カード | 南米 | 最高点 |
| `backgammon` | バックギャモン | ボードゲーム | 古代メソポタミア | 勝利 |
| `chinese-checkers` | チャイニーズチェッカー | ボードゲーム | ドイツ | 勝利 |
| `dots-and-boxes` | ドット＆ボックス | ボードゲーム | フランス | 勝利 |
| `gomoku` | 五目並べ | ボードゲーム | 東アジア | 勝利 |
| `hex` | ヘックス | ボードゲーム | デンマーク・米国 | 勝利 |
| `2048` | 2048 | 数字・パズル | イタリア | 最高点 |
| `sudoku` | 数独 | 数字・パズル | スイス・日本 | 最短秒 |
| `nonogram` | ノノグラム | 数字・パズル | 日本 | クリア |
| `make-10` | メイク10 | 数字・パズル | 日本 | 正解数 |
| `lights-out` | ライツアウト | 数字・パズル | 米国 | 最少手数 |
| `minesweeper` | マインスイーパー | 数字・パズル | 米国 | 最短秒 |
| `fifteen-puzzle` | 15パズル | 数字・パズル | 米国 | 最少手数 |
| `nim` | ニム | ボードゲーム | 古代中国・欧州 | 勝利 |
| `blackjack` | ブラックジャック | ダイス＆カード | フランス・米国 | 最高チップ |
| `high-low` | ハイ＆ロー | ダイス＆カード | 世界定番 | 連続正解 |
| `solitaire` | ソリティア | ダイス＆カード | 米国 | 最短秒 |
| `memory-match` | 神経衰弱 | 記憶・反射 | 世界定番 | 最少手数 |
| `shisen-sho` | 四川省 | 数字・パズル | 東アジア | 最短秒 |
| `reflex` | 反射神経 | 記憶・反射 | 世界定番 | 平均ms |
| `digit` | 瞬間数字記憶 | 記憶・反射 | 世界定番 | 最高桁 |
| `sequence` | パネル記憶 | 記憶・反射 | 世界定番 | 最高ラウンド |
| `liars-dice` | ライアーズ・ダイス | ダイス＆カード | ペルー・南米 | 勝利 |
| `ship-captain-crew` | シップ・キャプテン・クルー | ダイス＆カード | 英国・北欧 | 勝利 |
| `twenty-six` | トゥエンティシックス | ダイス＆カード | 米国 | 最高点 |
| `cee-lo` | チンチロリン | ダイス＆カード | 日本・東アジア | 勝利 |
| `bunco` | バンコ | ダイス＆カード | 英国・米国 | 勝利 |
| `royal-game-of-ur` | ウルの王室ゲーム | ボードゲーム | 古代メソポタミア | 勝利 |
| `fanorona` | ファノロナ | ボードゲーム | マダガスカル | 勝利 |
| `bagh-chal` | バグチャル | ボードゲーム | ネパール | 勝利 |
| `hnefatafl` | フネファタフル | ボードゲーム | 北欧 | 勝利 |
| `surakarta` | スラカルタ | ボードゲーム | インドネシア | 勝利 |
| `konane` | コナネ | ボードゲーム | ハワイ | 勝利 |
| `mu-torere` | ム・トレレ | ボードゲーム | ニュージーランド・マオリ | 勝利 |
| `alquerque` | アルケルク | ボードゲーム | 中東・スペイン | 勝利 |
| `hasami-shogi` | はさみ将棋 | ボードゲーム | 日本 | 勝利 |
| `tabula` | タブラ | ボードゲーム | 古代ローマ | 勝利 |
| `freecell` | フリーセル | ダイス＆カード | 米国 | 最短秒 |
| `pyramid-solitaire` | ピラミッド | ダイス＆カード | 欧州・米国 | 枚数 |
| `golf-solitaire` | ゴルフ | ダイス＆カード | 米国 | 最大コンボ |
| `clock-patience` | クロック | ダイス＆カード | 英国 | 勝利 |
| `peg-solitaire` | ペグ・ソリティア | 数字・パズル | フランス・英国 | 最少残ピン |
| `tower-of-hanoi` | ハノイの塔 | 数字・パズル | フランス・ベトナム | 最少手数 |
| `mastermind` | マスターマインド | 数字・パズル | イスラエル・英国 | 最少手数 |
| `kakuro` | カックロ | 数字・パズル | 米国・日本 | 最短秒 |
| `hashiwokakero` | 橋をかけろ | 数字・パズル | 日本 | 最短秒 |

対戦（`versus: true`）は VS AI と、1台での交互プレイに対応する。ソロのゲームにその切替は出ない。ルドーのローカル対戦は 2人・3人・4人を選べ、VS AI は赤が人間の4人戦。五目並べは連珠の禁手なし。バックギャモンにダブリングキューブは無い。15パズルは最少手数を `best` に、タイムを `time` に保存する。ピラミッドは消した枚数を `best` に、全消しのときだけ秒を `time` に保存する。神経衰弱の VS AI 画面にはソロ手数モードがある。ノノグラムは 5×5 が 3 問、10×10 が 2 問。マインスイーパーは初級 9×9・地雷 10 と中級 12×12・地雷 22。ライツアウトは 3×3 / 4×4 / 5×5。ソリティアの山札は 1 枚引き。ライアーズ・ダイスは1をワイルドにしない。トゥエンティシックスは指定の目1個につき5点、累計26個以上で20点。チンチロリンはピンゾロ、アラシ、シゴロ、目あり、役なし、ヒフミの順で5回勝負。バンコはラウンド番号と同じ目だけ加点し、3つ揃うと21点で連続手番。ウルは14マスの経路で、ロゼッタ（3・7・13）は安全かつ連続手番。ファノロナは縦横斜めの接近と離脱で列を取り、連鎖中は来た方向へ戻れない。バグチャルは山羊が先手で、虎は5匹捕食、山羊は虎を封じれば勝ち。VS AI では選んだ側の勝ちを記録し、ローカル対戦は山羊側を席 0 とする。フネファタフルは包囲が先手。王は四隅へ出れば護衛の勝ち、四方（盤端・空の王座・空の隅を含む）を塞がれれば包囲の勝ち。VS AI では選んだ側、ローカル対戦では包囲側を席 0 とする。スラカルタの通常移動は8方向1歩、捕獲は円弧を1回以上通る経路だけ。コナネは6×6と8×8。黒が先に1個除き、その後ジャンプする。VS AI では選んだ側、ローカル対戦では黒を席 0 とする。ム・トレレは中央へ入るとき、動かす駒の隣に相手が必要。アルケルクは取れる手があるときそれを指す。はさみ将棋は5枚取るか盤上で3枚差なら勝ち。タブラはゾロ目を4回振り、相手が1個のマスは盤外へ戻し、2個以上には止まれない。フリーセルの空列にはどの札でも置け、組札へは安全な札だけ自動で送る。ゴルフはAとKをつなげず、山札を引くとコンボが切れる。クロックはKを中央、Aを1時とする。ペグ・ソリティアは英国式十字33穴で、中央に1本残すと勝ち。ハノイの塔は3〜6枚で手数の自己ベストを共有する。マスターマインドは6色4桁、重複あり、10回。カックロは5×5と7×7。橋をかけろは「十字路」と「二重橋」。

## 保存

- キーは `playgic_stats`（接頭辞 `playgic_` + `stats`）。値は slug ごとの `{ plays, wins, best, time }`。`time` が無い記録は `null`。15パズルは手数とタイム、ピラミッドは枚数と全消しタイムの両方を書く。
- 読み書きは `src/games/shared/stats.ts`。更新時に `playgic-stats` を発火し、ヘッダーのモーダルとカードが追従する。
- 勝利数は、VS AI では人間（先手・赤・席 0）の勝ち、ローカル対戦でも席 0 の勝ちを数える。終局時にプレイ回数を 1 増やす。マッチングナンバーズは得点が付いた時点でプレイと最高点を更新する。
- `src/utils/addons/storage.ts` のバックアップ対象は `^playgic_[a-z0-9_]+$`。

## 新規ゲームの追加

1. `src/data/games.ts` の `GAMES` に `slug`、`title`、`englishTitle`、`origin`、`category`、`players`、`playTime`、`tagline`、`scoreType`、`scoreLabel`、`rule`、`versus`、`localLabel`、`description`、`playersMin`、`playersMax`、`genre` を足す。
2. `src/games/<slug>/logic.ts` と、`mount` を出す `ui.ts` を追加する。
3. `src/components/games/<Name>.astro` で `boot(mount)` を呼ぶ。
4. `src/pages/games/[slug].astro` に import と `{slug === '<slug>' && <Name />}` を足す。`getStaticPaths` は `GAMES` を読むので、パスの配列は手で増やさない。
5. 必要なら `src/games/<slug>/logic.test.ts` を足す。`npm test` と `npm run build` を通す。

収録は 56 本。さらに足しても、絞り込みと検索は同じタブと入力欄のまま動く。

## テスト

- `npm test` は `src/**/*.test.ts`。ヤッツィーの役、マッチングナンバーズのペア接続、マンカラの種まきと横取り、ファーケルの役、ヘックスの連結、2048 の合体、数独の生成と重複、15パズルの可解性、ソリティアの移動、四川省の経路に加え、ルドー、バックギャモン、チャイニーズチェッカー、ナイン・メンズ・モリス、カタログ（56 slug と各 `mount`）、ライアーズ・ダイスの宣言、ウルのロゼッタ、ファノロナの連続捕獲、フリーセルの移動、マスターマインドの Hit / Blow、橋をかけろの連結、カックロの完成判定のテストがある。
- 既存の `src/utils/__tests__/` も対象のまま。

## データ

- `src/data/site.ts` … `Playgic`、タグライン「紙面のように遊ぶ、世界のゲーム」、テーマカラー `#FAF8F5`、`STORAGE_PREFIX` `playgic_`
- `src/data/recommendations.ts` と `src/data/entries/` はスターターの見本のまま。画面には出さない。

## 収集

- `scripts/auto_collect.py` のモードは `fetch`、`format`、`merge`、`all`。既定の件数は 3。Playgic のゲームページはこのパイプラインを使わない。
- カテゴリ、検索語、Wikipedia の URL、User-Agent、モデル名、類似度、出力先は `scripts/collect.config.json`。本文の型は `scripts/content.schema.json`。プロンプトは `scripts/collect.prompt.txt`。
- 初期カテゴリは `reference` と `notes`。`src/data/entries/` はプレースホルダーのまま。
- npm script は `collect:fetch`、`collect:format`、`collect:merge`、`collect:all`。
- `.github/workflows/auto-collect.yml` は `workflow_dispatch` だけが有効。`schedule` の cron はコメントアウトしてある。

## 新サイトで収集を有効にする

1. `scripts/collect.config.json` の `userAgent`、`wikipedia`、`categories` をサイトの題材に変える。
2. `scripts/content.schema.json` と `scripts/collect.prompt.txt` を、そのサイトの型に変える。
3. `src/data/entries/` のプレースホルダーを実データに差し替えるか、空配列にする。
4. `python -m venv .venv` のあと、`.venv` で `python -m pip install -r scripts/requirements.txt` を実行する。`.env.example` を `.env` にコピーし、`GEMINI_API_KEY` を書く。`.env` はコミットしない。
5. GitHub の Actions secrets に `GEMINI_API_KEY` を登録する。
6. リポジトリの Settings → Actions → General → Workflow permissions を Read and write permissions にする。
7. 手動実行は Actions の Auto collect content。定期実行は `.github/workflows/auto-collect.yml` の `schedule` と `cron` のコメントを外してから有効になる。

## 設定

- パッケージ名 `playgic`。Astro、Tailwind CSS 4（Vite プラグイン）、`@astrojs/sitemap`、Vitest。Node `>=22.23.4`。
- 公開 URL は `https://playgic.pages.dev`。`astro.config.mjs` の `site` は `PUBLIC_SITE_URL` が無いときこの値。ビルドは `@astrojs/sitemap` で `sitemap-index.xml` を出す。
- `src/layouts/BaseLayout.astro` の `<head>` に `google-site-verification` があり、content は `N1OwlLj1AeqrEHvMDSGzpEjWJ5LrVz0k-2YaGB0U_Mk`。全ページに出る。
- `public/sw.js` のキャッシュ名は `playgic-static-v1`。登録は本番ビルドのときだけ。
- `public/manifest.webmanifest` の name は Playgic、`theme_color` は `#FAF8F5`。
- `.env.example` は `PUBLIC_SITE_URL=https://example.com`、`PUBLIC_ENABLE_ADS=false`、`GEMINI_API_KEY=your_api_key_here`。実キーは無い。
- `.gitignore` は `.env`、`.venv/`、`data-staging/`、`__pycache__/` を除外する。

## 7. 転用可能な部品・機能カタログ（Reusable Modules）

2026-12-03 時点。使い方の手順は `docs/template-catalog.md`。

### サイト設定

- **部品名・機能概要**: 名称、タグライン、説明、テーマカラー、保存接頭辞を一か所で持つ。
- **関連ファイル一式**: `src/data/site.ts`
- **移植時の差し替えポイント**: 5つの定数。`public/manifest.webmanifest`、`public/favicon.svg`、`public/robots.txt`、`public/sw.js` のキャッシュ名、`astro.config.mjs` の公開 URL。現在値は名称 `Playgic`、色 `#FAF8F5`、接頭辞 `playgic_`、公開 URL `https://playgic.pages.dev`。
- **汎用度**: `[軽微な設定変更で可]`

### 共通レイアウト

- **部品名・機能概要**: OGP、絶対 canonical、JSON-LD、Google Search Console の確認用メタタグ、スリムヘッダー、戦績モーダル、フッター、本番時だけの Service Worker。
- **関連ファイル一式**: `src/layouts/BaseLayout.astro`、`src/styles/global.css`、`public/favicon.svg`、`public/manifest.webmanifest`、`public/robots.txt`、`public/sw.js`、`astro.config.mjs`
- **移植時の差し替えポイント**: `site.ts`、フッターの姉妹サイト URL、ヘッダーのリンク文言、`google-site-verification` の content。現在値は `N1OwlLj1AeqrEHvMDSGzpEjWJ5LrVz0k-2YaGB0U_Mk`。
- **汎用度**: `[軽微な設定変更で可]`

### ゲームカタログ

- **部品名・機能概要**: 全ゲームのメタデータ、カテゴリラベル、絞り込み、slug 検索。
- **関連ファイル一式**: `src/data/games.ts`
- **移植時の差し替えポイント**: `GAMES` の各フィールド、`CATEGORY_LABEL`、`FILTERS`。サイト URL はここには置かない。
- **汎用度**: `[ドメイン依存あり]`

### 動的ゲームページ

- **部品名・機能概要**: `GAMES` から `/games/[slug]` を静的生成し、対戦切替、1行ルール、終了パネル、`VideoGame` の JSON-LD を出す。
- **関連ファイル一式**: `src/pages/games/[slug].astro`、`src/components/games/*.astro`、`src/games/shared/boot.ts`
- **移植時の差し替えポイント**: ゲームごとの import と条件分岐。canonical と `VideoGame.url` は `Astro.url.pathname` と `Astro.site` から同じ絶対 URL。静的ビルドでは末尾スラッシュ付き。
- **汎用度**: `[ドメイン依存あり]`

### トランプの共通札

- **部品名・機能概要**: 52枚の山、スート表記、赤黒、Aを1/11にした手札合計、シャッフル。
- **関連ファイル一式**: `src/games/shared/cards.ts`
- **移植時の差し替えポイント**: スートの記号。ランクは 1 が A、13 が K。
- **汎用度**: `[そのまま移植可]`

### 戦績トラッカー

- **部品名・機能概要**: プレイ回数、勝利数、最高点または最少記録、任意のタイムを `localStorage` に保存し、モーダルとカードへ反映する。
- **関連ファイル一式**: `src/games/shared/stats.ts`、`src/utils/addons/storage.ts`、`src/layouts/BaseLayout.astro`、`src/pages/index.astro`
- **移植時の差し替えポイント**: 接頭辞 `playgic_`、キー名 `stats`、イベント名 `playgic-stats`、`scoreType`（`wins` / `high` / `low`）。`time` は秒の最小値。カード表示は `best` だけ。
- **汎用度**: `[軽微な設定変更で可]`

### ゲーム画面の共通シェル

- **部品名・機能概要**: DOM 生成、サイコロ描画、モード購読、終了パネル、結果コピー、手番の破棄。
- **関連ファイル一式**: `src/games/shared/shell.ts`、`src/games/shared/dice.ts`、`src/games/shared/boot.ts`
- **移植時の差し替えポイント**: モードイベント名 `playgic-mode`、盤面のルート `#game-root`。
- **汎用度**: `[軽微な設定変更で可]`

### 今日の1件

- **部品名・機能概要**: `YYYY-MM-DD` のハッシュから、id 順の配列で毎日1件を決める。
- **関連ファイル一式**: `src/utils/addons/daily-pick.ts`、`src/utils/__tests__/daily-pick.test.ts`、`src/pages/index.astro`
- **移植時の差し替えポイント**: 要素は `id: string`。トップはゲーム slug を id にし、`localDateKey()` を渡す。
- **汎用度**: `[そのまま移植可]`

### 端末保存とバックアップ

- **部品名・機能概要**: 接頭辞つき `localStorage` の読み書きと、JSON 一括エクスポート・インポート。
- **関連ファイル一式**: `src/utils/addons/storage.ts`、`src/utils/__tests__/storage.test.ts`
- **移植時の差し替えポイント**: 接頭辞。現在値は `playgic_`。キーの後半は `[a-z0-9_]+`。
- **汎用度**: `[軽微な設定変更で可]`

### 広告枠

- **部品名・機能概要**: `PUBLIC_ENABLE_ADS === "true"` のときだけ枠を描画する。画面には未配置。
- **関連ファイル一式**: `src/components/AdSlot.astro`
- **移植時の差し替えポイント**: 環境変数名、`slotId`、枠内に貼るタグ。
- **汎用度**: `[軽微な設定変更で可]`

### おすすめ商品

- **部品名・機能概要**: 有効な URL のボタンだけを出し、0件なら非表示。画面には未配置。
- **関連ファイル一式**: `src/components/RecommendedItems.astro`、`src/data/recommendations.ts`
- **移植時の差し替えポイント**: 商品名、説明、`groups`、リンクの URL。
- **汎用度**: `[軽微な設定変更で可]`

### 数値とスライダー

- **部品名・機能概要**: 数値欄とレンジの双方向更新。画面には未配置。
- **関連ファイル一式**: `src/components/addons/SliderField.astro`
- **移植時の差し替えポイント**: `id`、ラベル、単位、最小、最大、刻み。強調色は `THEME_COLOR`。
- **汎用度**: `[軽微な設定変更で可]`

### 関連項目

- **部品名・機能概要**: 共通タグと同じカテゴリの重みで、次に見せる項目を選ぶ。画面は未使用。
- **関連ファイル一式**: `src/utils/addons/related-items.ts`、`src/utils/__tests__/related-items.test.ts`
- **移植時の差し替えポイント**: `id`、`tags`、`category`。リンク先のパスは呼び出し側。
- **汎用度**: `[そのまま移植可]`

### 倍率換算

- **部品名・機能概要**: 入力 × 倍率を表示用の数値と、`{value}` を置き換えた文面にする。画面は未使用。
- **関連ファイル一式**: `src/utils/addons/scale.ts`、`src/utils/__tests__/scale.test.ts`
- **移植時の差し替えポイント**: `multiplier`、`resultTemplate`、`basis` のキー名、`template`。
- **汎用度**: `[そのまま移植可]`

### 比較バー

- **部品名・機能概要**: 最大値を 100% にした横棒。画面には未配置。
- **関連ファイル一式**: `src/components/addons/ComparisonBars.astro`、`src/utils/addons/comparison.ts`、`src/utils/__tests__/comparison.test.ts`
- **移植時の差し替えポイント**: `label`、`value`、`unit`、`heading`。`%` と `℃` は数値にスペースを入れない。
- **汎用度**: `[軽微な設定変更で可]`

### 閲覧進捗とお気に入り

- **部品名・機能概要**: id の配列を閲覧済みとお気に入りとして読み書きする。連続日数は、渡した日付が前日なら加算する。画面は未使用。
- **関連ファイル一式**: `src/utils/addons/progress.ts`、`src/utils/addons/storage.ts`、`src/utils/__tests__/progress.test.ts`
- **移植時の差し替えポイント**: 接頭辞。キー名は `seen_ids` と `favorite_ids`。
- **汎用度**: `[軽微な設定変更で可]`

### コンテンツ収集パイプライン

- **部品名・機能概要**: Wikipedia から一次ソースを集め、Gemini の structured output でスキーマどおりの JSON にし、`slug`・類似度・型を通過したものだけ本番 JSON へ追記する。
- **関連ファイル一式**: `scripts/auto_collect.py`、`scripts/collect.config.json`、`scripts/content.schema.json`、`scripts/collect.prompt.txt`、`scripts/requirements.txt`、`package.json`、`.env.example`、`src/data/entries/*.json`、`src/utils/__tests__/entries.test.ts`
- **移植時の差し替えポイント**: `userAgent` の URL、カテゴリ id と JSON ファイル名と `idPrefix`、検索語、`GEMINI_API_KEY`、モデル名 `gemini-2.5-flash`、`responseSchema`、文字数、`data-staging/raw_sources.json` と `candidates.json`。類似度は 0.75。
- **汎用度**: `[軽微な設定変更で可]`

### GitHub Actions の収集

- **部品名・機能概要**: 手動実行で収集し、差分があるときだけテストとビルドのあとコミットする。定期実行の cron はコメントアウトしてある。
- **関連ファイル一式**: `.github/workflows/auto-collect.yml`、`scripts/auto_collect.py`、`scripts/requirements.txt`、`package-lock.json`
- **移植時の差し替えポイント**: secret 名 `GEMINI_API_KEY`、cron、`count` の既定 3、コミット対象（`src/data` と `docs/system-state.md`）、コミットメッセージ。secret の値はワークフローに書かない。
- **汎用度**: `[軽微な設定変更で可]`

### 法務ページ

- **部品名・機能概要**: プライバシーポリシー、免責事項、お問い合わせ。戦績はブラウザ内だけ、という案内を含む。
- **関連ファイル一式**: `src/pages/privacy.astro`、`src/pages/disclaimer.astro`、`src/pages/contact.astro`
- **移植時の差し替えポイント**: 連絡手段、解析を入れた事実、広告を有効にした事実。サイト名と接頭辞は `site.ts` を参照する。改定日は 2026年12月3日。
- **汎用度**: `[軽微な設定変更で可]`
