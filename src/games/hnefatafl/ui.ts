import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { applyHnef, hMoves, hnefataflStart, H_CORNERS, H_THRONE } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let humanSide: 1 | 2 = 1;
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let board = hnefataflStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let done = false;
    const human = () => mode === 'local' || seat === humanSide;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t9');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid, el('p', 'legend', '縦横に滑らせ、王を四隅へ逃がすか、四方から捕らえます。'));

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      const humanWon = mode === 'local' ? winner === 1 : winner === humanSide;
      saveResult({ win: humanWon });
      showResult({ heading: winner === 2 ? '護衛の勝ち' : '包囲の勝ち', detail: winner === 2 ? '王が隅へ出ました。' : '王を捕らえました。', onAgain: restart });
    };

    const paint = () => {
      status.textContent = done ? '終局' : `${seat === 1 ? '包囲' : '護衛'}の番`;
      const moves = done ? [] : hMoves(board, seat);
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const targets = picked === null ? [] : moves.filter((move) => move.from === picked).map((move) => move.to);
        const mine = (cell === 1 && seat === 1) || ((cell === 2 || cell === 3) && seat === 2);
        const mark = cell === 3 ? '王' : cell === 2 ? '●' : cell === 1 ? '○' : '';
        const node = button(mark, `sq${cell === 1 ? ' fill' : ''}${cell === 3 ? ' is-on' : ''}${H_CORNERS.has(index) || index === H_THRONE ? ' given' : ''}${targets.includes(index) || (mine && moves.some((move) => move.from === index)) ? ' legal' : ''}`, () => choose(index));
        node.disabled = done || !human() || (!targets.includes(index) && !(mine && moves.some((move) => move.from === index)));
        grid.append(node);
      });
      actions.replaceChildren();
      if (mode === 'ai') actions.append(button(humanSide === 1 ? '護衛を持つ' : '包囲を持つ', 'btn', () => {
        humanSide = humanSide === 1 ? 2 : 1;
        restart();
      }));
    };

    const choose = (index: number) => {
      const moves = hMoves(board, seat);
      if (picked !== null && moves.some((move) => move.from === picked && move.to === index)) {
        const applied = applyHnef(board, picked, index);
        board = applied.board;
        picked = null;
        if (applied.winner) {
          finish(applied.winner);
          return;
        }
        seat = seat === 1 ? 2 : 1;
        if (!hMoves(board, seat).length) {
          finish(seat === 1 ? 2 : 1);
          return;
        }
        paint();
        if (!human()) void ai();
        return;
      }
      picked = moves.some((move) => move.from === index) ? index : null;
      paint();
    };

    const ai = async () => {
      await sleep(240);
      if (!alive() || done || human()) return;
      const moves = hMoves(board, seat);
      const king = board.indexOf(3);
      const ranked = [...moves].sort((a, b) => score(board, b, king) - score(board, a, king));
      choose(ranked[0]!.from);
      choose(ranked[0]!.to);
    };

    paint();
    if (!human()) void ai();
    refreshRecord();
    return () => {};
  }
}

function score(board: readonly number[], move: { from: number; to: number }, king: number): number {
  const piece = board[move.from] ?? 0;
  const applied = applyHnef(board, move.from, move.to);
  if (applied.winner === 2) return piece === 1 ? -100 : 100;
  if (applied.winner === 1) return piece === 1 ? 100 : -100;
  const nextKing = applied.board.indexOf(3);
  const corners = [0, 8, 72, 80];
  const distance = Math.min(...corners.map((corner) => Math.abs(Math.floor(nextKing / 9) - Math.floor(corner / 9)) + Math.abs((nextKing % 9) - (corner % 9))));
  if (piece === 3) return 40 - distance;
  if (piece === 2) return 20 - Math.abs(Math.floor(move.to / 9) - Math.floor(king / 9)) - Math.abs((move.to % 9) - (king % 9));
  return 10 - Math.abs(Math.floor(move.to / 9) - Math.floor(king / 9)) - Math.abs((move.to % 9) - (king % 9));
}
