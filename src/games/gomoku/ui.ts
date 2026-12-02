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
import { G_SIZE, aiGomoku, gomokuIndex, gomokuLine } from './logic';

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
    let board = Array<number>(G_SIZE * G_SIZE).fill(0);
    let turn = 1;
    let over = false;
    let last = -1;
    let win = new Set<number>();
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'gomo');
    root.replaceChildren(status, grid, el('p', 'legend', '金色は、相手の5つを止めるマスです。'));

    const threats = (player: number) => {
      const found: number[] = [];
      for (let index = 0; index < board.length; index += 1) {
        if (board[index] !== 0) continue;
        const trial = board.slice();
        trial[index] = player;
        if (gomokuLine(trial, index)) found.push(index);
      }
      return found;
    };

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = over ? '終局' : `${names[turn - 1]}の番`;
      const urgent = over || !human(turn) ? [] : threats(turn === 1 ? 2 : 1);
      grid.replaceChildren();
      for (let index = 0; index < board.length; index += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell-btn';
        const value = board[index] ?? 0;
        if (value === 1) cell.classList.add('p1');
        if (value === 2) cell.classList.add('p2');
        if (urgent.includes(index) || win.has(index)) cell.classList.add('legal');
        if (index === last) cell.style.boxShadow = 'inset 0 0 0 2px #9a3412';
        cell.disabled = over || value !== 0 || !human(turn);
        cell.setAttribute('aria-label', `${Math.floor(index / G_SIZE) + 1}行 ${index % G_SIZE + 1}列`);
        cell.addEventListener('click', () => void place(index));
        grid.append(cell);
      }
    };

    const place = async (index: number) => {
      if (over || board[index] !== 0) return;
      board[index] = turn;
      last = index;
      const line = gomokuLine(board, index);
      if (line) {
        win = new Set(line);
        over = true;
        paint();
        const names = [seatName(mode, 0), seatName(mode, 1)];
        saveResult({ win: turn === 1 });
        showResult({ heading: `${names[turn - 1]}の勝ち`, detail: '5つ並びました。', onAgain: restart });
        return;
      }
      if (board.every((value) => value !== 0)) {
        over = true;
        paint();
        saveResult({ win: false });
        showResult({ heading: '引き分け', detail: '置く場所がなくなりました。', onAgain: restart });
        return;
      }
      turn = turn === 1 ? 2 : 1;
      paint();
      if (!human(turn)) {
        await sleep(20);
        if (!alive()) return;
        const move = aiGomoku(board, turn);
        if (alive()) void place(move);
      }
    };

    paint();
    refreshRecord();
    if (board[gomokuIndex(7, 7)] === 0) {
      /* opening is free */
    }
  }
}
