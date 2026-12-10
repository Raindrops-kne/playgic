# gic-kit

姉妹サイトで使い回す画面部品、端末保存、アクセスレポート取得の置き場。新規サイトの土台は `astro-micro-starter`。ここには、必要なものだけを後から取り込む。

依存の宣言（各サイトの `package.json`）:

```json
"gic-kit": "file:../gic-kit"
```

`gic-kit` は隣のディレクトリに置く。パッケージは非公開で、npm には出していない。

## 取り込み時の Vite と Tailwind

`astro.config.mjs` の `vite` に次を足す。`preserveSymlinks` が無いと、`file:` 依存の解決先が実体ディレクトリに変わり、Tailwind の走査パスとずれる。`server.fs.allow` は開発サーバーがキットのファイルを読めるようにする。

```js
vite: {
  plugins: [tailwindcss()],
  resolve: { preserveSymlinks: true },
  server: { fs: { allow: ['..'] } },
}
```

`src/styles/global.css` の先頭付近:

```css
@import "tailwindcss";
@source "../../../gic-kit";
```

`@source` は、キット内のクラス名を生成 CSS に含めるための指定。サイト側の CSS から `gic-kit` ディレクトリまでの相対パスにする。上の例は `src/styles/global.css` から見て `../../` でリポジトリルート、もう一つ上で隣の `gic-kit`。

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

直近24時間と直近7日間。訪問数は `sum.visits`、ページビューは `count`。国別（日本と海外）、人気ページ上位15件、参照元上位10件、デバイス別。API トークンとアカウント ID は `.env` の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID`。値はこのリポジトリに書かない。`.env.example` は空。`reports/` と `.env` は `.gitignore` にある。

このディレクトリで直接実行できる。作業ディレクトリの `.env` に `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が無いときは、隣の `bodic` / `knowgic` / `playgic` のうち認証の入った `.env` を使う。出力先は実行時の作業ディレクトリの `reports/`。

サイト名は `bodic`（`diet-tools.pages.dev`）、`knowgic`（`knowgic.pages.dev`）、`playgic`（`playgic.pages.dev`）。

個別（`reports/sites/<名前>/analytics-report.md`）:

```text
python scripts/fetch-analytics.py --site bodic
python scripts/fetch-analytics.py --site knowgic
python scripts/fetch-analytics.py --site playgic
```

一括（`reports/all/<名前>/analytics-report.md` と横並びの `reports/all/analytics-report-3hosts.md`）:

```text
python scripts/fetch-analytics.py --all
```

`--all` は訪問・PV・人気パス・参照元・デバイスを 24h / 7d で3サイト並べる。`--site` や `--host` とは同時に指定できない。

サイト名が無いホストは `--host`。出力は `reports/sites/<ホスト名>/analytics-report.md`（ドットはハイフン）。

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
