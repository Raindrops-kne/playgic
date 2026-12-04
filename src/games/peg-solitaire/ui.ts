import { ripple } from '../../components/game-ui/fx';
import { playSound } from '../../components/game-ui/SoundManager';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { applyPeg, applyPegChain, pegCenter, pegJumps, pegsLeft, pegStart, PEG_HOLES } from './logic';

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
    void life.alive(token);
    const festival = readRuleset() === 'variant';
    let pegs = pegStart();
    const past: boolean[][] = [];
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t7');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, grid, actions);

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      const jumps = pegJumps(pegs);
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `残り ${pegsLeft(pegs)}${mark}`;
      const holes = new Map(PEG_HOLES.map(([row, col], index) => [`${row},${col}`, index]));
      grid.replaceChildren();
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < 7; col += 1) {
          const index = holes.get(`${row},${col}`);
          if (index === undefined) {
            grid.append(el('span', ''));
            continue;
          }
          const landings = picked === null ? [] : jumps.filter((jump) => jump.from === picked).map((jump) => jump.to);
          const canPick = pegs[index] && jumps.some((jump) => jump.from === index);
          const node = button('', `sq peg-hole${landings.includes(index) || canPick ? ' legal' : ''}`, () => choose(index));
          const gem = el('i', pegs[index] ? 'piece piece-gold' : 'peg-empty');
          if (pegs[index] && index === arrived) gem.classList.add('is-land');
          node.append(gem);
          node.setAttribute('aria-label', pegs[index] ? 'ピン' : '空き');
          node.disabled = done || (!landings.includes(index) && !canPick);
          grid.append(node);
        }
      }
      const undo = button('1手戻す', 'btn', () => {
        const prev = past.pop();
        if (!prev || done) return;
        pegs = prev;
        picked = null;
        paint();
      });
      undo.disabled = past.length === 0 || done;
      actions.replaceChildren(undo);
    };

    const finish = () => {
      done = true;
      const left = pegsLeft(pegs);
      const won = pegCenter(pegs);
      paint();
      if (won) playSound('win');
      saveResult({ win: won, score: left, goal: 'low' });
      showResult({ heading: won ? '中央に1本' : `残り ${left}本`, detail: `${left}本`, onAgain: restart });
    };

    const choose = (index: number) => {
      const jumps = pegJumps(pegs);
      if (picked !== null) {
        const jump = jumps.find((item) => item.from === picked && item.to === index);
        if (jump) {
          past.push(pegs.slice());
          pegs = festival ? applyPegChain(pegs, jump) : applyPeg(pegs, jump);
          landAt = jump.to;
          picked = null;
          if (!pegJumps(pegs).length) finish();
          else paint();
          ripple(grid);
          return;
        }
      }
      picked = jumps.some((jump) => jump.from === index) ? index : null;
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
