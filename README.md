# Playgic

世界各国のダイス、ボードゲーム、数字パズルを遊ぶ静的サイトです。公開サイトは [https://playgic.pages.dev](https://playgic.pages.dev) です。パッケージ名は `playgic` です。戦績はブラウザの `localStorage` にだけ保存します。

## コマンド

| コマンド | 内容 |
| :--- | :--- |
| `npm install` | 依存関係を入れる |
| `npm run dev` | 開発サーバー |
| `npm test` | ゲームと部品の単体テスト |
| `npm run build` | 静的サイトを `dist/` に書き出す |

## ディレクトリ

```text
src/                 本番の Astro サイト
  pages/             公開 URL
  games/             ゲームごとのロジックと画面
  components/        ページ部品と game-ui
  data/              サイト設定とゲーム一覧
  utils/addons/      保存、今日のピックアップ、関連ゲーム
public/              アイコン、manifest、Service Worker
scripts/             アクセス解析の入口
docs/                実装の現状、ゲーム設計、部品カタログ
vendor/gic-kit/      姉妹サイト共通キットのコピー
```

## 文書

- [実装の現状](docs/system-state.md)
- [ゲーム設計](docs/GAME_DESIGN_SPEC.md)
- [部品カタログ](docs/parts-catalog.md)
