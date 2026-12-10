# Playgic システム現状

最終更新: 2026-12-10

世界各国のダイス、ボードゲーム、数字パズルを遊ぶ静的サイト。公開 URL は `https://playgic.pages.dev`。`astro.config.mjs` は `PUBLIC_SITE_URL` が無いときこの URL を `site` に使う。`@astrojs/sitemap` が `sitemap-index.xml` を出力し、`public/robots.txt` の Sitemap は `https://playgic.pages.dev/sitemap-index.xml`。`gic-kit` は `file:./vendor/gic-kit`（`cursor/analytics-sites` の `46cca0f` から同梱同期）。GitHub パッケージ参照は private のため Pages では使わない。

## 画面

- `/` … ヘッダーは `Playgic`、`ゲーム一覧`、`ダーク`（または `ライト`）、`戦績・記録`。ファーストビューは端末のローカル日付で決まる「今日のピックアップ」1件。その下にカテゴリタブ（すべて / ダイス＆カード / ボードゲーム / 数字・パズル / 記憶・反射 / 2人対戦可）、検索、56件のカード。カードはゲーム名、原産地、一言、人数、自分の勝利数または自己ベストだけを出す。該当 0 件のときだけ「該当するゲームはまだありません。」`<title>` は `Playgic`。meta description は `src/data/site.ts` の `SITE_DESCRIPTION`。canonical と `og:url` は `https://playgic.pages.dev/`。OGP は `og:title`、`og:description`、`og:type`、`og:locale`、`og:url` と Twitter card。JSON-LD は `WebSite`。
- `/games/[slug]` … `src/data/games.ts` の `GAMES` から静的生成。ページは `100dvh`・`overflow: hidden` の3段。上段は高さ 48px の木枠で、一覧へ戻る、ゲーム名、`#game-hud`（`.status-line` をチップと数字バッジに写す。手番は「あなた」「AI」「先手」「後手」などの名前。幅が足りないときは「変則」「自動」と後ろの補助チップから隠し、文言は1文字に縮めない）、対戦ゲームだけ AI / 2人のアイコン切替、全ゲームのテンポ（普 / 速）、`GameMeta.variant` があるゲームだけの定番 / 変則（定 / 変）、サウンド、ライト / ダーク、`ガイド`。中段は緑のフェルト（`#table-felt`）に木枠の縁。対戦ゲームとブラックジャックは、陰影つきの SVG アバター（`idle` / `thinking` / `surprised` / `win`）と手番の光。ダイス、駒、トランプは陰影とハイライトのある SVG。着手・反転・獲得・得点には着地、光、数値ポップと、対応する効果音を出す。盤面は `#game-root`。単一の盤はフェルトの左右中央、上下も中央に置く。ヤッツィー、ジェネララ、マンカラ、ソリティア、フリーセル、ゴルフは横並びの幅を保つ。下段は高さ 64px の木枠（マッチングナンバーズは 96px）の `#game-controls` で、各ゲームの `.row-actions` を中央へ寄せる。幅 640px 以下でも上段 48px・下段 64px（マッチングナンバーズは 96px）を保つ。上段のゲーム名には `min-width: 0` を付け、省略記号では切らない。幅 640px 以下はタイトルを少し小さくし、上段右のボタン間隔と寸法を詰める。入りきらない状態チップは、補助表示から順に丸ごと隠す。幅 640px 以下の上段アイコンは 22px、480px 以下は 18px。幅 400px 以下は `barTitle` があるゲームで短い名前を出す（シップ・キャプテン・クルーは「シップ船長」）。分数は `n/m` のまま残す。右端のボタンまで1行に収める。下段ボタンは縮小してその高さに収める。下段のボタンは盤面用の `.c4` の幅やグリッドを継がず、文字は省略記号で切らない。ヤッツィーのサイコロ5個は1行、マッチングナンバーズの9列は左右に余白を残して枠内中央に置く。トップのカテゴリタブは、1040px 以下ではラベルを折らずに折り返す。はみ出す盤面はフェルトの中央を基準に縮小する。サイト共通ヘッダーとフッターはこのページでは出さない。ルール、操作、説明・記録・関連4件は `ガイド` のダイアログ内タブ。背景クリックでも閉じる。関連は同じカテゴリを優先し、タグはカテゴリと `versus` / `solo`。終了時は `#game-end` のオーバーレイ（紙吹雪、もう一度遊ぶ、結果をコピー）。AI の手番は `playAiBeat` が思考、対象のハイライト、反映の順で止め、その間プレイヤー操作を止める。ひとことと吹き出しは出さない。`<title>` は `ゲーム名 | Playgic`。meta description は各ゲームの `description`。canonical、`og:url`、`VideoGame` の `url` は同じ `https://playgic.pages.dev/games/<slug>/`。OGP はトップと同じ5項目と Twitter card。JSON-LD は `WebSite` と `VideoGame`。
- `/privacy` `/disclaimer` `/contact` … 法務。問い合わせフォームとメールアドレスは未設置。フッターからリンクする。
- `/sister-links` … 姉妹リンク。Knowgic（`https://knowgic.pages.dev`、出典つきの豆知識図鑑）、Bodic（`https://diet-tools.pages.dev`、登録不要のカラダ計算機）、Playgic（`https://playgic.pages.dev`、ブラウザで遊ぶ世界のゲーム）を一覧にする。いま開いているサイトは「このサイト」と書き、外へのリンクは出さない。通常画面のフッター末尾に「姉妹リンク」のテキストリンクが1つある。`/games/[slug]` はサイトヘッダーとフッターを出さない。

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

