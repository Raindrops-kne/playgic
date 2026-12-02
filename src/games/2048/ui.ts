import {
  button,
  el,
  hideResult,
  refreshRecord,
  saveResult,
  session,
  showResult,
} from '../shared/shell';
import { canSlide, newBoard, reachedTarget, slideBoard, spawnTile, type SlideDir } from './logic';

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
    let board = newBoard();
    let score = 0;
    let over = false;
    let won = false;
    const alive = () => life.alive(token);
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t4');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, grid, el('p', 'legend', '矢印かスワイプで寄せます。同じ数字が重なると倍になります。'), actions);

    const paint = () => {
      status.textContent = over ? `終了　${score}点` : won ? `2048　${score}点` : `${score}点`;
      grid.replaceChildren();
      for (const value of board) {
        const cell = el('div', value ? 'sq tile' : 'sq', value ? String(value) : '');
        if (value >= 2048) cell.classList.add('win');
        grid.append(cell);
      }
      actions.replaceChildren(button('最初から', 'btn', restart));
    };

    const move = (dir: SlideDir) => {
      if (!alive() || over) return;
      const result = slideBoard(board, dir);
      if (!result.moved) return;
      board = spawnTile(result.board);
      score += result.score;
      if (!won && reachedTarget(board)) won = true;
      if (!canSlide(board)) {
        over = true;
        paint();
        saveResult({ win: won, score, goal: 'high' });
        showResult({ heading: won ? '2048' : '終了', detail: `${score}点`, onAgain: restart });
        return;
      }
      paint();
    };

    const onKey = (event: KeyboardEvent) => {
      const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[event.key] as SlideDir | undefined;
      if (!dir || !alive()) return;
      event.preventDefault();
      move(dir);
    };
    let originX = 0;
    let originY = 0;
    const onDown = (event: PointerEvent) => {
      originX = event.clientX;
      originY = event.clientY;
    };
    const onUp = (event: PointerEvent) => {
      const dx = event.clientX - originX;
      const dy = event.clientY - originY;
      if (Math.hypot(dx, dy) < 28) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    };
    window.addEventListener('keydown', onKey);
    grid.addEventListener('pointerdown', onDown);
    grid.addEventListener('pointerup', onUp);
    paint();
    refreshRecord();
    return () => {
      window.removeEventListener('keydown', onKey);
      grid.removeEventListener('pointerdown', onDown);
      grid.removeEventListener('pointerup', onUp);
    };
  }
}
