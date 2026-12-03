import { onRuleset, readRuleset } from '../shared/ruleset';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { festivalRing, layMines, mineCleared, MINE_LEVELS, revealFrom, type MineRules } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  let level: keyof typeof MINE_LEVELS = 'easy';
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
    const rules: MineRules = MINE_LEVELS[level];
    let counts: number[] | null = null;
    let revealed = Array.from({ length: rules.rows * rules.cols }, () => false);
    let flags = Array.from({ length: rules.rows * rules.cols }, () => false);
    let flagMode = false;
    let seconds = 0;
    let running = false;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid);

    const tick = window.setInterval(() => {
      if (!alive() || !running || done) return;
      seconds += 1;
      status.textContent = `${level === 'easy' ? '初級' : '中級'}　地雷 ${rules.mines}　${seconds}秒${festival ? '　変則' : ''}`;
    }, 1000);

    const paint = () => {
      status.textContent = done ? `終了　${seconds}秒` : `${level === 'easy' ? '初級' : '中級'}　地雷 ${rules.mines}　${seconds}秒${festival ? '　変則' : ''}`;
      grid.className = `board-grid t${rules.cols}`;
      grid.replaceChildren();
      revealed.forEach((open, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sq mine puzzle-num';
        const count = counts?.[index] ?? 0;
        if (flags[index] && !open) {
          cell.classList.add('mark');
          cell.textContent = '⚑';
        } else if (open && count === -1) {
          cell.classList.add('bad');
          cell.textContent = '●';
        } else if (open) {
          cell.classList.add('given');
          cell.textContent = count > 0 ? String(count) : '';
        } else cell.classList.add('legal');
        cell.disabled = done;
        cell.addEventListener('click', () => poke(index));
        cell.addEventListener('contextmenu', (event) => {
          event.preventDefault();
          mark(index);
        });
        grid.append(cell);
      });
      actions.replaceChildren(
        button(level === 'easy' ? '初級' : '中級', 'btn primary', () => {
          level = level === 'easy' ? 'medium' : 'easy';
          restart();
        }),
        button(flagMode ? '旗を下ろす' : '旗を立てる', flagMode ? 'btn primary' : 'btn', () => {
          flagMode = !flagMode;
          paint();
        }),
      );
    };

    const mark = (index: number) => {
      if (!alive() || done || revealed[index]) return;
      flags[index] = !flags[index];
      paint();
    };

    const poke = (index: number) => {
      if (!alive() || done) return;
      if (flagMode || flags[index]) {
        mark(index);
        return;
      }
      if (!counts) {
        counts = layMines(rules, index);
        running = true;
      }
      if (counts[index] === -1) {
        revealed[index] = true;
        done = true;
        paint();
        showResult({ heading: '爆発', detail: `${seconds}秒`, onAgain: restart });
        saveResult({ win: false });
        return;
      }
      const before = revealed.slice();
      revealed = revealFrom(counts, revealed, index, rules.cols, rules.rows);
      if (festival) revealed = festivalRing(counts, before, revealed, rules.cols, rules.rows);
      if (mineCleared(counts, revealed)) {
        done = true;
        paint();
        saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
        showResult({ heading: '掃海完了', detail: `${seconds}秒`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
