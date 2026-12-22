# gic-kit

姉妹サイトで使い回す画面部品、端末保存、アクセスレポート取得の置き場。新規サイトの土台は `astro-micro-starter`。ここには、必要なものだけを後から取り込む。

稼働中の `bodic` / `knowgic` / `playgic` は、各サイトの `package.json` で次を使う。本番ビルドの正はこの vendor コピー。

```json
"gic-kit": "file:./vendor/gic-kit"
```

隣ディレクトリでの開発用として、次の宣言も使える。パッケージは非公開で、npm には出していない。

```json
"gic-kit": "file:../gic-kit"
```

## 取り込み時の Vite と Tailwind

`astro.config.mjs` の `vite` に次を足す。`preserveSymlinks` が無いと、`file:` 依存の解決先が実体ディレクトリに変わり、Tailwind の走査パスとずれる。`server.fs.allow` は開発サーバーがキットのファイルを読めるようにする。隣ディレクトリ参照のときだけ `allow: ['..']` が要る。vendor 参照ではサイト内の `vendor/gic-kit` を読む。

```js
vite: {
  plugins: [tailwindcss()],
  resolve: { preserveSymlinks: true },
  server: { fs: { allow: ['..'] } },
}
```

`src/styles/global.css` の先頭付近。本番の vendor 参照:

```css
@import "tailwindcss";
@source "../../vendor/gic-kit";
```

隣ディレクトリでの開発用:

```css
@import "tailwindcss";
@source "../../../gic-kit";
```

`@source` は、キット内のクラス名を生成 CSS に含めるための指定。サイト側の CSS からキット実体までの相対パスにする。vendor の例は `src/styles/global.css` から見て `../../vendor/gic-kit`。隣ディレクトリの例は `../../` でリポジトリルート、もう一つ上で隣の `gic-kit`。

## 部品

import はパッケージ名 `gic-kit` の export を使う。値の例は置かない。

| 部品 | 場所 | import |
| --- | --- | --- |
| まとめて再エクスポート | `src/index.ts` | `gic-kit` |
| 文書タイトル、WebSite の JSON-LD | `src/document.ts` | `gic-kit/document` |
| head の meta、canonical、確認用 meta | `components/DocumentHead.astro` | `gic-kit/components/DocumentHead.astro` |
| ヘッダー、フッター、main、スキップリンク | `components/SiteHeader.astro`、`SiteFooter.astro`、`SiteMain.astro`、`SkipLink.astro` | `gic-kit/components/サイト名.astro` |
| モーダル | `components/ModalDialog.astro` | `gic-kit/components/ModalDialog.astro` |
| 姉妹サイト一覧 | `src/sisters.ts`、`src/sister-list.ts`、`components/SisterLinksList.astro` | `gic-kit/sisters`、`gic-kit/sister-list`、`gic-kit/components/SisterLinksList.astro` |
| 数値とスライダーの同期 | `src/range.ts` | `gic-kit/range` |
| localStorage とバックアップ | `src/storage.ts` | `gic-kit/storage` |
| クリップボードへコピー | `src/clipboard.ts` | `gic-kit/clipboard` |
| ホーム画面への追加案内 | `src/install-prompt.ts` | `gic-kit/install-prompt` |
| Service Worker の登録 | `src/service-worker.ts` | `gic-kit/service-worker` |
| アクセスレポート | `scripts/fetch-analytics.py` | 下記のコマンド |

### レイアウト

`DocumentHead` は `description`、`documentTitle`、`canonicalHref`、`themeColor`、`siteName` を受け取る。`verification` が空のときは `google-site-verification` を出さない。OGP の画像とテーマ保存キーは任意。

`SiteHeader` と `SiteFooter` は slot とクラス名を受け取る。フッターの姉妹リンクは `SISTER_FOOTER_LINK`（`/sister-links`、ラベル「姉妹リンク」）。

```astro
---
import DocumentHead from 'gic-kit/components/DocumentHead.astro';
import { SISTER_FOOTER_LINK } from 'gic-kit/sisters';
---
```

### 姉妹リンク

掲載は Knowgic（`https://knowgic.pages.dev`）、Bodic（`https://diet-tools.pages.dev`）、Playgic（`https://playgic.pages.dev`）。`SisterLinksList` の `here` に自サイトの id（`knowgic`、`bodic`、`playgic`）を渡すと、その行は「このサイト」になり外部リンクにしない。見た目は `preset`（同じ id）か `style` の一部上書き。

```astro
---
import SisterLinksList from 'gic-kit/components/SisterLinksList.astro';
---
<SisterLinksList here="bodic" preset="bodic" />
```

### スライダー

`bindSliderFields(document)` は、`input[type="range"][data-range-for]` と、その値と同じ id の数値欄を双方向に更新する。範囲外の数値はスライダー側だけ範囲内に収める。

