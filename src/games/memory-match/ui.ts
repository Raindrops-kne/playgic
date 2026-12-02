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
import { dealMemory, knownPair, MEMORY_GLYPHS } from './logic';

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
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const layout = dealMemory(pairs, pairs === 8 ? 4 : 6);
    const removed = Array.from({ length: layout.symbols.length }, () => false);
    const face = removed.slice();
    const taken = [0, 0];
    const memory = new Map<number, number[]>();
    let seat = 0;
    let picks: number[] = [];
    let moves = 0;
    let busy = false;
    let done = false;
    const contest = mode === 'local' || (mode === 'ai' && !solo);
    const human = () => !contest || mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid, el('p', 'legend', '裏向きのカードが、いまめくれます。'));

    const remember = (index: number) => {
      const symbol = layout.symbols[index] ?? 0;
      const list = memory.get(symbol) ?? [];
      if (!list.includes(index)) list.push(index);
      memory.set(symbol, list);
    };

    const paint = () => {
      if (!contest) status.textContent = done ? '終局' : `${moves}手　${taken[0]}ペア`;
      else status.textContent = done ? '終局' : `${seatName(mode, seat)}の番　${seatName(mode, 0)} ${taken[0]}　${seatName(mode, 1)} ${taken[1]}`;
      grid.className = `board-grid t${layout.cols}`;
      grid.replaceChildren();
      layout.symbols.forEach((symbol, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sq tile';
        const open = face[index] || removed[index];
        cell.textContent = open ? (MEMORY_GLYPHS[symbol] ?? String(symbol + 1)) : '';
        if (!open && !done && human()) cell.classList.add('legal');
        if (removed[index]) cell.classList.add('given');
        if (picks.includes(index)) cell.classList.add('is-on');
        cell.disabled = done || busy || !human() || removed[index] || face[index];
        cell.addEventListener('click', () => void turn(index));
        grid.append(cell);
      });
      actions.replaceChildren(
        button(pairs === 8 ? '4×4' : '6×4', 'btn', () => {
          pairs = pairs === 8 ? 12 : 8;
          restart();
        }),
      );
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
        taken[seat] = (taken[seat] ?? 0) + 1;
        picks = [];
        if (removed.every(Boolean)) finish();
        return;
      }
      await sleep(520);
      if (!alive()) return;
      face[first] = false;
      face[second] = false;
      picks = [];
      if (contest) seat = seat === 0 ? 1 : 0;
    };

    const turn = async (index: number) => {
      if (!alive() || busy || done || !human() || removed[index] || face[index]) return;
      busy = true;
      face[index] = true;
      remember(index);
      picks.push(index);
      paint();
      if (picks.length === 2) await settle();
      busy = false;
      paint();
      if (alive() && !done && !human()) await ai();
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      busy = true;
      const hidden = () => layout.symbols.map((_, index) => !removed[index] && !face[index]);
      const pair = knownPair(memory, hidden());
      const closed = () => hidden().flatMap((open, index) => (open ? [index] : []));
      const first = pair?.[0] ?? closed()[Math.floor(Math.random() * closed().length)];
      if (first === undefined) {
        busy = false;
        return;
      }
      face[first] = true;
      remember(first);
      picks = [first];
      paint();
      await sleep(380);
      if (!alive()) return;
      const symbol = layout.symbols[first] ?? 0;
      const mate = (memory.get(symbol) ?? []).find((index) => index !== first && hidden()[index]);
      const rest = closed();
      const second = mate ?? rest[Math.floor(Math.random() * rest.length)];
      if (second === undefined) {
        busy = false;
        return;
      }
      face[second] = true;
      remember(second);
      picks = [first, second];
      paint();
      await settle();
      busy = false;
      paint();
      if (alive() && !done && !human()) await ai();
    };

    paint();
    refreshRecord();
    if (!human()) void ai();
    return () => {};
  }
}
