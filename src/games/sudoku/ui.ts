import { onRuleset, readRuleset } from '../shared/ruleset';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { conflictCells, festivalEcho, generateSudoku, isSolved, type Difficulty } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  let level: Difficulty = 'easy';
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const { puzzle, solution } = generateSudoku(level);
    const values = puzzle.slice();
    const memos = Array.from({ length: 81 }, () => new Set<number>());
    let selected = puzzle.findIndex((value) => value === 0);
    let memoMode = false;
    let seconds = 0;
    let running = false;
    let done = false;
    const festival = readRuleset() === 'variant';
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t9');
    const pad = el('div', 'row-actions');
    const levels = el('div', 'row-actions');
    root.replaceChildren(status, levels, grid, pad);

    const paint = () => {
      const names = { easy: '初級', medium: '中級', hard: '上級' };
      status.textContent = done ? `完成　${seconds}秒` : `${names[level]}　${seconds}秒${festival ? '　変則' : ''}`;
      levels.replaceChildren();
      for (const item of ['easy', 'medium', 'hard'] as const) {
        const node = button(names[item], item === level ? 'btn primary' : 'btn', () => {
          level = item;
          restart();
        });
        levels.append(node);
      }
      const bad = new Set(conflictCells(values));
      grid.replaceChildren();
      values.forEach((value, index) => {
        const given = (puzzle[index] ?? 0) > 0;
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sq sudoku puzzle-num';
        if (given) cell.classList.add('given');
        if (index === selected) cell.classList.add('is-on');
        if (bad.has(index)) cell.classList.add('bad');
        cell.disabled = done || given;
        if (value > 0) cell.textContent = String(value);
        else if ((memos[index]?.size ?? 0) > 0) {
          const note = el('span', 'memo');
          for (let digit = 1; digit <= 9; digit += 1) note.append(el('i', '', memos[index]?.has(digit) ? String(digit) : ''));
          cell.append(note);
        }
        cell.addEventListener('click', () => {
          selected = index;
          paint();
        });
        grid.append(cell);
      });
      pad.replaceChildren();
      const mode = button(memoMode ? 'メモ中' : 'メモ', memoMode ? 'btn primary' : 'btn', () => {
        memoMode = !memoMode;
        paint();
      });
      pad.append(mode);
      for (let digit = 1; digit <= 9; digit += 1) {
        pad.append(button(String(digit), 'btn', () => enter(digit)));
      }
      pad.append(button('消す', 'btn', () => enter(0)));
    };

    const tick = window.setInterval(() => {
      if (!alive() || !running || done) return;
      seconds += 1;
      const label = { easy: '初級', medium: '中級', hard: '上級' }[level];
      status.textContent = `${label}　${seconds}秒${festival ? '　変則' : ''}`;
    }, 1000);

    const enter = (digit: number) => {
      if (!alive() || done || selected < 0 || (puzzle[selected] ?? 0) > 0) return;
      running = true;
      if (memoMode && digit > 0) {
        const note = memos[selected] ?? new Set<number>();
        if (note.has(digit)) note.delete(digit);
        else note.add(digit);
        memos[selected] = note;
        paint();
        return;
      }
      values[selected] = digit;
      memos[selected]?.clear();
      if (festival && digit > 0 && digit === solution[selected]) {
        const echoed = festivalEcho(values, selected);
        echoed.forEach((value, index) => {
          if ((values[index] ?? 0) === 0 && value > 0 && value === solution[index]) {
            values[index] = value;
            memos[index]?.clear();
          }
        });
      }
      if (digit > 0 && isSolved(values) && values.every((value, index) => value === solution[index])) {
        done = true;
        paint();
        saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
        showResult({ heading: '完成', detail: `${seconds}秒`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
