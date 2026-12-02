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
  sleep,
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
  restart();

  async function game(token: number): Promise<void> {
    let state = initialDots();
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 256 256');
    svg.setAttribute('class', 'fit-svg');
    root.replaceChildren(status, svg, el('p', 'legend', '金色の線は、いま引くとマスが閉じます。'));

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = state.over
        ? '終局'
        : `${names[state.turn - 1]}の番　${names[0]} ${state.scores[0]}　${names[1]} ${state.scores[1]}`;
      svg.replaceChildren();
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 4; col += 1) {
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
        line.setAttribute('stroke', taken ? '#1c1917' : closes ? '#a16207' : '#e7e5e4');
        line.setAttribute('stroke-width', taken ? '4' : '10');
        if (!taken && !state.over && human(state.turn)) {
          line.style.cursor = 'pointer';
          line.addEventListener('click', () => void choose(edge));
        }
        svg.append(line);
      };
      for (let row = 0; row <= 4; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          drawLine({ axis: 'h', row, col }, col * GAP, row * GAP, (col + 1) * GAP, row * GAP, state.h[row]?.[col] === true);
        }
      }
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col <= 4; col += 1) {
          drawLine({ axis: 'v', row, col }, col * GAP, row * GAP, col * GAP, (row + 1) * GAP, state.v[row]?.[col] === true);
        }
      }
      for (let row = 0; row <= 4; row += 1) {
        for (let col = 0; col <= 4; col += 1) {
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

    const choose = async (edge: Edge) => {
      const next = drawEdge(state, edge);
      if (!next) return;
      state = next;
      paint();
      if (state.over) {
        finish();
        return;
      }
      if (!human(state.turn)) {
        await sleep(220);
        if (!alive()) return;
        const edgePick = aiEdge(state);
        if (alive()) void choose(edgePick);
      }
    };

    paint();
    refreshRecord();
  }
}
