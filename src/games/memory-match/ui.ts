import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  saveResult,
  seatName,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import { dealMemory, knownPair } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let pairs = 8;
  let solo = false;
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onMode((next) => {
    mode = next;
    solo = false;
    restart();
  });
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const variant = readRuleset() === 'variant';
    const layout = dealMemory(pairs, pairs === 8 ? 4 : 6);
    const removed = Array.from({ length: layout.symbols.length }, () => false);
    const face = removed.slice();
    const taken = [0, 0];
    const memory = new Map<number, number[]>();
    let seat = 0;
    let combo = 0;
    let picks: number[] = [];
    let moves = 0;
    let busy = false;
    let done = false;
    const contest = mode === 'local' || (mode === 'ai' && !solo);
    const human = () => !contest || mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid);

    const remember = (index: number) => {
      const symbol = layout.symbols[index] ?? 0;
      const list = memory.get(symbol) ?? [];
      if (!list.includes(index)) list.push(index);
      memory.set(symbol, list);
    };

    const paint = () => {
      const mark = variant ? '　変則' : '';
      if (!contest) status.textContent = done ? `終局${mark}` : `${moves}手　${taken[0]}ペア${mark}`;
      else status.textContent = done ? `終局${mark}` : `${seatName(mode, seat)}の番　${seatName(mode, 0)} ${taken[0]}　${seatName(mode, 1)} ${taken[1]}${mark}`;
      grid.className = `board-grid t${layout.cols}`;
      grid.replaceChildren();
      layout.symbols.forEach((symbol, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sq tile';
        const open = face[index] || removed[index];
        cell.append(open ? memoryMark(symbol) : el('i', 'mem-back'));
        cell.setAttribute('aria-label', open ? `絵 ${symbol + 1}` : '裏向き');
        if ((!open || (face[index] && !picks.includes(index))) && !done && human()) cell.classList.add('legal');
        if (removed[index]) cell.classList.add('given');
        if (picks.includes(index)) cell.classList.add('is-on');
        const hinted = face[index] && !picks.includes(index);
        cell.disabled = done || busy || !human() || removed[index] || (face[index] && !hinted);
        cell.addEventListener('click', () => void turn(index));
        grid.append(cell);
      });
      actions.replaceChildren();
      actions.append(button(pairs === 8 ? '4×4' : '6×4', 'btn', () => {
        pairs = pairs === 8 ? 12 : 8;
        restart();
      }));
      if (mode === 'ai') {
        actions.append(button(solo ? '対AI' : 'ソロで手数', solo ? 'btn primary' : 'btn', () => {
          solo = !solo;
          restart();
        }));
      }
    };

    const finish = () => {
      done = true;
      paint();
      if (!contest) {
        saveResult({ win: true, score: moves, goal: 'low' });
        showResult({ heading: '全ペア', detail: `${moves}手`, onAgain: restart });
        return;
      }
      const winner = taken[0] === taken[1] ? 2 : taken[0] > taken[1] ? 0 : 1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      saveResult({ win: winner === 0 });
      showResult({
        heading: winner === 2 ? '引き分け' : `${names[winner]}の勝ち`,
        detail: `${names[0]} ${taken[0]}　${names[1]} ${taken[1]}`,
        onAgain: restart,
      });
    };

    const settle = async () => {
      const first = picks[0];
      const second = picks[1];
      if (first === undefined || second === undefined) return;
      moves += 1;
      if (layout.symbols[first] === layout.symbols[second]) {
        removed[first] = true;
        removed[second] = true;
        flash(grid, 'deal');
        taken[seat] = (taken[seat] ?? 0) + 1;
        picks = [];
        combo += 1;
        if (variant) {
          const hidden = layout.symbols.flatMap((_, card) => (!removed[card] && !face[card] ? [card] : []));
          const count = combo >= 2 ? 2 : 1;
          for (let step = 0; step < count && hidden.length > 0; step += 1) {
            const pick = hidden.splice(Math.floor(Math.random() * hidden.length), 1)[0];
            if (pick === undefined) break;
            face[pick] = true;
            remember(pick);
          }
        }
        if (removed.every(Boolean)) finish();
        return;
      }
      combo = 0;
      await sleep(820);
      if (!alive()) return;
      face[first] = false;
      face[second] = false;
      picks = [];
      if (contest) seat = seat === 0 ? 1 : 0;
    };

    const turn = async (index: number) => {
      if (!alive() || busy || done || !human() || removed[index] || (face[index] && picks.includes(index))) return;
      busy = true;
      playSound('deal');
      face[index] = true;
      remember(index);
      picks.push(index);
      paint();
      if (picks.length === 2) await settle();
      busy = false;
      paint();
      if (alive() && !done && !human()) void ai();
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      busy = true;
      const hidden = () => layout.symbols.map((_, index) => !removed[index] && !face[index]);
      const available = () => layout.symbols.map((_, index) => !removed[index]);
      const pair = knownPair(memory, variant ? available() : hidden());
      const closed = () => hidden().flatMap((open, index) => (open ? [index] : []));
      const first = pair?.[0] ?? closed()[Math.floor(Math.random() * closed().length)];
      if (first === undefined) {
        busy = false;
        return;
      }
      const symbol = layout.symbols[first] ?? 0;
      const mate = (memory.get(symbol) ?? []).find((index) => index !== first && hidden()[index]);
      await playAiBeat({
        alive,
        sound: 'deal',
        tone: mate === undefined ? 'calm' : 'good',
        aim: () => grid.children.item(first),
        act: async () => {
          face[first] = true;
          remember(first);
          picks = [first];
          paint();
          await sleep(640);
          if (!alive()) return;
          const rest = closed();
          const second = mate ?? rest[Math.floor(Math.random() * rest.length)];
          if (second === undefined) return;
          const card = grid.children.item(second);
          card?.classList.add('is-aim');
          face[second] = true;
          remember(second);
          picks = [first, second];
          paint();
          await settle();
        },
      });
      busy = false;
      paint();
      if (alive() && !done && !human()) void ai();
    };

    paint();
    refreshRecord();
    if (!human()) void ai();
    return () => {};
  }
}

function memoryMark(symbol: number): SVGSVGElement {
  const paths = [
    'M16 3l3.2 8.2L28 12l-6.6 5.4L23.4 26 16 21.2 8.6 26l2-8.6L4 12l8.8-.8z',
    'M16 5a11 11 0 1 0 .1 0z',
    'M16 4l12 22H4z',
    'M16 3l9 9-9 17-9-17z',
    'M16 27s-9-6-9-12a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 6-9 12-9 12z',
    'M8 6h16v6H8zm2 8h12l-2 12H12z',
    'M6 16c0-6 4-10 10-10s10 4 10 10-4 12-10 12S6 22 6 16z',
    'M7 7h18v18H7zm5 5v8h8v-8z',
    'M16 4c4 6 10 8 10 14a10 10 0 1 1-20 0c0-6 6-8 10-14z',
    'M6 22c4-10 16-10 20 0-6 4-14 4-20 0zM10 12h3v4h-3zm9 0h3v4h-3z',
    'M8 20V8l8 6 8-6v12',
    'M7 24l5-16h3l2 8 2-8h3l5 16h-3l-3-10-2 8h-2l-2-8-3 10z',
  ];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('class', 'mem-mark');
  svg.setAttribute('aria-hidden', 'true');
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  shape.setAttribute('d', paths[symbol] ?? paths[0]!);
  shape.setAttribute('fill', symbol % 2 === 0 ? '#1c1917' : '#9a3412');
  svg.append(shape);
  return svg;
}
