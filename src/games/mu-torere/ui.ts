import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { applyMu, muBest, muMoves, muPush, muStart } from './logic';

const SPOTS: Array<[number, number]> = [
  [50, 14],
  [76, 24],
  [86, 50],
  [76, 76],
  [50, 86],
  [24, 76],
  [14, 50],
  [24, 24],
  [50, 50],
];

function svgEl(name: string): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

function ringArt(): SVGElement {
  const svg = svgEl('svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'mu-art');
  svg.setAttribute('aria-hidden', 'true');
  const rim = svgEl('circle');
  rim.setAttribute('cx', '50');
  rim.setAttribute('cy', '50');
  rim.setAttribute('r', '36');
  rim.setAttribute('fill', 'none');
  rim.setAttribute('stroke', '#1c1917');
  rim.setAttribute('stroke-width', '1.6');
  svg.append(rim);
  for (let index = 0; index < 8; index += 1) {
    const spot = SPOTS[index] ?? [50, 50];
    const line = svgEl('line');
    line.setAttribute('x1', '50');
    line.setAttribute('y1', '50');
    line.setAttribute('x2', String(spot[0]));
    line.setAttribute('y2', String(spot[1]));
    line.setAttribute('stroke', '#1c1917');
    line.setAttribute('stroke-width', '1.4');
    svg.append(line);
  }
  return svg;
}

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const festival = readRuleset() === 'variant';
    let board = muStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const ring = el('div', 'mu-board');
    ring.append(ringArt());
    root.replaceChildren(status, ring);

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒が動けなくなりました。', onAgain: restart });
    };

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `${names[seat - 1]}の番${festival ? '　変則' : ''}`;
      const moves = done ? [] : muMoves(board, seat);
      ring.querySelectorAll('button').forEach((node) => node.remove());
      SPOTS.forEach((spot, index) => {
        const cell = board[index] ?? 0;
        const land = picked !== null && moves.some((move) => move.from === picked && move.to === index);
        const mine = cell === seat && moves.some((move) => move.from === index);
        const node = button('', `mu-spot sq${index === 8 ? ' is-rosette' : ''}${land || mine ? ' legal' : ''}`, () => choose(index));
        node.dataset.cell = String(index);
        node.style.left = `${spot[0]}%`;
        node.style.top = `${spot[1]}%`;
        if (cell === 1 || cell === 2) node.append(pieceVisual(cell === 1 ? 'dark' : 'light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', index === 8 ? '中央' : cell === 1 ? '先手' : cell === 2 ? '後手' : '空き');
        node.disabled = done || !human() || (!land && !mine);
        ring.append(node);
      });
    };

    const choose = (index: number) => {
      const moves = muMoves(board, seat);
      if (picked !== null && moves.some((move) => move.from === picked && move.to === index)) {
        if (human()) playSound('click');
        const entered = index === 8;
        board = applyMu(board, picked, index);
        landAt = index;
        if (festival && entered) board = muPush(board, seat);
        picked = null;
        const again = festival && entered && muMoves(board, seat).length > 0;
        if (!again) {
          seat = seat === 1 ? 2 : 1;
          if (!muMoves(board, seat).length) {
            finish(seat === 1 ? 2 : 1);
            return;
          }
        }
        paint();
        if (!human()) void ai();
        return;
      }
      picked = moves.some((move) => move.from === index) ? index : null;
      paint();
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      const move = muBest(board, seat);
      if (!move) return;
      await playAiBeat({
        alive,
        aim: () => ring.querySelector(`[data-cell="${move.to}"]`),
        sound: 'click',
        tone: 'calm',
        act: () => {
          picked = move.from;
          choose(move.to);
        },
      });
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
