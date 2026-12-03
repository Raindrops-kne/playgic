import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { kakuroConflicts, kakuroSolved, KAKURO, type KakuroPuzzle } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let puzzle: KakuroPuzzle = KAKURO[0]!;
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let values = Array(puzzle.size * puzzle.size).fill(0);
    let selected = puzzle.cells.findIndex((cell) => cell.kind === 'white');
    let seconds = 0;
    let timer = 0;
    let started = false;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const pad = el('div', 'row-actions');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid, pad, el('p', 'legend', '縦横の合計になるように1から9を入れます。同じ連続マスで数字は重なりません。'));

    const paint = () => {
      status.textContent = done ? '終局' : `${puzzle.name}　${seconds}秒`;
      const bad = new Set(kakuroConflicts(puzzle, values));
      grid.className = `board-grid t${puzzle.size}`;
      grid.style.width = 'min(100%, 28rem)';
      grid.replaceChildren();
      puzzle.cells.forEach((cell, index) => {
        if (cell.kind === 'black') {
          grid.append(el('span', 'sq fill'));
          return;
        }
        if (cell.kind === 'clue') {
          const text = `${cell.down ? `下${cell.down}` : ''} ${cell.right ? `右${cell.right}` : ''}`.trim();
          grid.append(el('span', 'sq given clue', text));
          return;
        }
        const node = button(values[index] ? String(values[index]) : '', `sq${selected === index ? ' legal' : ''}${bad.has(index) ? ' bad' : ''}`, () => {
          selected = index;
          paint();
        });
        node.disabled = done;
        grid.append(node);
      });
      pad.replaceChildren();
      for (let digit = 1; digit <= 9; digit += 1) {
        pad.append(button(String(digit), 'btn', () => write(digit)));
      }
      pad.append(button('消す', 'btn', () => write(0)));
      actions.replaceChildren();
      for (const item of KAKURO) {
        actions.append(button(item.name, item.name === puzzle.name ? 'btn primary' : 'btn', () => {
          puzzle = item;
          restart();
        }));
      }
    };

    const write = (digit: number) => {
      if (done || selected < 0 || puzzle.cells[selected]?.kind !== 'white') return;
      if (!started) {
        started = true;
        timer = window.setInterval(() => {
          if (!alive() || done) return;
          seconds += 1;
          status.textContent = `${puzzle.name}　${seconds}秒`;
        }, 1000);
      }
      values[selected] = digit;
      if (kakuroSolved(puzzle, values)) {
        done = true;
        window.clearInterval(timer);
        paint();
        saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
        showResult({ heading: '完成', detail: `${Math.max(seconds, 1)}秒`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(timer);
  }
}
