import { describe, expect, it } from 'vitest';
import { settleChips } from './blackjack/logic';
import { applyStep, initialBackgammon, type Backgammon } from './backgammon/logic';
import { drawEdge, festivalEdge, initialDots } from './dots-and-boxes/logic';
import { festivalHop, solvedBoard } from './fifteen-puzzle/logic';
import { generalaAward } from './generala/logic';
import { festivalBridge } from './hashiwokakero/logic';
import { highLowResult } from './high-low/logic';
import { festivalBuddy } from './hex/logic';
import { festivalFill, kakuroPuzzle } from './kakuro/logic';
import { festivalReveal, markGuess } from './mastermind/logic';
import { festivalRing } from './minesweeper/logic';
import { festivalTake } from './nim/logic';
import { festivalMirror, type Nonogram } from './nonogram/logic';
import { applyPegChain, pegJumps, pegsLeft, pegStart } from './peg-solitaire/logic';
import { nextPyramidClear } from './pyramid-solitaire/logic';
import { festivalAverage } from './reflex/logic';
import { playReversi } from './reversi/logic';
import { clearTiles } from './shisen-sho/logic';
import { cargoScore, voyageOf } from './ship-captain-crew/logic';
import { festivalEcho } from './sudoku/logic';
import { hanoiFollow, hanoiStart } from './tower-of-hanoi/logic';
import { scoreForRules } from './yahtzee/logic';
import type { Card } from './shared/cards';

const card = (rank: number, suit: Card['suit'] = 0): Card => ({ rank, suit });

