import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { applyUr, rollUr, scoreUr, urFinished, urMoves, urStart, UR_ROSETTE, type UrMove, type UrState } from './logic';

const SPOT: Array<number | null> = [
  3, 2, 1, 0, null, null, 12, 13,
  11, 10, 9, 8, 7, 6, 5, 4,
  3, 2, 1, 0, null, null, 12, 13,
];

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
    let state: UrState = urStart();
    let seat: 0 | 1 = 0;
    let roll: number | null = null;
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const bench = el('div', 'dice-row');
    const grid = el('div', 'board-grid t8');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, bench, grid, actions, el('p', 'legend', '0から4歩。ロゼッタは安全で、止まるともう一度。中央では相手の駒を戻せます。'));

    const ownerAt = (visualRow: number, path: number): { seat: 0 | 1; piece: number } | null => {
      const who: 0 | 1 | null = visualRow === 0 ? 1 : visualRow === 2 ? 0 : null;
      if (who !== null) {
        const piece = state.pieces[who].indexOf(path);
        return piece >= 0 ? { seat: who, piece } : null;
      }
      for (const side of [0, 1] as const) {
        const piece = state.pieces[side].indexOf(path);
        if (piece >= 0) return { seat: side, piece };
      }
      return null;
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const off = [0, 1].map((side) => state.pieces[side as 0 | 1].filter((pos) => pos === 14).length);
      status.textContent = done ? '終局' : `${names[seat]}の番　${roll === null ? '未振り' : `${roll}歩`}　上がり ${off[0]}-${off[1]}`;
      const moves = roll ? urMoves(state, seat, roll) : [];
      bench.replaceChildren();
      state.pieces[seat].forEach((pos, piece) => {
        if (pos >= 0) return;
        const move = moves.find((item) => item.piece === piece);
        const node = button(seat === 0 ? '●' : '○', `die${move ? ' legal' : ''}`, () => {
          if (move) void act(move);
        });
        node.disabled = !move || !human();
        bench.append(node);
      });
      grid.replaceChildren();
      SPOT.forEach((path, index) => {
        const visualRow = Math.floor(index / 8);
        if (path === null) {
          grid.append(el('span', 'sq'));
          return;
        }
        const who = ownerAt(visualRow, path);
        const move = who && who.seat === seat ? moves.find((item) => item.piece === who.piece) : undefined;
        const node = button(who ? (who.seat === 0 ? '●' : '○') : '', `sq${UR_ROSETTE.has(path) ? ' given' : ''}${who?.seat === 0 ? ' fill' : ''}${move ? ' legal' : ''}`, () => {
          if (move) void act(move);
        });
        node.disabled = !move || !human();
        grid.append(node);
      });
      actions.replaceChildren();
      if (!done && human() && roll === null) actions.append(button('振る', 'btn primary', () => void throwDice()));
    };

    const end = (winner: 0 | 1) => {
      done = true;
      paint();
      saveResult({ win: winner === 0 });
      showResult({ heading: `${seatName(mode, winner)}の勝ち`, detail: '7駒すべて上がりました。', onAgain: restart });
    };

    const act = async (move: UrMove) => {
      if (done || roll === null) return;
      const applied = applyUr(state, seat, move);
      state = applied.state;
      if (urFinished(state, seat)) {
        end(seat);
        return;
      }
      if (!applied.again) seat = seat === 0 ? 1 : 0;
      roll = null;
      paint();
      if (alive() && !human()) {
        await sleep(280);
        if (alive()) void throwDice();
      }
    };

    const throwDice = async () => {
      roll = rollUr();
      const moves = urMoves(state, seat, roll);
      if (!moves.length) {
        paint();
        await sleep(280);
        seat = seat === 0 ? 1 : 0;
        roll = null;
        paint();
        if (alive() && !human()) void throwDice();
        return;
      }
      if (!human()) {
        const ranked = [...moves].sort((a, b) => scoreUr(state, seat, b) - scoreUr(state, seat, a));
        paint();
        await sleep(280);
        if (alive()) void act(ranked[0]!);
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
