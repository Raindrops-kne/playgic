import {
  announce,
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
import { aiPit, initialMancala, legalPits, sow, STORE, type Mancala } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  const restart = () => {
    hideResult();
    void game(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  restart();

  async function game(token: number): Promise<void> {
    let state = initialMancala();
    let busy = false;
    const alive = () => life.alive(token);
    const human = (player: 0 | 1) => mode === 'local' || player === 0;
    const status = el('p', 'status-line');
    const board = el('div', 'mancala');
    root.replaceChildren(status, board, el('p', 'legend', '金色のポケットが、いままける石です。'));

    const paint = (pits = state.pits, hot = -1) => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = state.over
        ? '終局'
        : `${names[state.turn]}の番　${names[0]} ${pits[STORE[0]]}　${names[1]} ${pits[STORE[1]]}`;
      const legal = new Set(busy ? [] : legalPits(state));
      board.replaceChildren();
      const left = pitButton(STORE[1], pits, false, hot);
      const lanes = el('div', 'lanes');
      const top = el('div', 'pits');
      for (const index of [12, 11, 10, 9, 8, 7]) top.append(pitButton(index, pits, legal.has(index), hot));
      const bottom = el('div', 'pits');
      for (let index = 0; index < 6; index += 1) bottom.append(pitButton(index, pits, legal.has(index), hot));
      lanes.append(top, bottom);
      board.append(left, lanes, pitButton(STORE[0], pits, false, hot));
    };

    const pitButton = (index: number, pits: number[], legal: boolean, hot: number) => {
      const node = document.createElement('button');
      node.type = 'button';
      node.className = index === STORE[0] || index === STORE[1] ? 'store' : 'pit';
      if (legal) node.classList.add('legal');
      if (index === hot) node.classList.add('is-on');
      node.textContent = String(pits[index] ?? 0);
      node.disabled = !legal;
      node.addEventListener('click', () => void choose(index));
      return node;
    };

    const finish = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const mine = state.pits[STORE[0]] ?? 0;
      const theirs = state.pits[STORE[1]] ?? 0;
      const heading = state.winner === 2 ? '引き分け' : `${names[state.winner]}の勝ち`;
      saveResult({ win: state.winner === 0, score: mine, goal: 'high' });
      showResult({ heading, detail: `${names[0]} ${mine}　${names[1]} ${theirs}`, onAgain: restart });
    };

    const choose = async (index: number) => {
      if (busy || state.over) return;
      const before = state.pits.slice();
      const result = sow(state, index);
      if (!result) return;
      busy = true;
      const pits = before.slice();
      pits[index] = 0;
      paint(pits, index);
      for (const cursor of result.path) {
        if (!alive()) return;
        pits[cursor] = (pits[cursor] ?? 0) + 1;
        paint(pits, cursor);
        await sleep(90);
      }
      state = result.state;
      busy = false;
      if (!alive()) return;
      if (result.captured) announce('向かいの石を取りました');
      if (result.extra) announce('ゴールに入ったので、もう一手');
      paint();
      if (state.over) {
        finish();
        return;
      }
      if (!human(state.turn)) void choose(aiPit(state));
    };

    paint();
    refreshRecord();
  }
}
