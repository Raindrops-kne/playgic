# 新規サイトの公開セットアップ（ブラウザ作業）

最終更新: 2026-12-04

新規の静的サイト（`astro-micro-starter` を複製した睡眠・休息・コンディション管理など）を、Cloudflare Pages に出してから検索とアクセス計測を有効にするときのチェックリスト。ダッシュボード操作はブラウザで行う。コード側の受け皿はスターターに入っている。

稼働中の Playgic（`https://playgic.pages.dev`）、Knowgic（`https://knowgic.pages.dev`）、Bodic（`https://diet-tools.pages.dev`）には、この手順をやり直さない。3サイトの計測は **Pages の Web Analytics 自動挿入** に揃えており、ソースへ beacon を直書きしない。確認用トークンはサイトごとに別に発行する。新規サイトで手動トークン方式を使うときだけ、下表の `PUBLIC_CF_BEACON_TOKEN` と「Pages 自動挿入オフ」を使う。

スターターで書き換える値:

| 項目 | 場所 | 未設定のとき |
| --- | --- | --- |
| 本番 URL | `PUBLIC_SITE_URL`（`.env` または Pages のビルド環境変数） | `https://example.com`。canonical、OGP、`sitemap-index.xml`、`robots.txt` の Sitemap 行がこのオリジンになる |
| Search Console の確認コード | `PUBLIC_GOOGLE_SITE_VERIFICATION` | `<meta name="google-site-verification">` は出さない |
| Web Analytics のトークン | `PUBLIC_CF_BEACON_TOKEN`（新規サイトの手動方式のみ） | 稼働3サイトは Pages 自動挿入を使い、この変数は使わない。手動方式では未設定時 beacon なし。`astro dev` では出さない |

トークンは HTML に出る公開値である。`.env` はコミットしない。`.env.example` の見本 URL は `https://example.com` のままにする。

## 1. Cloudflare Pages のデプロイと本番 URL

- [ ] GitHub にリポジトリを作り、スターター一式をプッシュする。
- [ ] Cloudflare Dashboard の Workers & Pages で、その Git リポジトリを Pages プロジェクトに接続する。
- [ ] ビルド設定はリポジトリの `package.json` に合わせる（`npm run build`、出力 `dist`）。Node は 22.23.4 以上。
- [ ] 本番 URL が決まったら、Pages のビルド環境変数に `PUBLIC_SITE_URL` を入れる。例: `https://example.pages.dev`（末尾スラッシュなしでよい）。カスタムドメインを正規 URL にする場合は、その `https://` URL を入れる。
- [ ] デプロイが成功したら、ブラウザで `https://〇〇.pages.dev/` を開き、トップが表示されることを確認する。
- [ ] 表示されたホスト名を、以降の Search Console と Web Analytics で使う。別ホストを混ぜない。

## 2. Cloudflare Web Analytics の登録と組み込み

- [ ] Cloudflare Dashboard の Web Analytics（Web 分析）でサイトを追加する。
- [ ] ホスト名は本番の `〇〇.pages.dev`（カスタムドメインが正規ならそのホスト名）を直接入力する。
- [ ] 発行されたスニペットの `data-cf-beacon` から `token` の値だけを取り、Pages のビルド環境変数 `PUBLIC_CF_BEACON_TOKEN` に入れる。共通レイアウトは、本番ビルドの `<head>` に `https://static.cloudflareinsights.com/beacon.min.js` を 1 回だけ出す。スニペット本体をレイアウトへ重ねて貼らない。
- [ ] Pages プロジェクト側の Web Analytics 自動挿入はオフのままにする。オンにすると beacon が 2 回読み込まれる。
- [ ] 環境変数を保存して再デプロイする。本番 HTML のソースに beacon が 1 つだけあることを確認する。ローカルの `astro dev` には出ない。

## 3. Google Search Console のプロパティ登録と所有権確認

- [ ] Google Search Console でプロパティを追加する。種類は「URL プレフィックス」。値は `PUBLIC_SITE_URL` と同じ本番 URL（例: `https://〇〇.pages.dev`）。
- [ ] 確認方法は HTML タグを選ぶ。`content` の値だけを `PUBLIC_GOOGLE_SITE_VERIFICATION` に入れて再デプロイする。未設定のビルドには空の meta は出ない。
- [ ] 確認用 HTML ファイルを使う場合は、そのファイルを `public/` に置いてデプロイする。メタタグとファイルの両方は要らない。ファイル方式のときは `PUBLIC_GOOGLE_SITE_VERIFICATION` は空のままにする。
- [ ] デプロイ後、本番ページのソースに `<meta name="google-site-verification" content="...">` があること（または確認用 HTML が 200 で開けること）を見てから、Search Console で「確認」を実行する。

## 4. サイトマップ送信と公開 URL テスト

- [ ] ブラウザで `https://〇〇.pages.dev/sitemap-index.xml` を直接開く。XML が表示され、子の `sitemap-0.xml` と各ページの `<loc>` が本番オリジンになっていることを確認する。`robots.txt` の `Sitemap:` も同じ URL を指す。
- [ ] `https://〇〇.pages.dev/links` を開き、姉妹サイト一覧と、フッターの「姉妹サイト」から戻れることを確認する。
- [ ] Search Console の「サイトマップ」に `https://〇〇.pages.dev/sitemap-index.xml` を送信する。`sitemap-0.xml` はインデックス側から読まれるので、重ねて送らなくてよい。
- [ ] 「URL 検査」にトップの本番 URL を入れ、ページが取得できることを確認してから「インデックス登録をリクエスト」を実行する。

## 5. 数日後から 1 週間後の反映確認

- [ ] Cloudflare Web Analytics で、本番ホストのページ閲覧が記録されていることを確認する。開発サーバーのアクセスは対象外。
- [ ] Search Console のサイトマップで、取得が成功し、検出された URL 数が増えていることを確認する。反映直後は 0 件のままのことがある。
- [ ] URL 検査でトップが「登録済み」に近づいているかを見る。リクエスト直後にインデックスされるとは限らない。

## 公開前にスターター側で合わせるもの

ダッシュボード作業の前に、複製したリポジトリで次を終えておく。

- [ ] `src/data/site.ts` のサイト名、タグライン、説明、テーマカラー、`STORAGE_PREFIX`。
- [ ] `src/data/sisters.ts` に自分のサイトを足すときだけ、`CURRENT_SITE_ID` をその `id` にする。足すまでは Knowgic / Bodic / Playgic への外部リンクだけになる。
- [ ] `public/manifest.webmanifest`、`public/favicon.svg`、`public/sw.js` のキャッシュ名。
- [ ] `src/pages/privacy.astro` の計測・広告・連絡手段。連絡先が無い文面のまま公開しない。
- [ ] `npm test` と `npm run build` が通ること。
