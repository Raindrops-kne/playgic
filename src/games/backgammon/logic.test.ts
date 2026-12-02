import { describe, expect, it } from 'vitest';
import { applyStep, initialBackgammon, sequences, type Backgammon } from './logic';

function whiteHome(): Backgammon {
  const board = Array<number>(24).fill(0);
  board[5] = 2;
  board[4] = 3;
  board[3] = 4;
  board[2] = 3;
  board[1] = 2;
  board[0] = 1;
  board[23] = -5;
  board[22] = -5;
  board[21] = -5;
  return { board, bar: [0, 0], off: [0, 0], turn: 0 };
}

describe('バックギャモンの進行', () => {
  it('初期配置は両者15枚', () => {
    const state = initialBackgammon();
    const white = state.board.reduce((total, count) => total + Math.max(0, count), 0);
    const black = state.board.reduce((total, count) => total + Math.max(0, -count), 0);
    expect(white).toBe(15);
    expect(black).toBe(15);
  });

  it('単騎をヒットしてバーへ送り、2枚以上のポイントには止まれない', () => {
    const board = Array<number>(24).fill(0);
    board[10] = 1;
    board[8] = -1;
    board[7] = -2;
    board[23] = -13;
    const state: Backgammon = { board, bar: [0, 0], off: [0, 0], turn: 0 };
    const hitting = sequences(state, [2]);
    expect(hitting.some((path) => path[0]?.to === 8)).toBe(true);
    const hit = applyStep(state, { from: 10, to: 8, die: 2 });
    expect(hit.board[8]).toBe(1);
    expect(hit.bar[1]).toBe(1);
    expect(sequences(state, [3]).some((path) => path[0]?.to === 7)).toBe(false);
  });

  it('バーからの再入場が先で、大きい目で最後の駒を上げられる', () => {
    const blocked = whiteHome();
    blocked.bar = [1, 0];
    blocked.board[0] = 0;
    blocked.off = [1, 0];
    blocked.board[23] = -1;
    blocked.board[22] = -2;
    const fromBar = sequences(blocked, [6, 5]);
    expect(fromBar.every((path) => path[0]?.from === -1)).toBe(true);
    const bear = whiteHome();
    bear.board = Array<number>(24).fill(0);
    bear.board[0] = 1;
    bear.off = [14, 0];
    bear.board[23] = -15;
    const choices = sequences(bear, [3, 2]);
    expect(choices).toHaveLength(1);
    expect(choices[0]?.[0]?.die).toBe(3);
    expect(choices[0]?.[0]?.to).toBe(-2);
  });
});