### 保存とバックアップ

`readStorage` / `writeStorage` / `removeStorage` は接頭辞と名前を受け取る。キーは接頭辞 + 名前。`exportSiteData(prefix)` は `version: 1` の JSON で、`^接頭辞[a-z0-9_]+$` だけを集める。`importSiteData(prefix, value, options)` は同じ接頭辞の既存キーを消してから書き戻す。`requireVersion` と `invalidMessage` でサイトごとの拒否文を渡せる。

### コピーとインストール案内

`copyText(text)` はクリップボードへ書き、失敗時は `false`。`formatBracketShare(title, body)` は `【title】` の共有文面。

`bindInstallPrompt(dismissKey)` は `#install-prompt`、`#install-ios`、`#install-action`、`#install-dismiss` を操作する。閉じた印は渡した `localStorage` キーに `1` を書く。

### Service Worker

`bindServiceWorker(production)` は本番のときだけ `/sw.js` を登録する。第2引数 `playgic` は、本番で更新を即反映し、開発時は登録解除と Cache Storage の削除だけを行う。`localStorage` は消さない。

## 計測ビーコン方針（姉妹3サイト）

稼働中の Bodic / Knowgic / Playgic は **Cloudflare Pages の Web Analytics 自動挿入** に揃える。

- ソースの `BaseLayout` に beacon スニペットを直書きしない（`astro dev` の計測汚染と二重挿入を避ける）。
- Pages プロジェクト側で Web Analytics をオンにし、自動挿入以外の手動トークン挿入はオフにする。
- プライバシー文言は「Cookie なしの Cloudflare Web Analytics」で揃える。トークン値は文書・git に書かない。

新規サイトで手動トークンが必要なときだけ、Pages 自動挿入をオフにしたうえで本番ビルド限定の環境変数方式（`PUBLIC_CF_BEACON_TOKEN`）を使う。既存3サイトでは使わない。

## アクセスレポート

直近24時間と直近7日間。訪問数は `sum.visits`、ページビューは `count`。国別（日本と海外）、人気ページ上位15件、参照元上位10件、デバイス別。API トークンとアカウント ID は `gic-kit/.env` の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID`。値はこのリポジトリに書かない。`.env.example` は空。`.env` と `reports/` は `.gitignore` にある。レポートは `c:\Users\ryota\projects\gic-kit\reports` に書き、コミットしない。

普段の実行は `scripts/bat/` の4バッチ、またはこのディレクトリでの `--all` / `--site`。`gic-kit/.env` に `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が揃っていれば、それを使う。キットに無いときは、隣の `bodic` / `knowgic` / `playgic` のうち認証の入った `.env` を予備として使う。出力先はキット本体から実行しても、サイトの `vendor/gic-kit` から実行しても、`c:\Users\ryota\projects\gic-kit\reports`。

サイト名は `bodic`（`diet-tools.pages.dev`）、`knowgic`（`knowgic.pages.dev`）、`playgic`（`playgic.pages.dev`）。

個別（`c:\Users\ryota\projects\gic-kit\reports\sites\<名前>\analytics-report.md`）:

```text
python scripts/fetch-analytics.py --site bodic
python scripts/fetch-analytics.py --site knowgic
python scripts/fetch-analytics.py --site playgic
```

一括（`c:\Users\ryota\projects\gic-kit\reports\all\<名前>\analytics-report.md` と横並びの `c:\Users\ryota\projects\gic-kit\reports\all\analytics-report-3hosts.md`）:

```text
python scripts/fetch-analytics.py --all
```

`--all` は訪問・PV・人気パス・参照元・デバイスを 24h / 7d で3サイト並べる。`--site` や `--host` とは同時に指定できない。

サイト名が無いホストは `--host`。出力は `c:\Users\ryota\projects\gic-kit\reports\sites\<ホスト名>\analytics-report.md`（ドットはハイフン）。

```text
python scripts/fetch-analytics.py --host example.pages.dev
```

各サイトの `scripts/fetch-analytics.py` は kit 本体への薄い入口。引数なしの既定はサイトごと（Bodic=`bodic`、Knowgic=`knowgic`、Playgic=`playgic`）。`.env` の `ANALYTICS_SITE` または `ANALYTICS_HOST` でも指定できる。

```text
python scripts/fetch-analytics.py
python scripts/fetch-analytics.py --site playgic
python scripts/fetch-analytics.py --all
```

組み立てだけ確認するときは `python scripts/test_fetch_analytics.py`。このコマンドは API を呼ばない。

Windows でターミナルを開かずに実行するときは `scripts/bat/` を使う。一括は `analytics-all.bat`。サイト別は `analytics-bodic.bat`、`analytics-knowgic.bat`、`analytics-playgic.bat`。ショートカットの作り方、出力の読み方、認証、失敗したときの確認は `docs/analytics-guide.md`。
