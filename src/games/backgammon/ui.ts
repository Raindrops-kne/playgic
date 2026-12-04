import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import {
  announce,
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  rollFace,
  saveResult,
  seatName,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  applyStep,
  chooseSequence,
  expandDice,
  initialBackgammon,
  sequences,
  winnerOf,
  type Backgammon,
  type Step,
} from './logic';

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
    let state = initialBackgammon();
    let options: Step[][] = [];
    let dice: number[] = [];
    let rolled: number[] = [];
    let from: number | null = null;
    const alive = () => life.alive(token);
    const human = () => mode === 'local' || state.turn === 0;
    const status = el('p', 'status-line');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 640 470');
    svg.setAttribute('class', 'fit-svg');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const festival = readRuleset() === 'variant';
    const copies = 4;
    root.replaceChildren(status, svg, diceRow, actions);

    const slot = (index: number) => {
      const pad = 18;
      const bar = 40;
      const half = (640 - pad * 2 - bar) / 2;
      const width = half / 6;
      let side: 'left' | 'right' = 'left';
      let visual = 0;
      let top = false;
      if (index <= 5) {
        side = 'right';
        visual = 5 - index;
      } else if (index <= 11) {
        visual = 11 - index;
      } else if (index <= 17) {
        top = true;
        visual = index - 12;
      } else {
        side = 'right';
        top = true;
        visual = index - 18;
      }
      const x = pad + (side === 'right' ? half + bar : 0) + visual * width;
      return { x, width, top };
    };

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = `${names[state.turn]}の番　上げ ${names[0]} ${state.off[0]} / ${names[1]} ${state.off[1]}　バー ${state.bar[0]}・${state.bar[1]}${festival ? '　変則' : ''}`;
      svg.replaceChildren();
      const frame = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      frame.setAttribute('x', '10');
      frame.setAttribute('y', '10');
      frame.setAttribute('width', '620');
      frame.setAttribute('height', '450');
      frame.setAttribute('fill', '#faf8f5');
      frame.setAttribute('stroke', '#1c1917');
      svg.append(frame);
      const sources = new Set(options.map((path) => path[0]?.from));
      const targets = options.filter((path) => path[0]?.from === from).map((path) => path[0]).filter((step): step is Step => !!step);
      for (let index = 0; index < 24; index += 1) {
        const place = slot(index);
        const tip = place.top ? 24 + 168 : 446 - 168;
        const base = place.top ? 24 : 446;
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', `${place.x},${base} ${place.x + place.width},${base} ${place.x + place.width / 2},${tip}`);
        const legal = (from === null && sources.has(index)) || targets.some((step) => step.to === index);
        poly.setAttribute('fill', legal ? '#f3e6c4' : index % 2 === 0 ? '#fff' : '#e7e5e4');
        poly.setAttribute('stroke', '#1c1917');
        if (legal && human() && dice.length > 0) {
          poly.style.cursor = 'pointer';
          poly.addEventListener('click', () => clickPoint(index));
        }
        svg.append(poly);
        const count = state.board[index] ?? 0;
        const total = Math.abs(count);
        for (let piece = 0; piece < Math.min(total, 5); piece += 1) {
          const checker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          const y = place.top ? base + 16 + piece * 18 : base - 16 - piece * 18;
          checker.setAttribute('cx', String(place.x + place.width / 2));
          checker.setAttribute('cy', String(y));
          checker.setAttribute('r', '8');
          checker.setAttribute('fill', count > 0 ? '#faf8f5' : '#1c1917');
          checker.setAttribute('stroke', '#1c1917');
          svg.append(checker);
        }
        if (total > 5) {
          const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          label.setAttribute('x', String(place.x + place.width / 2));
          label.setAttribute('y', String(place.top ? base + 20 : base - 12));
          label.setAttribute('text-anchor', 'middle');
          label.setAttribute('font-size', '11');
          label.setAttribute('font-weight', '700');
          label.setAttribute('fill', count > 0 ? '#1c1917' : '#fff8ea');
          label.setAttribute('stroke', count > 0 ? '#fff8ea' : '#1c1917');
          label.setAttribute('stroke-width', '0.6');
          label.setAttribute('paint-order', 'stroke');
          label.textContent = String(total);
          svg.append(label);
        }
      }
      const bar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bar.setAttribute('x', '300');
      bar.setAttribute('y', '24');
      bar.setAttribute('width', '40');
      bar.setAttribute('height', '422');
      bar.setAttribute('fill', sources.has(-1) && from === null ? '#f3e6c4' : '#fff');
      bar.setAttribute('stroke', '#1c1917');
      if (sources.has(-1) && human()) {
        bar.style.cursor = 'pointer';
        bar.addEventListener('click', () => {
          from = -1;
          paint();
        });
      }
      svg.append(bar);
      const barText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      barText.setAttribute('x', '320');
      barText.setAttribute('y', '235');
      barText.setAttribute('text-anchor', 'middle');
      barText.setAttribute('font-size', '13');
      barText.setAttribute('font-weight', '700');
      barText.setAttribute('fill', '#1c1917');
      barText.setAttribute('stroke', '#fff8ea');
      barText.setAttribute('stroke-width', '0.6');
      barText.setAttribute('paint-order', 'stroke');
      barText.textContent = `${state.bar[0]}/${state.bar[1]}`;
      svg.append(barText);
      if (targets.some((step) => step.to < 0)) {
        const off = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        off.setAttribute('x', '560');
        off.setAttribute('y', '200');
        off.setAttribute('width', '60');
        off.setAttribute('height', '36');
        off.setAttribute('fill', '#f3e6c4');
        off.setAttribute('stroke', '#1c1917');
        off.style.cursor = 'pointer';
        off.addEventListener('click', () => clickPoint(-2));
        svg.append(off);
      }
      renderDice(diceRow, rolled.length ? rolled : [1, 1], { interactive: false });
      if (rolled.length === 0) diceRow.querySelectorAll('.die').forEach((node) => node.classList.add('pending'));
      actions.replaceChildren();
      if (human() && dice.length === 0 && !winnerOf(state)) {
        actions.append(button('サイコロを振る', 'btn primary', () => void beginTurn()));
      }
    };

    const clickPoint = (index: number) => {
      if (from === null) {
        if (options.some((path) => path[0]?.from === index)) {
          from = index;
          paint();
        }
        return;
      }
      const step = options.map((path) => path[0]).find((item) => item?.from === from && item.to === index);
      if (!step) {
        from = options.some((path) => path[0]?.from === index) ? index : null;
        paint();
        return;
      }
      state = applyStep(state, step, festival);
      options = options.filter((path) => path[0]?.from === step.from && path[0]?.to === step.to && path[0]?.die === step.die).map((path) => path.slice(1));
      dice = dice.filter((value, dieIndex) => dieIndex !== dice.indexOf(step.die));
      from = null;
      const winner = winnerOf(state);
      if (winner !== null) {
        paint();
        end(winner);
        return;
      }
      if (options.length === 0 || options.every((path) => path.length === 0)) {
        options = [];
        dice = [];
        rolled = [];
        state = { ...state, turn: state.turn === 0 ? 1 : 0 };
      }
      paint();
      if (!human() && !winnerOf(state)) void beginTurn();
    };

    const end = (winner: 0 | 1) => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const gammon = state.off[winner === 0 ? 1 : 0] === 0;
      saveResult({ win: winner === 0 });
      showResult({
        heading: `${names[winner]}の勝ち`,
        detail: gammon ? '相手は1枚も上げていません。' : 'すべての駒を上げました。',
        onAgain: restart,
      });
    };

    const beginTurn = async () => {
      if (!alive() || winnerOf(state)) return;
      const roll: [number, number] = [rollFace(), rollFace()];
      const doubled = roll[0] === roll[1];
      rolled = doubled ? Array.from({ length: copies }, () => roll[0]) : [...roll];
      dice = doubled ? expandDice(roll, copies) : [roll[0], roll[1]];
      options = sequences(state, dice, festival);
      from = null;
      if (options.length === 0 || options.every((path) => path.length === 0)) {
        announce('使える目がありません');
        paint();
        await sleep(700);
        dice = [];
        options = [];
        state = { ...state, turn: state.turn === 0 ? 1 : 0 };
        paint();
        if (!human()) void beginTurn();
        return;
      }
      paint();
      if (!human()) {
        const path = chooseSequence(state, dice, festival);
        await playAiBeat({ alive, sound: 'dice', tone: 'calm', aim: () => svg });
        for (const step of path) {
          await sleep(480);
          if (!alive()) return;
          state = applyStep(state, step, festival);
          const winner = winnerOf(state);
          paint();
          if (winner !== null) {
            end(winner);
            return;
          }
        }
        dice = [];
        options = [];
        rolled = [];
        state = { ...state, turn: state.turn === 0 ? 1 : 0 };
        paint();
        if (alive() && !human() && !winnerOf(state)) void beginTurn();
      }
    };

    paint();
    refreshRecord();
  }
}