対戦（`versus: true`）は VS AI と、1台での交互プレイに対応する。ソロのゲームにその切替は出ない。ルドーのローカル対戦は 2人・3人・4人を選べ、VS AI は赤が人間の4人戦。五目並べは連珠の禁手なし。バックギャモンにダブリングキューブは無い。15パズルは最少手数を `best` に、タイムを `time` に保存する。ピラミッドは消した枚数を `best` に、全消しのときだけ秒を `time` に保存する。神経衰弱の VS AI 画面にはソロ手数モードがある。ノノグラムは 5×5 が 3 問、10×10 が 2 問。マインスイーパーの定番は初級 9×9・地雷 10 と中級 12×12・地雷 22。変則も同じ盤で、開いたマスの外側の安全なマスをもう1周開く。ライツアウトは 3×3 / 4×4 / 5×5。定番は上下左右、変則は斜めも反転する。ソリティアは山札1枚引き。変則は組札へ積んだあと、表の次の同スートも一緒に積む。ライアーズ・ダイスの定番は1をワイルドにしない。変則は1を他の目としても数える。トゥエンティシックスは指定の目1個につき5点、累計26個以上で20点。チンチロリンはピンゾロ、アラシ、シゴロ、目あり、役なし、ヒフミの順で5回勝負。バンコはラウンド番号と同じ目だけ加点し、3つ揃うと21点で連続手番。ウルは14マスの経路で、ロゼッタ（3・7・13）は安全かつ連続手番。ファノロナは縦横斜めの接近と離脱で列を取り、連鎖中は来た方向へ戻れない。バグチャルは山羊が先手で、虎は5匹捕食、山羊は虎を封じれば勝ち。VS AI では選んだ側の勝ちを記録し、ローカル対戦は山羊側を席 0 とする。フネファタフルは包囲が先手。王は四隅へ出れば護衛の勝ち、四方（盤端・空の王座・空の隅を含む）を塞がれれば包囲の勝ち。VS AI では選んだ側、ローカル対戦では包囲側を席 0 とする。スラカルタの通常移動は8方向1歩、捕獲は円弧を1回以上通る経路だけ。コナネは6×6と8×8。黒が先に1個除き、その後ジャンプする。VS AI では選んだ側、ローカル対戦では黒を席 0 とする。ム・トレレは中央へ入るとき、動かす駒の隣に相手が必要。アルケルクは取れる手があるときそれを指す。はさみ将棋は5枚取るか盤上で3枚差なら勝ち。タブラはゾロ目を4回振る。定番は相手が1個のマスだけ盤外へ戻し、2個以上には止まれない。変則は止まったマスの相手を何個でも盤外へ飛ばせる。フリーセルの空列にはどの札でも置け、組札へは安全な札だけ自動で送る。定番の空きは4つ、変則は6つ。ゴルフの定番はAとKをつなげず、変則はAとKも隣り合う。山札を引くとコンボが切れる。クロックはKを中央、Aを1時。定番は各山4枚、変則は各山3枚。ペグ・ソリティアは英国式十字33穴。定番は中央の1本、変則はどこでも1本で勝ち。ハノイの塔は3〜6枚で手数の自己ベストを共有する。定番は柱3本、変則は柱4本で右端がゴール。マスターマインドは6色4桁、定番は重複あり、変則は重複なし、10回。カックロは5×5と7×7。変則は矛盾する数字を3回入れると失敗。橋をかけろは「十字路」と「二重橋」。変則は架けられない橋を3回選ぶと失敗。ハイ＆ローの定番はAが最大、変則はAが最小。神経衰弱の変則は6ペアの3×4。四川省の変則は曲がり1回まで。反射神経の変則は3回平均。瞬間数字記憶の変則は逆順。パネル記憶の変則は光った順の逆。15パズルの変則は3×3。ピラミッドの変則は合計14。これらの札は SVG のトランプ、記憶の絵は SVG、反射は円形パッド、数字はタイルで、盤面下のルール文は出さない。ヤッツィーの得点表は左右2列のカードで、各役に出目の小さな図を付ける。定番の上段ボーナスは63点までの進捗と、到達時の +35。変則は2回まで振り、上段42点で +35。残り回数はランプと「あと2回 / あと1回 / 役を選ぶ」で、振るボタンは下段中央に大きく置く。残りが減るとボタンとトレイの色が変わる。同じ目が2個以上なら「まとめて固定」が出る。残り0回、または全部固定したときは役の枠が光る。AIは残す目に KEEP を出してから、振る目だけを約600ミリ秒（速では約0.55倍）回転させ、出目を約600ミリ秒見せて次へ進む。1手戻すは2048、15パズル、ライツアウト、ペグ・ソリティア、ハノイの塔、マッチングナンバーズ。ソリティアとゴルフの山札・捨札は枚数に応じた厚みを付ける。着手できるマスは金色に加え角の点を出す。ピッグの変則は50点先取。2048の変則は目標1024で、最初のタイルが1枚多い。ルドー、シャット・ザ・ボックス、ナイン・メンズ・モリス、リバーシ、四目並べ、ファーケル、ジェネララ、バックギャモン、チャイニーズチェッカー、ドット＆ボックス、五目並べ、ヘックス、数独、ノノグラム、メイク10、マインスイーパー、ニム、ブラックジャックも `variant` を読み、切替でやり直す。リバーシと五目並べの石、四目並べのディスクは立体の駒。これらのゲームは盤面下のルール文を出さない。数独とノノグラムの変則は誤答を数えるだけで、解答は出さない。マンカラの種まきは反時計回りに1個ずつ、1ポケット約300ミリ秒。相手のストアは石を置かず「飛ばす」と光る。自分のストアで終わると「もう一手」。石は琥珀・翡翠・瑠璃・紅玉・アメジストのガラス玉で、木目のくぼみに重ねる。定番は各穴4個、変則は各穴3個。マッチングナンバーズは9列・5行から始まる。数字は円で飾らず、白いタイルの中央に太く置く。消したマスは薄い枠だけ残す。盤上のバッジは「ステージ 1 ｜ 残りペア」。下段はヒント（初期3回）、行を追加（+、初期6回）、1手戻す。1つ目を選んでも消せる相手を光らせない。選んだマスだけ枠が付き、つながらないペアは揺れる。ヒントボタンを押したときだけペアを示す。回数を使い切り、消せるペアも行の追加も無いときは手詰まり。定番は同じ数字か足して10。変則は消したペアの隣の同じ数字も消え、連続で倍率が増える。トゥエンティシックスの変則は各回6個。チンチロリンの変則は3回勝負。バンコの変則は11点でその回の勝ち。ウルの変則は駒5個。ファノロナの変則は接近だけ。バグチャルの変則は虎が4匹で勝ち。フネファタフルの変則は王が辺へ出れば勝ち。スラカルタの変則は通常移動が縦横だけ。コナネの変則は1回の飛び越えだけ。ム・トレレの変則は中央へ隣が空でも入れる。アルケルクの変則は取りが任意。はさみ将棋の変則は3枚で勝ち。タブラの変則はゾロ目を2回振る。これらの盤面下にルール文は置かない。

