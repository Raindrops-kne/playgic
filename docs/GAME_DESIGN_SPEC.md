# Playgic ゲーム設計・UI仕様

新規ゲームを足すとき、および既存ゲームを画面改修するときは、この文書と実装（`src/pages/games/[slug].astro`、`src/components/game-ui/`、`src/games/shared/`）を参照する。参照実装はヤッツィー、マンカラ、マッチングナンバーズ。

## 1. レイアウト

プレイ画面は `100dvh` かつ `overflow: hidden` の1画面で完結する。縦スクロールでルールや盤面を追わせない。単一の盤は `#game-root` の左右中央、上下も中央に置く。ヤッツィー、ジェネララ、マンカラ、ソリティア、フリーセル、ゴルフは横並びの幅を保つ。はみ出す盤は `#table-felt` の中で中央を基準に縮小する（`src/components/game-ui/cabinet.ts` の `fitStage`）。

3段は固定する。

| 段 | 要素 | 高さ |
| --- | --- | --- |
| 上 | `.cabinet-bar`。戻る、ゲーム名、`#game-hud`、対戦モード、テンポ、ルールセット、サウンド、テーマ、`ガイド` | 48px |
| 中 | `#game-stage`。対戦とブラックジャックは `#match-rail`。盤は `#table-felt` 内の `#game-root` | 残り |
| 下 | `#game-controls`。各ゲームの `.row-actions` をここへ移す | 64px。幅 640px 以下はボタンが収まる高さ（マッチングナンバーズは 96px 以上） |

サイト共通ヘッダーとフッターはゲームページに出さない。`BaseLayout` の `play` を使う。

状況文は盤の上に長文を置かず、`.status-line` に短い区切り（全角スペース `　`）で書く。筐体が `#game-hud` のチップと数字バッジに写す。手番は「あなた」「AI」などの名前を色付きチップで出す。幅 640px 以下でも文言は1文字に縮めず、入りきらない補助チップだけを隠す。

ルール、操作、解説、記録、関連ゲームは `#guide-dialog` のタブに置く。画面下へ `.legend` でルール文を直置きしない。合法手は盤上の金色・光る枠で示す。

## 2. ビジュアル

文字だけのボタン盤を標準にしない。次の部品を先に使う。

| 部品 | ファイル | 用途 |
| --- | --- | --- |
| トランプ | `src/components/game-ui/PlayingCard.ts` | 表裏、スート、厚み |
| ダイス | `src/components/game-ui/DiceVisual.ts` と `src/games/shared/dice.ts` の `renderDice` | ピップス、固定、回転 |
| 駒 | `src/components/game-ui/PieceVisual.ts` | 暗色・明色・金の立体駒 |
| マス | `src/components/game-ui/BoardCell.ts` | 盤のセル |
| 山・個数 | `src/games/shared/pile.ts` | 山札の厚み、石、チップ、枚数バッジ |
| 光 | `src/components/game-ui/fx.ts` の `flash` / `ripple` | 得点、消去、着地 |
| 効果音 | `src/components/game-ui/SoundManager.ts` の `playSound` | `click` `dice` `deal` `win`。保存名 `sound`（`on` / `off`） |
| 決着 | `src/components/game-ui/WinOverlay.ts` | `#game-end`。紙吹雪、もう一度、結果コピー |

盤のテーマはフェルトの上に、木目、石、カード、宝石などの物体を置く。マンカラの石は琥珀・翡翠・瑠璃・紅玉・アメジスト。ヤッツィーの役は出目の小さな図を付ける。光と波紋は結果の強調に使い、説明文の代わりにしない。

## 3. 視認性とテーマ

ライトとダークは `src/games/shared/theme.ts`。保存名は `theme`、値は `light` / `dark`、未保存は `light`。ボタンは `.theme-toggle`。`html[data-theme]` と `theme-color` を更新する。

未選択・非アクティブ・伏せ・無効でもコントラストを落とさない。

- 数字、札、ダイス、タイルの文字色はダークでも `#1c1917` を維持する（`global.css` の `html[data-theme="dark"] .sq, .num, .pcard, .die, .tile`）。
- 数字を探して消す・埋める・計算するパズルでは、数字を円や模様で飾らない。太さ、中央揃え、明るい地と `#1c1917` のコントラストを優先する。対象はマッチングナンバーズ、数独、カックロ、2048、15パズル、マインスイーパー、橋をかけろ、ノノグラムのヒント数字、メイク10、瞬間数字記憶、シャット・ザ・ボックス。
- 空マスと未使用の線は、背景に溶ける薄いグレーだけで描かない。枠または線は `#1c1917` か `#78716c` 以上にする。
- 合法手は金色（`#f3e6c4` / `#a16207`）で足す。無効状態を透明度だけで消さない。
- 白駒は縁取り（`.piece-light` の `box-shadow`）を残す。

