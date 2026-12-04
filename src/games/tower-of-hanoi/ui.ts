import { playSound } from '../../components/game-ui/SoundManager';
import { ripple } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { hanoiBest, hanoiFollow, hanoiMove, hanoiSolved, hanoiStart } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let disks = 4;
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    void life.alive(token);
    const festival = readRuleset() === 'variant';
    const pegCount = festival ? 4 : 3;
    let pegs = hanoiStart(disks, pegCount);
    const past: number[][][] = [];
    let picked: number | null = null;
    let landPeg = -1;
    let moves = 0;
    let done = false;
    const status = el('p', 'status-line');
    const board = el('div', `board-grid t${pegCount}`);
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, board, actions);

    const paint = () => {
      const arrived = landPeg;
      landPeg = -1;
      const mark = pegCount === 4 ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `${moves}手　最短 ${hanoiBest(disks)}${mark}`;
      board.replaceChildren();
      pegs.forEach((peg, index) => {
        const top = peg.at(-1);
        const legal = picked !== null && hanoiMove(pegs, picked, index);
        const active = legal || (picked === null && top !== undefined) || picked === index;
        const node = button('', `sq hanoi-peg${active ? ' legal' : ''}${picked === index ? ' is-on' : ''}`, () => choose(index));
        const stack = el('span', 'hanoi-stack');
        stack.setAttribute('aria-hidden', 'true');
        peg.forEach((disk, depth) => {
          const bit = el('i', 'hanoi-disk');
          bit.style.setProperty('--span', String(disk));
          if (index === arrived && depth === peg.length - 1) bit.classList.add('is-land');
          stack.append(bit);
        });
        node.append(stack);
        node.setAttribute('aria-label', peg.length ? `${peg.length}枚` : '空');
        node.disabled = done || (picked === null ? top === undefined : !legal && picked !== index);
        board.append(node);
      });
      actions.replaceChildren();
      const undo = button('1手戻す', 'btn', () => {
        const prev = past.pop();
        if (!prev || done) return;
        pegs = prev;
        picked = null;
        moves = Math.max(0, moves - 1);
        paint();
      });
      undo.disabled = past.length === 0 || done;
      actions.append(undo);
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
      const next = festival ? hanoiFollow(pegs, picked, index) : hanoiMove(pegs, picked, index);
      if (!next) return;
      past.push(pegs.map((peg) => peg.slice()));
      landPeg = index;
      pegs = next;
      moves += 1;
      playSound('click');
      ripple(board);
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