## 保存

- キーは `playgic_stats`（接頭辞 `playgic_` + `stats`）。値は slug ごとの `{ plays, wins, best, time }`。`time` が無い記録は `null`。15パズルは手数とタイム、ピラミッドは枚数と全消しタイムの両方を書く。
- `playgic_sound` は `on` または `off`。未保存のときは効果音を鳴らす。切替はプレイ画面のスピーカーアイコン。
- `playgic_tempo` は `normal` または `fast`。未保存は `normal`。全プレイ画面の上段「普 / 速」（`aria-pressed` 付き）が書く。`html[data-tempo]` は `normal` または `fast`。`normal` の思考・狙い・反映後の待ちは 780 + 500 + 700 ミリ秒、`fast` は 360 + 240 + 340 ミリ秒。`fast` のとき `sleep` と `paced` は約0.55倍で、CSS の `--pace` も 0.55。着手の着地は `.is-land`。マンカラのまきは通常で 1 ポケット 460 ミリ秒（飛ばす 380）。反射神経の待ちと計測はテンポで縮めない。ひとことは出さない。`prefers-reduced-motion: reduce` のときは待ちを 0 にし、動きのアニメーションを止める。
- `playgic_theme` は `light` または `dark`。未保存は `light`。トップの「ダーク / ライト」と、プレイ画面の月または太陽のボタンが書く。`html` の `data-theme` に反映する。
- `playgic_ruleset` は `classic` または `variant`。未保存は `classic`。収録56本はすべて `GameMeta.variant` を持ち、「定 / 変」がこの値を書いて対局をやり直す。
- 読み書きは `src/games/shared/stats.ts`。更新時に `playgic-stats` を発火し、ヘッダーのモーダルとカードが追従する。
- 勝利数は、VS AI では人間（先手・赤・席 0）の勝ち、ローカル対戦でも席 0 の勝ちを数える。終局時にプレイ回数を 1 増やす。マッチングナンバーズは得点が付いた時点でプレイと最高点を更新する。
- `src/utils/addons/storage.ts` のバックアップ対象は `^playgic_[a-z0-9_]+$`。Service Worker の更新と、開発時の登録解除・Cache Storage の削除は、この `localStorage` を消さない。

