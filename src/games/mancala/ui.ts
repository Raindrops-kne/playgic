import { spark } from '../../components/game-ui/fx';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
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
import { countBadge } from '../shared/pile';
import { aiPit, initialMancala, legalPits, sow, STORE, type Mancala } from './logic';

const GEMS = ['amber', 'jade', 'lapis', 'ruby', 'amethyst'] as const;
const STEP = 460;
const SKIP = 380;
const SPOTS: Array<[number, number]> = [
  [50, 70],
  [32, 60],
  [68, 58],
  [48, 46],
  [24, 46],
  [74, 42],
  [40, 32],
  [62, 30],
  [18, 68],
  [82, 64],
  [34, 80],
  [66, 78],
  [50, 18],
  [16, 30],
  [84, 28],
  [50, 88],
];

type Marks = { hot?: number; skip?: number; extra?: number; capture?: number[] };

function gemPile(count: number, pitIndex: number, store: boolean): HTMLElement {
  const well = el('span', store ? 'gem-well is-store' : 'gem-well');
  well.setAttribute('aria-hidden', 'true');
  const cap = store ? 16 : 10;
  const shown = Math.min(Math.max(count, 0), cap);
  for (let index = 0; index < shown; index += 1) {
    const gem = el('i', 'gem');
    const spot = SPOTS[index] ?? SPOTS[0];
    const nudge = ((pitIndex * 5 + index * 3) % 5) - 2;
    gem.dataset.gem = GEMS[(pitIndex + index) % GEMS.length] ?? 'amber';
    gem.style.left = `${(spot?.[0] ?? 50) + nudge}%`;
    gem.style.top = `${spot?.[1] ?? 50}%`;
    well.append(gem);
  }
  return well;
}

function skippedStore(from: number, turn: 0 | 1): number | null {
  const skip = turn === 0 ? STORE[1] : STORE[0];
  return (from + 1) % 14 === skip ? skip : null;
}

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
  onRuleset(() => restart());
  restart();

  async function game(token: number): Promise<void> {
    const variant = readRuleset() === 'variant';
    let state = initialMancala(variant ? 5 : 4);
    let busy = false;
    const alive = () => life.alive(token);
    const human = (player: 0 | 1) => mode === 'local' || player === 0;
    const status = el('p', 'status-line');
    const board = el('div', 'mancala');
    root.replaceChildren(status, board);

    const paint = (pits = state.pits, marks: Marks = {}) => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = state.over
        ? '終局'
        : `${names[state.turn]}の番　${names[0]} ${pits[STORE[0]]}　${names[1]} ${pits[STORE[1]]}${variant ? '　変則' : ''}`;
      const legal = new Set(busy || state.over ? [] : legalPits(state));
      board.replaceChildren();
      const lanes = el('div', 'lanes');
      const top = el('div', 'pits');
      for (const index of [12, 11, 10, 9, 8, 7]) top.append(pitButton(index, pits, legal.has(index), marks));
      const bottom = el('div', 'pits');
      for (let index = 0; index < 6; index += 1) bottom.append(pitButton(index, pits, legal.has(index), marks));
      lanes.append(top, bottom);
      board.append(pitButton(STORE[1], pits, false, marks), lanes, pitButton(STORE[0], pits, false, marks));
    };

    const pitButton = (index: number, pits: number[], legal: boolean, marks: Marks) => {
      const node = document.createElement('button');
      node.type = 'button';
      node.dataset.pit = String(index);
      const count = pits[index] ?? 0;
      const store = index === STORE[0] || index === STORE[1];
      node.className = store ? 'store' : 'pit';
      if (legal) node.classList.add('legal');
      if (index === marks.hot) node.classList.add('is-drop');
      if (index === marks.skip) node.classList.add('is-skip');
      if (index === marks.extra) node.classList.add('is-extra');
      if (marks.capture?.includes(index)) node.classList.add('is-capture');
      node.replaceChildren(gemPile(count, index, store), countBadge(count));
      if (index === marks.skip) node.append(el('span', 'sow-flag', '飛ばす'));
      if (index === marks.extra) node.append(el('span', 'sow-flag is-extra', 'もう一手'));
      node.setAttribute('aria-label', `${count}個`);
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

    const oppose = async () => {
      while (alive() && !state.over && !human(state.turn)) {
        const pit = aiPit(state, 6, variant);
        await playAiBeat({
          alive,
          aim: () => board.querySelector(`[data-pit="${pit}"]`),
          sound: 'click',
          tone: 'calm',
          act: () => choose(pit, false),
        });
      }
    };

    const choose = async (index: number, chain = true) => {
      if (busy || state.over) return;
      const turn = state.turn;
      const result = sow(state, index, variant);
      if (!result) return;
      busy = true;
      const pits = state.pits.slice();
      pits[index] = 0;
      let prev = index;
      paint(pits, { hot: index });
      await sleep(340);
      for (const cursor of result.path) {
        if (!alive()) return;
        const skip = skippedStore(prev, turn);
        if (skip !== null) {
          paint(pits, { skip });
          await sleep(SKIP);
          if (!alive()) return;
        }
        pits[cursor] = (pits[cursor] ?? 0) + 1;
        const last = cursor === result.path[result.path.length - 1];
        paint(pits, { hot: cursor, extra: last && result.extra ? STORE[turn] : undefined });
        playSound('place');
        await sleep(STEP);
        prev = cursor;
      }
      if (!alive()) return;
      if (result.captured) {
        const land = result.path[result.path.length - 1] ?? index;
        paint(pits, { capture: [land, 12 - land] });
        spark(board.querySelector('.is-capture'));
        await sleep(560);
        if (!alive()) return;
      }
      state = result.state;
      busy = false;
      if (result.captured) announce('向かいの石を取りました');
      if (result.extra) announce('ゴールに入ったので、もう一手');
      paint(state.pits, result.extra ? { extra: STORE[turn] } : {});
      if (state.over) {
        finish();
        return;
      }
      if (chain && !human(state.turn)) void oppose();
    };

    paint();
    refreshRecord();
  }
}
