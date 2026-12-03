import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { applySura, suraCapture, surakartaStart, suraSteps } from './logic';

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
    let board = surakartaStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t6');
    root.replaceChildren(status, grid, el('p', 'legend', '1マス動かすか、角の円弧を1回以上通って相手の駒を取ります。'));

    const targets = (from: number) => [...suraSteps(board, from), ...suraCapture(board, from, seat)];

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const counts = [1, 2].map((side) => board.filter((cell) => cell === side).length);
      status.textContent = done ? '終局' : `${names[seat - 1]}の番　${counts[0]}-${counts[1]}`;
      const legal = picked === null ? [] : targets(picked);
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const mine = cell === seat;
        const node = button(cell === 1 ? '●' : cell === 2 ? '○' : '', `sq${cell === 1 ? ' fill' : ''}${legal.includes(index) || (mine && (suraSteps(board, index).length || suraCapture(board, index, seat).length)) ? ' legal' : ''}`, () => choose(index));
        node.disabled = done || !human() || (!legal.includes(index) && !mine);
        grid.append(node);
      });
    };

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒がなくなりました。', onAgain: restart });
    };

    const choose = (index: number) => {
      if (picked !== null && targets(picked).includes(index)) {
        board = applySura(board, picked, index);
        picked = null;
        const foe = seat === 1 ? 2 : 1;
        if (!board.includes(foe)) {
          finish(seat);
          return;
        }
        seat = foe;
        const any = board.some((cell, from) => cell === seat && (suraSteps(board, from).length || suraCapture(board, from, seat).length));
        if (!any) {
          finish(foe);
          return;
        }
        paint();
        if (!human()) void ai();
        return;
      }
      picked = board[index] === seat ? index : null;
      paint();
    };

    const ai = async () => {
      await sleep(220);
      if (!alive() || done || human()) return;
      const captures: Array<[number, number]> = [];
      const steps: Array<[number, number]> = [];
      board.forEach((cell, from) => {
        if (cell !== seat) return;
        for (const to of suraCapture(board, from, seat)) captures.push([from, to]);
        for (const to of suraSteps(board, from)) steps.push([from, to]);
      });
      const pool = captures.length ? captures : steps;
      const move = pool[Math.floor(Math.random() * pool.length)];
      if (!move) return;
      picked = move[0];
      choose(move[1]);
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