## 新規ゲームの追加

1. `src/data/games.ts` の `GAMES` に `slug`、`title`、`englishTitle`、`origin`、`category`、`players`、`playTime`、`tagline`、`scoreType`、`scoreLabel`、`rule`、`versus`、`localLabel`、`description`、`playersMin`、`playersMax`、`genre` を足す。狭い上段で全文がボタンを押し出すときだけ、任意の `barTitle` を足す。
2. `src/games/<slug>/logic.ts` と、`mount` を出す `ui.ts` を追加する。
3. `src/components/games/<Name>.astro` で `boot(mount)` を呼ぶ。
4. `src/pages/games/[slug].astro` に import と `{slug === '<slug>' && <Name />}` を足す。`getStaticPaths` は `GAMES` を読むので、パスの配列は手で増やさない。
5. 必要なら `src/games/<slug>/logic.test.ts` を足す。`npm test` と `npm run build` を通す。

収録は 56 本。さらに足しても、絞り込みと検索は同じタブと入力欄のまま動く。

## テスト

- `npm test` は `src/**/*.test.ts`。ヤッツィーの役、マッチングナンバーズのペア接続、マンカラの種まきと横取り、ファーケルの役、ヘックスの連結、2048 の合体、数独の生成と重複、15パズルの可解性、ソリティアの移動、四川省の経路に加え、ルドー、バックギャモン、チャイニーズチェッカー、ナイン・メンズ・モリス、カタログ（56 slug と各 `mount`）、ライアーズ・ダイスの宣言、ウルのロゼッタ、ファノロナの連続捕獲、フリーセルの移動、マスターマインドの Hit / Blow、橋をかけろの連結、カックロの完成判定、変則の祭り処理（`src/games/festival.test.ts`）のテストがある。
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
- ソースの `BaseLayout` に計測ビーコンは無い。本番 HTML には Cloudflare Pages の Web Analytics 自動挿入を使う（姉妹3サイト共通方針）。トークン値は文書に書かない。Cookie は使わない。`astro dev` ではビーコンを出さない。全ページがこのレイアウトを使う。Service Worker は別オリジンのリクエストを扱わない。未知パスは `src/pages/404.astro`（ビルド後 `404.html`）で HTTP 404 にする。
- `DocumentHead` に `ogImage`（`/og-image.png`）、`twitterCard=summary_large_image`、`appleTouchIcon=/icons/apple-touch-icon.png` を渡す。`public/og-image.png` は 1200×630。`public/icons/` に apple-touch（180）と 192/512 PNG がある。
- `public/sw.js` のキャッシュ名は `playgic-static-v2`。HTML・JS・CSS は `cache: 'no-store'` のネットワーク優先で、失敗したときだけ Cache Storage に戻る。`install` で `skipWaiting`、`activate` で現行以外のキャッシュを削除して `clients.claim` する。登録は本番ビルドだけ、`updateViaCache: 'none'`。既に制御中のページは、新しいワーカーが制御を取ったあと 1 回だけ再読み込みする。開発サーバーは登録せず、既存のワーカーを解除して Cache Storage だけを消す。`localStorage` は触らない。
- `public/manifest.webmanifest` の name は Playgic、`theme_color` は `#FAF8F5`。icons は 192/512 PNG と favicon.svg。
- `scripts/fetch-analytics.py` は `vendor/gic-kit/scripts/fetch-analytics.py`（無ければ隣の `../gic-kit`）へ委譲する入口。引数なし、または `--site playgic` は `reports/sites/playgic/analytics-report.md`。`--site bodic` / `--site knowgic` も個別ディレクトリ。週次の3サイト比較は `--all`（`reports/all/analytics-report-3hosts.md` と `reports/all/<名前>/`）。
- `.env.example` は `PUBLIC_SITE_URL=https://example.com`、`PUBLIC_ENABLE_ADS=false`、空の `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` / `ANALYTICS_HOST`、`GEMINI_API_KEY=your_api_key_here`。実キーは無い。
- `.gitignore` は `.env`、`.venv/`、`data-staging/`、`__pycache__/` を除外する。