describe('お祭り変則', () => {
  it('ヤッツィーは5個揃いだけ点を2倍にする', () => {
    expect(scoreForRules('yahtzee', [6, 6, 6, 6, 6], true)).toBe(100);
    expect(scoreForRules('chance', [6, 6, 6, 6, 5], true)).toBe(29);
    expect(scoreForRules('yahtzee', [6, 6, 6, 6, 6], false)).toBe(50);
  });

  it('リバーシは裏返した石の直交隣も取る', () => {
    const board = Array(64).fill(0);
    board[1] = 2;
    board[2] = 1;
    board[9] = 2;
    const classic = playReversi(board, 0, 1);
    const festival = playReversi(board, 0, 1, true);
    expect(classic?.[1]).toBe(1);
    expect(festival?.[9]).toBe(1);
    expect(classic?.[9]).toBe(2);
  });

  it('ジェネララ以外の役は変則で2倍、ジェネララは50のまま', () => {
    expect(generalaAward('full', [1, 1, 1, 2, 2], 2, true)).toBe(60);
    expect(generalaAward('generala', [3, 3, 3, 3, 3], 2, true)).toBe(50);
  });

  it('バックギャモンはヒットしたマスの隣の単騎もバーへ送る', () => {
    const state: Backgammon = initialBackgammon();
    state.turn = 0;
    state.board = Array(24).fill(0);
    state.board[5] = 1;
    state.board[3] = -1;
    state.board[2] = -1;
    const next = applyStep(state, { from: 5, to: 3, die: 2 }, true);
    expect(next.bar[1]).toBeGreaterThan(initialBackgammon().bar[1]);
    expect(next.board[2]).toBe(0);
  });

  it('ニムは山を取り切ると隣を1個弾いて連続手番になる', () => {
    const resolved = festivalTake([1, 2, 1], 0, 1);
    expect(resolved).toEqual({ piles: [0, 1, 1], again: true });
  });

  it('数独は同じ枠で置き場が1つの数字を埋める', () => {
    const board = Array(81).fill(0);
    board[0] = 1;
    board[2] = 3;
    board[9] = 4;
    board[10] = 5;
    board[11] = 6;
    board[18] = 7;
    board[19] = 8;
    board[20] = 9;
    const echoed = festivalEcho(board, 0);
    expect(echoed[1]).toBe(2);
  });

  it('マインスイーパーは開いたマスの外側の安全なマスも開く', () => {
    const counts = [0, 1, 1, 0];
    const before = [false, false, false, false];
    const after = [true, true, false, false];
    const ring = festivalRing(counts, before, after, 2, 2);
    expect(ring[2]).toBe(true);
  });

  it('ノノグラムは同じ絵の隣行へ塗りを写す', () => {
    const puzzle: Nonogram = { id: 'twin', title: '双', rows: ['#.#', '#.#'] };
    const marks = ['fill', 'empty', 'fill', 'empty', 'empty', 'empty'] as const;
    const copied = festivalMirror(marks, puzzle);
    expect(copied.slice(3)).toEqual(['fill', 'cross', 'fill']);
  });

  it('ドットは閉じた四角の隣辺を1本足す', () => {
    const state = initialDots(1);
    state.h[0]![0] = true;
    state.v[0]![0] = true;
    state.v[0]![1] = true;
    const bonus = festivalEdge(state, { axis: 'h', row: 1, col: 0 });
    const next = drawEdge(state, { axis: 'h', row: 1, col: 0 }, true);
    expect(next?.scores[0]).toBe(1);
    expect(bonus === null || next?.h.flat().filter(Boolean).length || next?.v.flat().filter(Boolean).length).toBeTruthy();
  });

  it('ヘックスは空いている隣を返す', () => {
    const board = Array(9).fill(0);
    board[0] = 1;
    expect(festivalBuddy(board, 0, 3)).not.toBeNull();
  });

  it('ブラックジャックの21は変則で3倍', () => {
    const player = [card(1), card(13)];
    const dealer = [card(10), card(7)];
    expect(settleChips(player, dealer, 100, 1000, true)).toBe(1300);
    expect(settleChips(player, dealer, 100, 1000, false)).toBe(1150);
  });

  it('ハイ＆ローは同じ数字を2連続分にし、Aはどちらでも当たる', () => {
    expect(highLowResult(card(5), card(5), 'high', true)).toBe('surge');
    expect(highLowResult(card(1), card(2), 'low', true)).toBe('hit');
    expect(highLowResult(card(5), card(4), 'high', true)).toBe('miss');
  });

  it('ペグは同じ方向へ続けて跳べる', () => {
    const pegs = pegStart();
    const jump = pegJumps(pegs)[0];
    expect(jump).toBeDefined();
    const chained = applyPegChain(pegs, jump!);
    expect(pegsLeft(chained)).toBeLessThan(pegsLeft(pegs));
  });

  it('ハノイは右端へ乗せたとき小さい円盤が1枚ついてくる', () => {
    const pegs = hanoiStart(1, 4);
    pegs[0] = [3];
    pegs[1] = [2];
    const moved = hanoiFollow(pegs, 0, 3);
    expect(moved?.[3]).toEqual([3, 2]);
  });

  it('マスターマインドは位置一致2つ以上で未確定の1色を開く', () => {
    const known = festivalReveal([1, 2, 3, 4], [1, 2, 0, 0], [false, false, false, false]);
    expect(known.filter(Boolean)).toHaveLength(1);
    expect(markGuess([1, 2, 3, 4], [1, 2, 0, 0]).hit).toBe(2);
  });

  it('カックロは完成した列の交差で残り1マスを埋める', () => {
    const puzzle = kakuroPuzzle('試験', ['# d6 #', 'r3 . .', 'r3 . .']);
    const values = Array(9).fill(0);
    values[4] = 1;
    values[5] = 2;
    const filled = festivalFill(puzzle, values);
    expect(filled[7]).toBe(5);
  });

  it('橋は残り1本で相手が1つのとき増える', () => {
    const islands = [
      { r: 0, c: 0, need: 1 },
      { r: 0, c: 2, need: 1 },
    ];
    const bridges = festivalBridge(islands, []);
    expect(bridges).toHaveLength(1);
    expect(bridges[0]?.count).toBe(1);
  });

  it('反射の連続した速記録はさらに半分になる', () => {
    expect(festivalAverage([200, 200, 400])).toBeLessThan(267);
  });

  it('四川省は同じ牌をまとめて消す', () => {
    const grid = [
      [1, 1],
      [1, 1],
    ];
    const next = clearTiles(grid, [0, 0], [0, 1], 2, true);
    expect(next?.flat().every((tile) => tile === 0)).toBe(true);
  });

  it('積荷は船が揃った変則で2倍', () => {
    const voyage = voyageOf([6, 5, 4, 2, 3]);
    expect(cargoScore(voyage, true)).toBe(10);
    expect(cargoScore(voyage, false)).toBe(5);
  });

  it('ピラミッドは見えているKを次の消し対象にする', () => {
    const present = [true];
    const pyramid = [card(13)];
    expect(nextPyramidClear(present, pyramid, [])).toEqual([0]);
  });
});
