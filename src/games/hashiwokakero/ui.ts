import { playSound } from '../../components/game-ui/SoundManager';
import { ripple } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { festivalBridge, HASHI_STAGES, hashiSolved, toggleBridge, type Bridge, type Island } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stage = 0;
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
    const puzzle = HASHI_STAGES[stage] ?? HASHI_STAGES[0]!;
    const islands = puzzle.islands;
    let bridges: Bridge[] = [];
    let picked: number | null = null;
    let seconds = 0;
    let timer = 0;
    let started = false;
    let done = false;
    const rows = Math.max(...islands.map((island) => island.r)) + 1;
    const cols = Math.max(...islands.map((island) => island.c)) + 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, grid, actions);

    const used = (index: number) => bridges.reduce((sum, bridge) => sum + (bridge.a === index || bridge.b === index ? bridge.count : 0), 0);

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `${puzzle.name}　${seconds}秒${mark}`;
      grid.className = `board-grid t${cols}`;
      grid.replaceChildren();
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const index = islands.findIndex((island) => island.r === row && island.c === col);
          if (index < 0) {
            grid.append(el('span', 'sq', bridgeMark(islands, bridges, row, col)));
            continue;
          }
          const island = islands[index]!;
          const node = button(String(island.need), `sq puzzle-num${picked === index ? ' is-on' : ' legal'}${used(index) === island.need ? ' given' : ''}`, () => choose(index));
          node.disabled = done;
          grid.append(node);
        }
      }
      actions.replaceChildren();
      HASHI_STAGES.forEach((item, index) => {
        actions.append(button(item.name, index === stage ? 'btn primary' : 'btn', () => {
          stage = index;
          restart();
        }));
      });
    };

    const choose = (index: number) => {
      if (!started) {
        started = true;
        timer = window.setInterval(() => {
          if (!alive() || done) return;
          seconds += 1;
          status.textContent = `${puzzle.name}　${seconds}秒${festival ? '　変則' : ''}`;
        }, 1000);
      }
      if (picked === null || picked === index) {
        picked = picked === index ? null : index;
        paint();
        return;
      }
      const next = toggleBridge(islands, bridges, picked, index);
      if (next) {
        bridges = festival ? festivalBridge(islands, next) : next;
        ripple(grid);
      } else playSound('click');
      picked = null;
      if (hashiSolved(islands, bridges)) {
        done = true;
        window.clearInterval(timer);
        paint();
        saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
        showResult({ heading: '島がつながった', detail: `${Math.max(seconds, 1)}秒`, onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(timer);
  }
}

function bridgeMark(islands: readonly Island[], bridges: readonly Bridge[], row: number, col: number): string {
  for (const bridge of bridges) {
    const left = islands[bridge.a]!;
    const right = islands[bridge.b]!;
    if (left.r === right.r && row === left.r && col > Math.min(left.c, right.c) && col < Math.max(left.c, right.c)) {
      return bridge.count === 2 ? '═' : '─';
    }
    if (left.c === right.c && col === left.c && row > Math.min(left.r, right.r) && row < Math.max(left.r, right.r)) {
      return bridge.count === 2 ? '║' : '│';
    }
  }
  return '';
}
