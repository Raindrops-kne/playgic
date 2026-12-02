import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { generateLights, lightsCleared, toggleLight } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  let size = 5;
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let board = generateLights(size);
    let moves = 0;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid, el('p', 'legend', '光っているマスと、その上下左右が裏返ります。'));

    const paint = () => {
      status.textContent = done ? `消灯　${moves}手` : `${size}×${size}　${moves}手`;
      grid.className = `board-grid t${size}`;
      grid.replaceChildren();
      board.forEach((on, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = on ? 'sq on-light' : 'sq';
        cell.disabled = done;
        cell.addEventListener('click', () => press(index));
        grid.append(cell);
      });
      actions.replaceChildren();
      for (const next of [3, 4, 5]) {
        actions.append(button(`${next}×${next}`, next === size ? 'btn primary' : 'btn', () => {
          size = next;
          restart();
        }));
      }
    };

    const press = (index: number) => {
      if (!alive() || done) return;
      board = toggleLight(board, size, index);
      moves += 1;
      if (lightsCleared(board)) {
        done = true;
        paint();
        saveResult({ win: true, score: moves, goal: 'low' });
        showResult({ heading: '消灯', detail: `${size}×${size}　${moves}手`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
