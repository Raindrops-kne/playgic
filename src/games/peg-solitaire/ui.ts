import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { applyPeg, pegCenter, pegJumps, pegsLeft, pegStart, PEG_HOLES } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  restart();

  function play(token: number): () => void {
    void life.alive(token);
    let pegs = pegStart();
    let picked: number | null = null;
    let done = false;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t7');
    root.replaceChildren(status, grid, el('p', 'legend', '隣のピンを飛び越えて、最後に中央へ1本だけ残します。'));

    const paint = () => {
      const jumps = pegJumps(pegs);
      status.textContent = done ? '終局' : `残り ${pegsLeft(pegs)}`;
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
          const node = button(pegs[index] ? '●' : '', `sq${pegs[index] ? ' fill' : ''}${landings.includes(index) || canPick ? ' legal' : ''}`, () => choose(index));
          node.disabled = done || (!landings.includes(index) && !canPick);
          grid.append(node);
        }
      }
    };

    const finish = () => {
      done = true;
      const left = pegsLeft(pegs);
      paint();
      saveResult({ win: pegCenter(pegs), score: left, goal: 'low' });
      showResult({ heading: pegCenter(pegs) ? '中央に1本' : `残り ${left}本`, detail: `${left}本`, onAgain: restart });
    };

    const choose = (index: number) => {
      const jumps = pegJumps(pegs);
      if (picked !== null) {
        const jump = jumps.find((item) => item.from === picked && item.to === index);
        if (jump) {
          pegs = applyPeg(pegs, jump);
          picked = null;
          if (!pegJumps(pegs).length) finish();
          else paint();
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
