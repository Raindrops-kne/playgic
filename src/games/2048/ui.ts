import { flash } from '../../components/game-ui/fx';
import { onRuleset, readRuleset } from '../shared/ruleset';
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
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const variant = readRuleset() === 'variant';
    const target = 2048;
    let board = newBoard();
    let score = 0;
    let over = false;
    let won = false;
    let fresh = new Set<number>();
    const past: Array<{ board: number[]; score: number; won: boolean }> = [];
    const alive = () => life.alive(token);
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t4');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, grid, actions);

    const paint = () => {
      const marked = fresh;
      fresh = new Set();
      const mark = variant ? '　変則' : '';
      status.textContent = over ? `終了　${score}点${mark}` : won ? `${target}　${score}点${mark}` : `${score}点　目標 ${target}${mark}`;
      grid.replaceChildren();
      board.forEach((value, index) => {
        const wide = value >= 100 ? ' is-wide' : '';
        const cell = el('div', value ? `sq tile puzzle-num${wide}` : 'sq', value ? String(value) : '');
        if (value >= target) cell.classList.add('win');
        if (marked.has(index) && value) cell.classList.add('is-land');
        grid.append(cell);
      });
      const undo = button('1手戻す', 'btn', () => {
        const prev = past.pop();
        if (!prev || over) return;
        board = prev.board;
        score = prev.score;
        won = prev.won;
        paint();
      });
      undo.disabled = past.length === 0 || over;
      actions.replaceChildren(undo, button('最初から', 'btn', restart));
    };

    const move = (dir: SlideDir) => {
      if (!alive() || over) return;
      const result = slideBoard(board, dir);
      if (!result.moved) return;
      const before = board.slice();
      past.push({ board: board.slice(), score, won });
      board = spawnTile(result.board);
      if (variant && result.score > 0) board = spawnTile(board);
      score += result.score;
      fresh = new Set(board.flatMap((value, index) => (value && value !== before[index] ? [index] : [])));
      if (result.score >= 32) flash(grid);
      if (!won && reachedTarget(board, target)) won = true;
      if (!canSlide(board)) {
        over = true;
        paint();
        saveResult({ win: won, score, goal: 'high' });
        showResult({ heading: won ? String(target) : '終了', detail: `${score}点`, onAgain: restart });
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
