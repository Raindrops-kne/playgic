import {
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  saveResult,
  seatName,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import { COLS, ROWS, aiConnect, connectLine, dropDisc, dropRow } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  const restart = () => {
    hideResult();
    void game(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  restart();

  async function game(token: number): Promise<void> {
    let board = Array<number>(COLS * ROWS).fill(0);
    let turn = 1;
    let over = false;
    let busy = false;
    let win = new Set<string>();
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'c4');
    root.replaceChildren(status, grid, el('p', 'legend', '金色の穴が、ディスクの落ちる場所です。'));

    const paint = (view = board) => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = over ? '終局' : `${names[turn - 1]}の番`;
      grid.replaceChildren();
      for (let row = 0; row < ROWS; row += 1) {
        for (let col = 0; col < COLS; col += 1) {
          const value = view[row * COLS + col] ?? 0;
          const landing = !over && !busy && dropRow(board, col) === row;
          const hole = document.createElement('button');
          hole.type = 'button';
          hole.className = 'hole';
          if (value === 1) hole.classList.add('p1');
          if (value === 2) hole.classList.add('p2');
          if (landing && human(turn)) hole.classList.add('legal');
          if (win.has(`${row},${col}`)) hole.classList.add('win');
          hole.disabled = !landing || !human(turn);
          hole.setAttribute('aria-label', `${col + 1}列`);
          hole.addEventListener('click', () => void choose(col));
          grid.append(hole);
        }
      }
    };

    const choose = async (col: number) => {
      if (busy || over) return;
      const row = dropRow(board, col);
      if (row === null) return;
      busy = true;
      for (let cursor = 0; cursor <= row; cursor += 1) {
        const ghost = board.slice();
        ghost[cursor * COLS + col] = turn;
        paint(ghost);
        await sleep(40);
        if (!alive()) return;
      }
      const placed = dropDisc(board, col, turn);
      if (!placed) return;
      board = placed.board;
      const line = connectLine(board, placed.row, col);
      if (line) {
        win = new Set(line.map(([r, c]) => `${r},${c}`));
        over = true;
        busy = false;
        paint();
        const names = [seatName(mode, 0), seatName(mode, 1)];
        saveResult({ win: turn === 1 });
        showResult({ heading: `${names[turn - 1]}の勝ち`, detail: '4つ並びました。', onAgain: restart });
        return;
      }
      if (board.every((value) => value !== 0)) {
        over = true;
        busy = false;
        paint();
        saveResult({ win: false });
        showResult({ heading: '引き分け', detail: '盤が埋まりました。', onAgain: restart });
        return;
      }
      turn = turn === 1 ? 2 : 1;
      busy = false;
      paint();
      if (!human(turn)) {
        await sleep(180);
        if (alive()) void choose(aiConnect(board, turn));
      }
    };

    paint();
    refreshRecord();
  }
}
