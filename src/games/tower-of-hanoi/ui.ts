import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { hanoiBest, hanoiMove, hanoiSolved, hanoiStart } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let disks = 4;
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  restart();

  function play(token: number): () => void {
    void life.alive(token);
    let pegs = hanoiStart(disks);
    let picked: number | null = null;
    let moves = 0;
    let done = false;
    const status = el('p', 'status-line');
    const board = el('div', 'board-grid t3');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, board, actions, el('p', 'legend', '小さい円盤の上に、大きい円盤は置けません。右の柱へすべて移します。'));

    const paint = () => {
      status.textContent = done ? '終局' : `${moves}手　最短 ${hanoiBest(disks)}`;
      board.replaceChildren();
      pegs.forEach((peg, index) => {
        const top = peg.at(-1);
        const legal = picked !== null && hanoiMove(pegs, picked, index);
        const node = button(peg.length ? peg.map((disk) => '●'.repeat(disk)).join(' ') : '空', `sq${legal || (picked === null && top !== undefined) ? ' legal' : ''}`, () => choose(index));
        node.disabled = done || (picked === null ? top === undefined : !legal && picked !== index);
        board.append(node);
      });
      actions.replaceChildren();
      for (const count of [3, 4, 5, 6]) {
        actions.append(button(`${count}枚`, count === disks ? 'btn primary' : 'btn', () => {
          disks = count;
          restart();
        }));
      }
    };

    const choose = (index: number) => {
      if (picked === null) {
        picked = index;
        paint();
        return;
      }
      if (picked === index) {
        picked = null;
        paint();
        return;
      }
      const next = hanoiMove(pegs, picked, index);
      if (!next) return;
      pegs = next;
      moves += 1;
      picked = null;
      if (hanoiSolved(pegs, disks)) {
        done = true;
        paint();
        saveResult({ win: true, score: moves, goal: 'low' });
        showResult({ heading: '移動完了', detail: `${moves}手`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
