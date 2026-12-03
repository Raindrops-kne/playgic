import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { applyFan, chainMoves, fanCount, fanMoves, fanoronaStart, F_COLS, type FanMove } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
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
    let board = fanoronaStart();
    let seat: 1 | 2 = 1;
    let chain: { from: number; reverse: [number, number] } | null = null;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t9');
    root.replaceChildren(status, grid, el('p', 'legend', '近づくか離れて、その線上の相手をまとめて取ります。取った駒は続けて取れます。'));

    const legal = () => {
      if (chain) return chainMoves(board, seat, chain.from, chain.reverse);
      return fanMoves(board, seat);
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `${names[seat - 1]}の番　${fanCount(board, 1)}-${fanCount(board, 2)}`;
      const moves = done ? [] : legal();
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const move = moves.find((item) => item.to === index);
        const selected = moves.some((item) => item.from === index);
        const node = button(cell === 1 ? '●' : cell === 2 ? '○' : '', `sq${cell === 1 ? ' fill' : ''}${move || selected ? ' legal' : ''}`, () => {
          if (!move) return;
          void act(move);
        });
        node.disabled = done || !human() || !move;
        grid.append(node);
      });
    };

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒を取り切るか、行き場をなくしました。', onAgain: restart });
    };

    const act = async (move: FanMove) => {
      board = applyFan(board, move);
      const dr = Math.floor(move.to / F_COLS) - Math.floor(move.from / F_COLS);
      const dc = (move.to % F_COLS) - (move.from % F_COLS);
      const next = move.taken.length ? chainMoves(board, seat, move.to, [dr, dc]) : [];
      if (next.length) {
        chain = { from: move.to, reverse: [dr, dc] };
        paint();
        if (!human()) {
          await sleep(220);
          if (alive()) void act([...next].sort((a, b) => b.taken.length - a.taken.length)[0]!);
        }
        return;
      }
      chain = null;
      if (fanCount(board, seat === 1 ? 2 : 1) === 0) {
        finish(seat);
        return;
      }
      seat = seat === 1 ? 2 : 1;
      if (!fanMoves(board, seat).length) {
        finish(seat === 1 ? 2 : 1);
        return;
      }
      paint();
      if (alive() && !human()) {
        await sleep(220);
        if (!alive()) return;
        const moves = fanMoves(board, seat);
        const captures = moves.filter((item) => item.taken.length);
        const pool = captures.length ? captures : moves;
        void act([...pool].sort((a, b) => b.taken.length - a.taken.length)[0]!);
      }
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
