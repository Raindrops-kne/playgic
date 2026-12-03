import { boardCell } from '../../components/game-ui/BoardCell';
import { ripple } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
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
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const star = readRuleset() === 'variant';
    let board = generateLights(size, Math.random, star);
    const past: boolean[][] = [];
    let moves = 0;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid);

    const paint = () => {
      const mark = star ? '　変則' : '';
      status.textContent = done ? `消灯　${moves}手${mark}` : `${size}×${size}　${moves}手${mark}`;
      grid.className = `board-grid gboard t${size}`;
      grid.replaceChildren();
      board.forEach((on, index) => {
        grid.append(
          boardCell({
            lit: on,
            piece: on ? 'gold' : 'dark',
            ariaLabel: `${index + 1}番 ${on ? '点灯' : '消灯'}`,
            disabled: done,
            onClick: () => press(index),
          }),
        );
      });
      actions.replaceChildren();
      const undo = button('1手戻す', 'btn', () => {
        const prev = past.pop();
        if (!prev || done) return;
        board = prev;
        moves = Math.max(0, moves - 1);
        paint();
      });
      undo.disabled = past.length === 0 || done;
      actions.append(undo);
      for (const next of [3, 4, 5]) {
        actions.append(button(`${next}×${next}`, next === size ? 'btn primary' : 'btn', () => {
          size = next;
          restart();
        }));
      }
    };

    const press = (index: number) => {
      if (!alive() || done) return;
      past.push(board.slice());
      board = toggleLight(board, size, index, star);
      moves += 1;
      if (lightsCleared(board)) {
        done = true;
        paint();
        ripple(grid);
        saveResult({ win: true, score: moves, goal: 'low' });
        showResult({ heading: '消灯', detail: `${size}×${size}　${moves}手`, onAgain: restart });
        return;
      }
      paint();
      ripple(grid);
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
