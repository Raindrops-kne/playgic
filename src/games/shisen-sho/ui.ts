import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult, sleep } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { clearTiles, dealShisen, findPath, firstPair, SHISEN_GLYPH, shisenCleared } from './logic';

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
    const maxTurns = 2;
    let grid = dealShisen().grid;
    let selected: [number, number] | null = null;
    let hint: [[number, number], [number, number]] | null = null;
    let path: [number, number][] = [];
    let seconds = 0;
    let started = false;
    let done = false;
    let busy = false;
    const status = el('p', 'status-line');
    const board = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, board, actions);

    const tick = window.setInterval(() => {
      if (!alive() || !started || done) return;
      seconds += 1;
      status.textContent = `${seconds}秒${festival ? '　変則' : ''}`;
    }, 1000);

    const keyOf = (cell: [number, number]) => `${cell[0]},${cell[1]}`;

    const paint = () => {
      const cols = grid[0]?.length ?? 1;
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `全消し　${seconds}秒${mark}` : `${seconds}秒${mark}`;
      board.className = `board-grid t${cols}`;
      board.replaceChildren();
      const hinted = new Set(hint ? [keyOf(hint[0]), keyOf(hint[1])] : []);
      const lit = new Set(path.map(keyOf));
      grid.forEach((row, rowIndex) => {
        row.forEach((value, colIndex) => {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'sq tile';
          if (value === 0) {
            cell.disabled = true;
            cell.classList.add('given');
          } else {
            const tile = el('span', 'mj', SHISEN_GLYPH[value] ?? String(value));
            cell.append(tile);
          }
          if (selected && selected[0] === rowIndex && selected[1] === colIndex) cell.classList.add('is-on');
          if (hinted.has(keyOf([rowIndex, colIndex]))) cell.classList.add('legal');
          if (lit.has(keyOf([rowIndex, colIndex]))) cell.classList.add('win');
          cell.addEventListener('click', () => void choose(rowIndex, colIndex));
          board.append(cell);
        });
      });
      actions.replaceChildren(
        button('ヒント', 'btn', () => {
          hint = firstPair(grid, maxTurns);
          paint();
        }),
        button('並べ直す', 'btn', () => {
          grid = reshuffle(grid, maxTurns);
          selected = null;
          hint = null;
          paint();
        }),
      );
    };

    const choose = async (row: number, col: number) => {
      if (!alive() || busy || done || (grid[row]?.[col] ?? 0) === 0) return;
      started = true;
      if (!selected) {
        selected = [row, col];
        hint = null;
        paint();
        return;
      }
      if (selected[0] === row && selected[1] === col) {
        selected = null;
        paint();
        return;
      }
      const route = findPath(grid, selected, [row, col], maxTurns);
      if (!route) {
        selected = [row, col];
        paint();
        return;
      }
      busy = true;
      path = route;
      paint();
      await sleep(560);
      playSound('deal');
      flash(board);
      const next = clearTiles(grid, selected, [row, col], maxTurns, festival);
      path = [];
      selected = null;
      hint = null;
      if (next) grid = next;
      if (shisenCleared(grid)) {
        done = true;
        paint();
        saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
        showResult({ heading: '全消し', detail: `${seconds}秒`, onAgain: restart });
        busy = false;
        return;
      }
      busy = false;
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}

function reshuffle(grid: number[][], maxTurns = 2): number[][] {
  const spots: [number, number][] = [];
  const values: number[] = [];
  grid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value > 0) {
        spots.push([rowIndex, colIndex]);
        values.push(value);
      }
    });
  });
  let next = grid.map((row) => row.slice());
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const bag = values.slice();
    for (let index = bag.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      const current = bag[index]!;
      bag[index] = bag[swap]!;
      bag[swap] = current;
    }
    next = grid.map((row) => row.map(() => 0));
    spots.forEach((spot, index) => {
      const line = next[spot[0]];
      if (line) line[spot[1]] = bag[index] ?? 0;
    });
    if (firstPair(next, maxTurns) || values.length === 0) return next;
  }
  return next;
}