## 7. 転用可能な部品・機能カタログ（Reusable Modules）

2026-12-04 時点。使い方の手順は `docs/template-catalog.md`。3サイト共通の骨組みはリポジトリ内の `vendor/gic-kit`（`package.json` の `file:./vendor/gic-kit`）にある。

### 姉妹サイト共通キット

- **部品名・機能概要**: 文書ヘッド、スキップリンク、ヘッダー枠、メイン、フッター、ダイアログ要素、姉妹リンク一覧。端末保存、レンジ同期、クリップボード、文書タイトル、WebSite の JSON-LD、Service Worker 登録、ホーム画面追加の判定。
- **関連ファイル一式**: `vendor/gic-kit`、`src/layouts/BaseLayout.astro`、`src/pages/sister-links.astro`、`src/utils/addons/storage.ts`、`src/components/addons/SliderField.astro`、`src/games/shared/shell.ts`、`src/styles/global.css`、`astro.config.mjs`
- **移植時の差し替えポイント**: 依存は `vendor/gic-kit`（`file:./vendor/gic-kit`）。`src/styles/global.css` の `@source "../../vendor/gic-kit"`。`astro.config.mjs` は `resolve.preserveSymlinks`。姉妹一覧は `SISTER_SITES`（Knowgic `https://knowgic.pages.dev`、Bodic `https://diet-tools.pages.dev`、Playgic `https://playgic.pages.dev`）。フッターの導線は `SISTER_FOOTER_LINK`（`/sister-links`、ラベル「姉妹リンク」）。見た目は `preset="playgic"` または `style`。保存接頭辞は `playgic_`。Service Worker は `bindServiceWorker(production, 'playgic')`。テーマの先行スクリプトのキーは `playgic_theme`。
- **汎用度**: `[軽微な設定変更で可]`

### サイト設定

- **部品名・機能概要**: 名称、タグライン、説明、テーマカラー、保存接頭辞を一か所で持つ。
- **関連ファイル一式**: `src/data/site.ts`
- **移植時の差し替えポイント**: 5つの定数。`public/manifest.webmanifest`、`public/favicon.svg`、`public/robots.txt`、`public/sw.js` のキャッシュ名、`astro.config.mjs` の公開 URL。現在値は名称 `Playgic`、色 `#FAF8F5`、接頭辞 `playgic_`、公開 URL `https://playgic.pages.dev`、キャッシュ名 `playgic-static-v2`。
- **汎用度**: `[軽微な設定変更で可]`

### 共通レイアウト

- **部品名・機能概要**: OGP（og/twitter image）、apple-touch、絶対 canonical、JSON-LD、Google Search Console の確認用メタタグ、スリムヘッダー、戦績モーダル、フッター。計測ビーコンはソースに無く Pages 自動挿入。未知パス用の `404.astro`。本番だけ Service Worker を登録し、HTML・JS・CSS はネットワーク優先。開発時はワーカーを解除して Cache Storage だけを消す。`localStorage` は消さない。
- **関連ファイル一式**: `src/layouts/BaseLayout.astro`、`src/pages/404.astro`、`vendor/gic-kit/components/DocumentHead.astro`、`vendor/gic-kit/components/SiteHeader.astro`、`vendor/gic-kit/components/SiteMain.astro`、`vendor/gic-kit/components/SiteFooter.astro`、`vendor/gic-kit/components/SkipLink.astro`、`vendor/gic-kit/components/ModalDialog.astro`、`vendor/gic-kit/src/service-worker.ts`、`src/styles/global.css`、`public/favicon.svg`、`public/og-image.png`、`public/icons/`、`public/manifest.webmanifest`、`public/robots.txt`、`public/sw.js`、`scripts/fetch-analytics.py`、`astro.config.mjs`
- **移植時の差し替えポイント**: `site.ts`、フッターの「姉妹リンク」（`/sister-links`。掲載は Knowgic `https://knowgic.pages.dev`、Bodic `https://diet-tools.pages.dev`、Playgic `https://playgic.pages.dev`）、ヘッダーのリンク文言、`google-site-verification` の content。現在値は Knowgic と同一文字列のため、GSC プロパティの意図は人手確認が必要。Service Worker の第2引数は `playgic`。
- **汎用度**: `[軽微な設定変更で可]`

### ゲームカタログ

