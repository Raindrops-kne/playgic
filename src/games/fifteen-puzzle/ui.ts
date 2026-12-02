import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { isSolvedBoard, legalTiles, shuffleFifteen, slideTile } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let board = shuffleFifteen();
    let moves = 0;
    let seconds = 0;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t4');
    root.replaceChildren(status, grid, el('p', 'legend', '金色のタイルが、空白へ滑ります。'), el('div', 'row-actions', ''));

    const tick = window.setInterval(() => {
      if (!alive() || done || moves === 0) return;
      seconds += 1;
      status.textContent = `${moves}手　${seconds}秒`;
    }, 1000);

    const paint = () => {
      const legal = new Set(legalTiles(board));
      status.textContent = done ? `完成　${moves}手　${seconds}秒` : `${moves}手　${seconds}秒`;
      grid.replaceChildren();
      board.forEach((value, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sq tile';
        cell.textContent = value === 0 ? '' : String(value);
        if (value === 0) cell.classList.add('given');
        if (legal.has(index)) cell.classList.add('legal');
        cell.disabled = done || value === 0;
        cell.addEventListener('click', () => slide(index));
        grid.append(cell);
      });
    };

    const slide = (index: number) => {
      if (!alive() || done) return;
      const next = slideTile(board, index);
      if (!next) return;
      board = next;
      moves += 1;
      if (isSolvedBoard(board)) {
        done = true;
        paint();
        saveResult({ win: true, score: moves, goal: 'low', time: Math.max(seconds, 1) });
        showResult({ heading: '完成', detail: `${moves}手　${seconds}秒`, onAgain: restart });
        return;
      }
      paint();
    };

    const actions = root.querySelector('.row-actions');
    actions?.append(button('混ぜ直す', 'btn', restart));
    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
