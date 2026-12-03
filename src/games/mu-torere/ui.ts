import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { applyMu, muBest, muMoves, muStart } from './logic';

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
    let board = muStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const ring = el('div', 'board-grid t3');
    root.replaceChildren(status, ring, el('p', 'legend', '隣の空きか、相手が隣にいるときだけ中央へ。動けない方が負け。'));
    const order = [0, 1, 2, 7, 8, 3, 6, 5, 4];

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒が動けなくなりました。', onAgain: restart });
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `${names[seat - 1]}の番`;
      const moves = done ? [] : muMoves(board, seat);
      ring.replaceChildren();
      for (const index of order) {
        const cell = board[index] ?? 0;
        const land = picked !== null && moves.some((move) => move.from === picked && move.to === index);
        const mine = cell === seat && moves.some((move) => move.from === index);
        const node = button(index === 8 ? '中' : cell === 1 ? '●' : cell === 2 ? '○' : '', `sq${cell === 1 ? ' fill' : ''}${land || mine ? ' legal' : ''}`, () => choose(index));
        if (index === 8 && cell === 0) node.textContent = '中';
        node.disabled = done || !human() || (!land && !mine);
        ring.append(node);
      }
    };

    const choose = (index: number) => {
      const moves = muMoves(board, seat);
      if (picked !== null && moves.some((move) => move.from === picked && move.to === index)) {
        board = applyMu(board, picked, index);
        picked = null;
        seat = seat === 1 ? 2 : 1;
        if (!muMoves(board, seat).length) {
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
      const move = muBest(board, seat);
      if (!move) return;
      picked = move.from;
      choose(move.to);
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