- **部品名・機能概要**: 全ゲームのメタデータ、カテゴリラベル、絞り込み、slug 検索。
- **関連ファイル一式**: `src/data/games.ts`
- **移植時の差し替えポイント**: `GAMES` の各フィールド、`CATEGORY_LABEL`、`FILTERS`。任意の `barTitle` は幅 400px 以下の上段だけ。サイト URL はここには置かない。
- **汎用度**: `[ドメイン依存あり]`

### 動的ゲームページ

- **部品名・機能概要**: `GAMES` から `/games/[slug]` を静的生成する。プレイ中は 48px / 残り / 64px の筐体（マッチングナンバーズの下段だけ 96px。幅 640px 以下もこの高さを保ち、下段ボタンは縮小して収める。下段のボタンは盤面用の `.c4` の幅を継がない。上段はタイトルと右ボタンを少し詰め、状態チップの文言は残す）。単一の盤はフェルト中央。ヤッツィー、ジェネララ、マンカラ、ソリティア、フリーセル、ゴルフは横並びの幅を保つ。はみ出す盤は中央基準で縮小する。ルール、操作、解説はガイドのダイアログ。終了はオーバーレイ。`VideoGame` の JSON-LD を出す。
- **関連ファイル一式**: `src/pages/games/[slug].astro`、`src/components/games/*.astro`、`src/components/game-ui/cabinet.ts`、`src/components/game-ui/avatars.ts`、`src/games/shared/ai-turn.ts`、`src/games/shared/boot.ts`、`src/layouts/BaseLayout.astro`
- **移植時の差し替えポイント**: ゲームごとの import と条件分岐。`BaseLayout` の `play`。操作ボタンは `.row-actions`、状況文は `.status-line`。対戦の相手アバターは AI か 2人。テンポの保存名は `tempo`。canonical と `VideoGame.url` は `Astro.url.pathname` と `Astro.site` から同じ絶対 URL。静的ビルドでは末尾スラッシュ付き。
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

- **部品名・機能概要**: DOM 生成、面取りした SVG サイコロ、モード購読、決着オーバーレイ、結果コピー、手番の破棄。はみ出す盤は `#table-felt` 内で中央を基準に縮小する。
- **関連ファイル一式**: `src/games/shared/shell.ts`、`src/games/shared/dice.ts`、`src/games/shared/boot.ts`、`src/games/shared/ai-turn.ts`、`src/components/game-ui/avatars.ts`、`src/components/game-ui/DiceVisual.ts`、`src/components/game-ui/WinOverlay.ts`
- **移植時の差し替えポイント**: モードイベント名 `playgic-mode`、盤面のルート `#game-root`、操作の置き場 `#game-controls`、状況の写し先 `#game-hud`。AI の間は `.cabinet.is-ai-lock`。ハイライトは `.is-aim`。ルールセットのイベント名は `playgic-ruleset`。
- **汎用度**: `[軽微な設定変更で可]`

### 対戦アバター

- **部品名・機能概要**: プレイヤーと相手（AI または 2人）の陰影つき SVG。表情は `idle`、`thinking`、`surprised`、`win`。手番の席が光る。吹き出しは出さない。
- **関連ファイル一式**: `src/components/game-ui/avatars.ts`、`src/games/shared/ai-turn.ts`、`src/pages/games/[slug].astro`、`src/styles/global.css`
- **移植時の差し替えポイント**: 席の要素 `#avatar-you`、`#avatar-ai`、`#seat-you`、`#seat-ai`。吹き出しは出さない。対戦でないページは `#match-rail` に `is-hidden`。
- **汎用度**: `[軽微な設定変更で可]`

### AIターンの間

- **部品名・機能概要**: AI の手番を、思考、対象のハイライト、反映の順に進める。ひとことと吹き出しは出さない。テンポは `normal` と `fast`。
- **関連ファイル一式**: `src/games/shared/ai-turn.ts`、`src/games/shared/ai-turn.test.ts`、`src/components/game-ui/cabinet.ts`
- **移植時の差し替えポイント**: `playAiBeat` の `aim`、`act`、`tone`、`sound`。`line` は受け取るが表示しない。保存名 `tempo`、値 `normal` / `fast`。接頭辞は `playgic_`。`normal` は 780 + 500 + 700 ミリ秒、`fast` は 360 + 240 + 340 ミリ秒。`html[data-tempo]` と CSS 変数 `--pace`（`fast` は 0.55）。`act` のあと、狙い先が盤全体でなければ `.is-land` を付ける。`act` の中から `playAiBeat` を待たない。
- **汎用度**: `[軽微な設定変更で可]`

### ライトとダーク