## 4. 操作と遊びごたえ

主要ボタン（振る、決定、1手戻す、降りる）は `.row-actions` に置き、下段バーの中央、親指の届く位置に出す。主操作は `.btn.primary`。

合法手と移動先は、置けるマス・進める駒・閉じる線だけを金色や角の点で示す。パズルの完成形、次の正解マス、数独の解答そのものは出さない。ヒントを付けるゲームは、ボタンを押したときだけ一对を示す（マッチングナンバーズ）。

Classic / Variant は対応ゲームの標準とする。

- 保存は `src/games/shared/ruleset.ts`。保存名 `ruleset`、値 `classic` / `variant`。イベント名 `playgic-ruleset`。
- ヘッダーの切替は `data-set-rules`。`GameMeta.variant` があるゲームだけ出す。文言はガイドのルールタブに「変則：」で書く。
- 画面は `readRuleset()` を読み、`onRuleset` で対局をやり直す。
- 変則は、手数を減らす、盤を狭くする、失敗回数で止める、できる手を禁じる、といった縛りを主にしない。
- 足すもの、増やすもの、連鎖するものを優先する。倍率、追加の駒やダイス、捕獲の余波、連続手番、盤面を揺らす特殊効果。定番の勝ち方は残し、その上に要素が乗る。
- 目標点や盤の大きさだけを変えるときは、短くする・狭くするより、点数や駒や連鎖が増える方にする。操作の説明だけを変則にしない。
- HUD には全角スペース区切りで `変則` を出し、いまのルールが画面から分かるようにする。
- 変則の差分文は `src/data/games.ts` の `GameMeta.variant`。盤のマス数を増やすだけの差分、失敗回数で止める差分、引き枚数を減らすだけの差分は置かない。定番の盤サイズを残し、連鎖・倍率・余波・追加の駒を乗せる。実装は各 `src/games/<slug>/logic.ts` の祭り処理と `ui.ts` の `readRuleset()`。

## 5. AIのテンポ

AIのひとことと吹き出しは出さない。`playAiBeat` の `line` は型として残るが、表示には使わない。読み上げは `#game-live`（画面外）の「考えています」だけ。

1手の並びは次のとおり。`src/games/shared/ai-turn.ts` の `beatPlan`。

| テンポ | 思考 | 狙いの表示 | 反映のあと |
| --- | --- | --- | --- |
| Normal（普） | 780ms | 500ms | 700ms |
| Fast（速） | 360ms | 240ms | 340ms |

合計の目安は Normal で約 2.0 秒、Fast で約 0.9 秒。保存名は `tempo`（`normal` / `fast`）。`prefers-reduced-motion: reduce` のときは待ちを 0 にする。

手順は、思考中インジケータ（アバター `thinking`、`.cabinet.is-ai-lock`）→ 着手先へ `.is-aim` → `act` で駒やダイスを動かす → 反映したマスへ `.is-land`。ダイスは残す目を見せてから、振る目だけを回す。マンカラのように複数マスへ進むときは、通常テンポで 1 ポケットあたり 460ms（相手のゴールを飛ばす表示は 380ms）にする。`fast` では `sleep` と CSS の `--pace` が 0.55。`act` の中から `playAiBeat` を待たない。反射神経の計測待ちはテンポで変えない。

## 6. 新規ゲームのチェックリスト

1. `src/data/games.ts` に `GameMeta` を足す。`rule` は定番。変則があるときは `variant` に差分だけ書く。
2. `src/games/<slug>/logic.ts` にルール、`src/games/<slug>/ui.ts` に `mount(root)` を書く。
3. `src/components/games/<Name>.astro` から `mount` を呼ぶ。`src/pages/games/[slug].astro` に import と `slug ===` の分岐を足す。
4. 盤は `#game-root` の中だけ。操作は `.row-actions`、状況は `.status-line`。`.legend` は置かない。
5. 対戦なら `versus: true` と `onMode`。AI は `playAiBeat`。ソロに対戦切替は出さない。
6. 変則を読むなら `readRuleset` と `onRuleset`。切替は `variant` 文字列があれば筐体が出す。
7. 見た目は第2節の部品を使う。新しい色はライトとダークの両方で、未選択状態のコントラストを確認する。
8. 効果音は `playSound`。決着は `showResult` / `saveResult`。記録の種類は `scoreType`（`wins` / `high` / `low`）に合わせる。
9. `docs/system-state.md` の収録表と、変則・操作・保存の記述を実装に合わせる。部品を足したときは同文書の転用カタログと `docs/template-catalog.md` も更新する。
10. `npm run test` と `npm run build` が通ることを確認する。

ファイルの置き場所は変えない。ロジックと画面は `src/games/<slug>/`、ページへの取り付けは `src/components/games/`、全ゲーム共通の筐体は `src/pages/games/[slug].astro` と `src/components/game-ui/cabinet.ts`。
