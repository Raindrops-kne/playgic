import { playSound } from '../../components/game-ui/SoundManager';
import { ripple } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { festivalHop, isSolvedBoard, legalTiles, shuffleFifteen, slideTile } from './logic';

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
    const alive = () => life.alive(token);
    const festival = readRuleset() === 'variant';
    const size = 4;
    let board = shuffleFifteen(Math.random, size);
    const past: number[][] = [];
    let moves = 0;
    let seconds = 0;
    let fresh = new Set<number>();
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', `board-grid t${size}`);
    root.replaceChildren(status, grid, el('div', 'row-actions', ''));

    const tick = window.setInterval(() => {
      if (!alive() || done || moves === 0) return;
      seconds += 1;
      status.textContent = `${moves}手　${seconds}秒${festival ? '　変則' : ''}`;
    }, 1000);

    const paint = () => {
      const marked = fresh;
      fresh = new Set();
      const legal = new Set(legalTiles(board, size));
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `完成　${moves}手　${seconds}秒${mark}` : `${moves}手　${seconds}秒${mark}`;
      grid.replaceChildren();
      board.forEach((value, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sq tile puzzle-num';
        cell.textContent = value === 0 ? '' : String(value);
        if (value === 0) cell.classList.add('given');
        if (legal.has(index)) cell.classList.add('legal');
        if (marked.has(index)) cell.classList.add('is-land');
        cell.disabled = done || value === 0;
        cell.addEventListener('click', () => slide(index));
        grid.append(cell);
      });
      const undo = button('1手戻す', 'btn', () => {
        const prev = past.pop();
        if (!prev || done) return;
        board = prev;
        moves = Math.max(0, moves - 1);
        paint();
      });
      undo.disabled = past.length === 0 || done;
      const actions = root.querySelector('.row-actions');
      actions?.replaceChildren(undo, button('混ぜ直す', 'btn', restart));
    };

    const slide = (index: number) => {
      if (!alive() || done) return;
      const next = slideTile(board, index, size);
      if (!next) return;
      const before = board.slice();
      past.push(board.slice());
      board = festival ? festivalHop(next, size) : next;
      fresh = new Set(board.flatMap((value, cell) => (value !== 0 && value !== before[cell] ? [cell] : [])));
      moves += 1;
      playSound('click');
      ripple(grid);
      if (isSolvedBoard(board, size)) {
        done = true;
        paint();
        saveResult({ win: true, score: moves, goal: 'low', time: Math.max(seconds, 1) });
        showResult({ heading: '完成', detail: `${moves}手　${seconds}秒`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