- **部品名・機能概要**: 画面の明暗を切り替え、`html` の `data-theme` と `theme-color` に反映する。未選択の数字や盤、札、ダイスは暗い文字のまま残す。
- **関連ファイル一式**: `src/games/shared/theme.ts`、`src/layouts/BaseLayout.astro`、`src/pages/games/[slug].astro`、`src/styles/global.css`
- **移植時の差し替えポイント**: 接頭辞 `playgic_`、保存名 `theme`、値 `light` / `dark`。未保存は `light`。ボタンは `.theme-toggle`。
- **汎用度**: `[軽微な設定変更で可]`

### 定番と変則

- **部品名・機能概要**: Classic / Variant を端末に保存する。切替は `GameMeta.variant` があるゲームだけ。変則は手数制限や不利な縛りより、要素・倍率・連鎖を足す。差分の文は `GameMeta.variant`。盤を広げるだけ、失敗回数で止める、引き枚数を減らすだけの変則は使わない。定番の盤サイズを残す。強化した祭りは、ヤッツィー（4回、5個揃いは2倍）、リバーシ（裏返しの直交隣を1枚取る）、ジェネララ（4回、ジェネララ以外2倍）、バックギャモン（ヒットの隣の単騎もバー）、チャイニーズチェッカー（ゴール入りでもう1手、10個で勝ち）、ドット＆ボックス（閉じると隣辺）、ヘックス（隣にもう1個、9×9のまま）、数独（枠内の唯一候補を埋める）、ノノグラム（同じ絵の隣へ写す）、マインスイーパー（外側をもう1周、盤サイズは定番）、ニム（山を取り切ると隣を弾いて連続、山は3・5・7）、ブラックジャック（21は3倍）、ハイ＆ロー（同じ数字は2連続、Aは両当たり）、ソリティア（組札の次スートが連鎖、山札は1枚）、神経衰弱（ペアで別札が表、連続で2枚）、四川省（同じ牌を一掃、曲がりは2回）、反射神経（280ms未満を半分、連続でさらに半分、5回）、瞬間数字記憶（逆順で2桁増）、パネル記憶（逆順で光が2つ増）、シップ・キャプテン・クルー（4回、積荷2倍）、15パズル（揃った列で正しい隣が跳ぶ、4×4のまま）、フリーセル（同じ数字が組札へ続く、空き4）、ピラミッド（見えている次の13も消える）、ゴルフ（AとK、連続で外す）、クロック（隣の山も1枚、各山4枚）、ペグ・ソリティア（同方向に連鎖ジャンプ、勝ちは中央の1本）、ハノイの塔（柱4本、右端へ小さい円盤が続く）、マスターマインド（位置2つ以上で1色確定、4桁10回）、カックロ（完成ランの残り1マス）、橋をかけろ（残り1本が自動）。そのままの祭りは、ピッグ（6で2倍）、2048（合体でもう1枚）、ルドー（6で12マス）、シャット・ザ・ボックス（ダイス3個）、ナイン・メンズ・モリス（ミルで2枚）、四目並べ（隣列）、ファーケル（ホットダイス2倍）、五目並べ（隣石）、メイク10（×÷で2問）、ライツアウト（斜め）、ライアーズ・ダイス（1がワイルド）、マッチングナンバーズ（巻き込みと倍率）、マンカラ（初期5個と横取り2倍）、トゥエンティシックス（13個と3個で2倍）、チンチロリン（4個、ピンゾロ2勝）、バンコ（3揃い42点、2揃い4点）、ウル（出目+1、捕獲で連続）、ファノロナ（列の隣）、バグチャル（子虎と連続ジャンプ）、フネファタフル（王が弾く）、スラカルタ（捕獲の隣）、コナネ（3マス飛び）、ム・トレレ（中央で弾いてもう1手）、アルケルク（取ると駒が湧く）、はさみ将棋（挟むと味方になり連鎖）、タブラ（何個でも吹き飛ばす）。
- **関連ファイル一式**: `src/games/shared/ruleset.ts`、`src/games/festival.test.ts`、`src/components/game-ui/cabinet.ts`、`src/data/games.ts`、`src/pages/games/[slug].astro`、`docs/GAME_DESIGN_SPEC.md`
- **移植時の差し替えポイント**: 保存名 `ruleset`、値 `classic` / `variant`。イベント名 `playgic-ruleset`。切替ボタンは `data-set-rules`。
- **汎用度**: `[ドメイン依存あり]`

### 着手の光

- **部品名・機能概要**: 高得点や連鎖に短い光、ジャンプや消灯に波紋、得点に数値ポップ、獲得に火花を足す。ひとことは出さない。
- **関連ファイル一式**: `src/components/game-ui/fx.ts`、`src/styles/global.css`
- **移植時の差し替えポイント**: `flash`、`ripple`、`popScore`、`spark`。クラスは `fx-flash`、`fx-ripple`、`fx-pop`、`fx-spark`。長さは `--pace` に従う。`prefers-reduced-motion: reduce` ではポップと火花の動きを止める。音は出す。
- **汎用度**: `[軽微な設定変更で可]`

