import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  saveResult,
  seatName,
  session,
  showResult,
  type PlayMode,
} from '../shared/shell';
import { aiEdge, completesNow, dotsWinner, drawEdge, initialDots, type Edge } from './logic';

const GAP = 64;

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
    const festival = readRuleset() === 'variant';
    const size = 4;
    let state = initialDots(size);
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${size * GAP} ${size * GAP}`);
    svg.setAttribute('class', 'fit-svg');
    root.replaceChildren(status, svg);

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = state.over
        ? '終局'
        : `${names[state.turn - 1]}の番　${names[0]} ${state.scores[0]}　${names[1]} ${state.scores[1]}${festival ? '　変則' : ''}`;
      svg.replaceChildren();
      for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          const owner = state.owner[row]?.[col] ?? 0;
          if (!owner) continue;
          const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x', String(col * GAP + 8));
          rect.setAttribute('y', String(row * GAP + 8));
          rect.setAttribute('width', String(GAP - 16));
          rect.setAttribute('height', String(GAP - 16));
          rect.setAttribute('fill', owner === 1 ? '#1c1917' : '#9a3412');
          rect.setAttribute('opacity', '0.85');
          svg.append(rect);
        }
      }
      const drawLine = (edge: Edge, x1: number, y1: number, x2: number, y2: number, taken: boolean) => {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', String(x1));
        line.setAttribute('y1', String(y1));
        line.setAttribute('x2', String(x2));
        line.setAttribute('y2', String(y2));
        line.setAttribute('stroke-linecap', 'round');
        const closes = !taken && completesNow(state, edge);
        line.setAttribute('stroke', taken ? '#1c1917' : closes ? '#a16207' : '#78716c');
        line.dataset.edge = `${edge.axis}-${edge.row}-${edge.col}`;
        line.setAttribute('stroke-width', taken ? '4' : '10');
        if (!taken && !state.over && human(state.turn)) {
          line.style.cursor = 'pointer';
          line.addEventListener('click', () => void choose(edge));
        }
        svg.append(line);
      };
      for (let row = 0; row <= size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          drawLine({ axis: 'h', row, col }, col * GAP, row * GAP, (col + 1) * GAP, row * GAP, state.h[row]?.[col] === true);
        }
      }
      for (let row = 0; row < size; row += 1) {
        for (let col = 0; col <= size; col += 1) {
          drawLine({ axis: 'v', row, col }, col * GAP, row * GAP, col * GAP, (row + 1) * GAP, state.v[row]?.[col] === true);
        }
      }
      for (let row = 0; row <= size; row += 1) {
        for (let col = 0; col <= size; col += 1) {
          const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dot.setAttribute('cx', String(col * GAP));
          dot.setAttribute('cy', String(row * GAP));
          dot.setAttribute('r', '4');
          dot.setAttribute('fill', '#1c1917');
          svg.append(dot);
        }
      }
    };

    const finish = () => {
      const winner = dotsWinner(state);
      const names = [seatName(mode, 0), seatName(mode, 1)];
      saveResult({ win: winner === 1, score: state.scores[0], goal: 'high' });
      showResult({
        heading: winner === 0 ? '引き分け' : `${names[winner - 1]}の勝ち`,
        detail: `${names[0]} ${state.scores[0]}マス、${names[1]} ${state.scores[1]}マス`,
        onAgain: restart,
      });
    };

    const oppose = async () => {
      if (!alive() || state.over || human(state.turn)) return;
      const edgePick = aiEdge(state, festival);
      await playAiBeat({
        alive,
        aim: () => svg.querySelector(`[data-edge="${edgePick.axis}-${edgePick.row}-${edgePick.col}"]`),
        sound: 'click',
        tone: completesNow(state, edgePick) ? 'good' : 'calm',
        act: () => choose(edgePick, false),
      });
      if (alive() && !state.over && !human(state.turn)) void oppose();
    };

    const choose = (edge: Edge, chain = true) => {
      const next = drawEdge(state, edge, festival);
      if (!next) return;
      state = next;
      paint();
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
