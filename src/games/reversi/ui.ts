import {
  announce,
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
import { aiReversi, discCount, initialReversi, legalReversi, playReversi } from './logic';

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
    let board = initialReversi();
    let turn = 1;
    let over = false;
    let flash = new Set<number>();
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const grid = el('div', 'rev');
    const status = el('p', 'status-line');
    root.replaceChildren(status, grid, el('p', 'legend', '金色のマスに置くと、挟んだ石が裏返ります。'));

    const names = () => [seatName(mode, 0), seatName(mode, 1)];

    const paint = () => {
      if (!alive()) return;
      const legal = over ? [] : legalReversi(board, turn);
      status.textContent = over
        ? '終局'
        : `${names()[turn - 1]}の番　黒 ${discCount(board, 1)}　白 ${discCount(board, 2)}`;
      grid.replaceChildren();
      for (let index = 0; index < 64; index += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell-btn';
        const value = board[index] ?? 0;
        if (value === 1) cell.classList.add('p1');
        if (value === 2) cell.classList.add('p2');
        if (legal.includes(index)) cell.classList.add('legal');
        if (flash.has(index)) cell.style.outline = '2px solid #9a3412';
        cell.disabled = !legal.includes(index) || !human(turn);
        cell.setAttribute('aria-label', value === 0 ? `マス ${index + 1}` : value === 1 ? '黒' : '白');
        cell.addEventListener('click', () => void place(index));
        grid.append(cell);
      }
    };

    const conclude = () => {
      const black = discCount(board, 1);
      const white = discCount(board, 2);
      const winner = black === white ? 0 : black > white ? 1 : 2;
      saveResult({ win: winner === 1, score: black, goal: 'high' });
      showResult({
        heading: winner === 0 ? '引き分け' : `${names()[winner - 1]}の勝ち`,
        detail: `黒 ${black}、白 ${white}`,
        onAgain: restart,
      });
    };

    const place = async (index: number) => {
      if (over) return;
      const before = board;
      const next = playReversi(board, index, turn);
      if (!next) return;
      flash = new Set(next.map((value, cell) => (value !== before[cell] ? cell : -1)).filter((cell) => cell >= 0));
      board = next;
      const played = turn;
      const other = played === 1 ? 2 : 1;
      if (legalReversi(board, other).length > 0) turn = other;
      else if (legalReversi(board, played).length > 0) {
        turn = played;
        announce(`${names()[other - 1]}はパス`);
      } else {
        over = true;
      }
      paint();
      await sleep(160);
      flash = new Set();
      if (!alive()) return;
      paint();
      if (over) {
        conclude();
        return;
      }
      if (!human(turn)) {
        await sleep(200);
        if (alive()) void place(aiReversi(board, turn));
      }
    };

    paint();
    refreshRecord();
  }
}