### 個数の石・チップ

- **部品名・機能概要**: 個数を、はみ出さない石・玉・チップと、常に読める数字バッジで示す。ニムの山、タブラ、ブラックジャック、バグチャル、ナイン・メンズ・モリスの手駒が使う。ハノイの塔は円盤、ペグ・ソリティアはピン、マスターマインドは色玉と黒白ピン、ウルは駒、バックギャモンはチェッカーと縁取りした枚数。マンカラの石は `seedBed` を使わず、`src/games/mancala/ui.ts` のガラス玉を穴の中に重ねる。
- **関連ファイル一式**: `src/games/shared/pile.ts`、`src/styles/global.css`、`src/games/mancala/ui.ts`、`src/games/nim/ui.ts`、`src/games/tabula/ui.ts`、`src/games/blackjack/ui.ts`、`src/games/bagh-chal/ui.ts`、`src/games/nine-mens-morris/ui.ts`
- **移植時の差し替えポイント**: `seedBed` のクラス（`seed` / `seed-light` / `seed-dark` / `casino-chip`）と最大個数。数字は `countBadge`。まとめて出すときは `chipTray`。山札の厚みは `stockClass`、捨札は `wasteClass`。クラスは `deck-0` から `deck-4`。
- **汎用度**: `[軽微な設定変更で可]`

### プレイ画面の効果音

- **部品名・機能概要**: Web Audio API でクリック、ダイス（転がりと着地）、配札、着手、獲得、得点、裏返し、ファンファーレを合成する。外部の音声ファイルは使わない。
- **関連ファイル一式**: `src/components/game-ui/SoundManager.ts`
- **移植時の差し替えポイント**: 接頭辞 `playgic_`、キー名 `sound`、値 `on` / `off`。未保存は再生。名前は `click`、`dice`、`deal`、`place`、`capture`、`score`、`flip`、`win`。
- **汎用度**: `[軽微な設定変更で可]`

### トランプカードの見た目

- **部品名・機能概要**: SVG のスート、紋章の裏面、空枠、選択時の浮き、3D の裏返しと光の筋。`reveal` で裏返しと `flip` の音。`cardButton` は押せる札。
- **関連ファイル一式**: `src/components/game-ui/PlayingCard.ts`、`src/styles/global.css`
- **移植時の差し替えポイント**: スート番号は 0 スペード、1 ハート、2 ダイヤ、3 クラブ。ランクは 1 が A、13 が K。`empty` は破線の空枠、`compact` は列の中。ブラックジャック、ハイ＆ロー、ソリティア、フリーセル、ピラミッド、ゴルフ、クロックが使用。
- **汎用度**: `[軽微な設定変更で可]`

### 盤面マスと駒

- **部品名・機能概要**: 陰影のあるマス、点灯と合法手の発光、暗色・明色・金色の SVG 駒。`motion` は `flip` と `land`。ペグ・ソリティアの金色ピンは SVG なしの円のまま。
- **関連ファイル一式**: `src/components/game-ui/BoardCell.ts`、`src/components/game-ui/PieceVisual.ts`、`src/styles/global.css`
- **移植時の差し替えポイント**: クラス `gcell` と `piece`。ライツアウトが点灯マスに金色の駒を置く。
- **汎用度**: `[軽微な設定変更で可]`

### 今日の1件

- **部品名・機能概要**: `YYYY-MM-DD` のハッシュから、id 順の配列で毎日1件を決める。
- **関連ファイル一式**: `src/utils/addons/daily-pick.ts`、`src/utils/__tests__/daily-pick.test.ts`、`src/pages/index.astro`
- **移植時の差し替えポイント**: 要素は `id: string`。トップはゲーム slug を id にし、`localDateKey()` を渡す。
- **汎用度**: `[そのまま移植可]`

### 端末保存とバックアップ

- **部品名・機能概要**: 接頭辞つき `localStorage` の読み書きと、JSON 一括エクスポート・インポート。
- **関連ファイル一式**: `src/utils/addons/storage.ts`、`vendor/gic-kit/src/storage.ts`、`src/utils/__tests__/storage.test.ts`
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
- **移植時の差し替えポイント**: 連絡手段、解析を入れた事実、広告を有効にした事実。サイト名と接頭辞は `site.ts` を参照する。プライバシーの改定日は 2026年12月4日。アクセス解析は Cloudflare Web Analytics（Cookie なし。戦績と設定は送らない）。
- **汎用度**: `[軽微な設定変更で可]`
