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
  type PlayMode,
} from '../shared/shell';
import { chipTray } from '../shared/pile';
import {
  ADJ,
  MORRIS_POINTS,
  aiMorris,
  applyMorris,
  destinations,
  initialMorris,
  pieceCount,
  removable,
  type Morris,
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
    const festival = readRuleset() === 'variant';
    let state: Morris = initialMorris(true, festival);
    let selected: number | null = null;
    let landIndex = -1;
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const hands = el('div', 'chip-bank');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'fit-svg');
    root.replaceChildren(status, hands, svg);

    const paint = () => {
      if (!alive()) return;
      const arrived = landIndex;
      landIndex = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const phase = state.phase === 'remove' ? (state.surge ? '駒を2つ除ける' : '駒を1つ除ける') : state.phase === 'place' ? '駒を置く' : '駒を動かす';
      status.textContent = state.winner
        ? '終局'
        : `${names[state.turn - 1]}の番　${phase}　${names[0]} 手駒${state.hand[0]} 盤${pieceCount(state.board, 1)}　${names[1]} 手駒${state.hand[1]} 盤${pieceCount(state.board, 2)}${state.surge ? '　変則' : ''}`;
      hands.replaceChildren(
        chipTray(`${names[0]}の手`, state.hand[0], 'seed seed-dark', 9),
        chipTray(`${names[1]}の手`, state.hand[1], 'seed seed-light', 9),
      );
      svg.replaceChildren();
      const seen = new Set<string>();
      for (let index = 0; index < 24; index += 1) {
        for (const next of ADJ[index] ?? []) {
          const key = index < next ? `${index}-${next}` : `${next}-${index}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const [x1, y1] = MORRIS_POINTS[index] ?? [0, 0];
          const [x2, y2] = MORRIS_POINTS[next] ?? [0, 0];
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', String(x1));
          line.setAttribute('y1', String(y1));
          line.setAttribute('x2', String(x2));
          line.setAttribute('y2', String(y2));
          line.setAttribute('stroke', '#1c1917');
          line.setAttribute('stroke-width', '1.1');
          svg.append(line);
        }
      }
      const targets = new Set<number>();
      if (!state.winner && human(state.turn)) {
        if (state.phase === 'remove') removable(state).forEach((index) => targets.add(index));
        else if (state.phase === 'place') {
          state.board.forEach((cell, index) => {
            if (cell === 0) targets.add(index);
          });
        } else if (selected === null) {
          state.board.forEach((cell, index) => {
            if (cell === state.turn && destinations(state, index).length > 0) targets.add(index);
          });
        } else destinations(state, selected).forEach((index) => targets.add(index));
      }
      for (let index = 0; index < 24; index += 1) {
        const [x, y] = MORRIS_POINTS[index] ?? [0, 0];
        const piece = state.board[index] ?? 0;
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
        dot.setAttribute('r', piece ? '3.3' : '2.1');
        dot.setAttribute('fill', piece === 1 ? '#1c1917' : piece === 2 ? '#9a3412' : targets.has(index) ? '#f3e6c4' : '#fff');
        dot.dataset.index = String(index);
        if (index === arrived) dot.classList.add('is-land');
        dot.setAttribute('stroke', index === selected ? '#a16207' : '#1c1917');
        dot.setAttribute('stroke-width', targets.has(index) || index === selected ? '1.6' : '1');
        if (targets.has(index) || (state.phase === 'move' && piece === state.turn && human(state.turn))) {
          dot.style.cursor = 'pointer';
          dot.addEventListener('click', () => void click(index));
        }
        svg.append(dot);
      }
    };

    const finish = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      saveResult({ win: state.winner === 1 });
      showResult({ heading: `${names[(state.winner || 1) - 1]}の勝ち`, detail: '相手が2駒以下になるか、動けなくなりました。', onAgain: restart });
    };

    const click = async (index: number) => {
      if (state.winner || !human(state.turn)) return;
      if (state.phase === 'move' && selected === null && state.board[index] === state.turn) {
        selected = index;
        paint();
        return;
      }
      if (state.phase === 'move' && selected !== null && index === selected) {
        selected = null;
        paint();
        return;
      }
      const action = state.phase === 'place'
        ? { kind: 'place' as const, index }
        : state.phase === 'remove'
          ? { kind: 'remove' as const, index }
          : { kind: 'move' as const, index, from: selected ?? undefined };
      const next = applyMorris(state, action);
      if (!next) return;
      selected = null;
      const formed = state.phase !== 'remove' && next.phase === 'remove';
      state = next;
      landIndex = index;
      if (formed) announce('3つ並んだので、相手の駒を除けます');
      paint();
      if (state.winner) {
        finish();
        return;
      }
      await aiContinue();
    };

    const aiContinue = async () => {
      while (alive() && !state.winner && !human(state.turn)) {
        const action = aiMorris(state);
        const next = applyMorris(state, action);
        if (!next) return;
        await playAiBeat({
          alive,
          aim: () => svg.querySelector(`[data-index="${action.index}"]`),
          sound: 'click',
          tone: next.phase === 'remove' ? 'good' : 'calm',
          act: () => {
            state = next;
            landIndex = action.index;
            paint();
          },
        });
      }
      if (state.winner) finish();
    };

    paint();
    refreshRecord();
  }
}
