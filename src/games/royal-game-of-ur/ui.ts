import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { applyUr, rollUrCoins, scoreUr, urFinished, urMoves, urStart, UR_ROSETTE, type UrMove, type UrState } from './logic';

const SPOT: Array<number | null> = [
  3, 2, 1, 0, null, null, 12, 13,
  11, 10, 9, 8, 7, 6, 5, 4,
  3, 2, 1, 0, null, null, 12, 13,
];

function svgEl(name: string): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

function rosette(): SVGElement {
  const svg = svgEl('svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'rosette');
  svg.setAttribute('aria-hidden', 'true');
  const star = svgEl('polygon');
  star.setAttribute('points', '12,1.5 14.6,8.4 22,8.6 16.2,13.2 18.4,20.6 12,16.6 5.6,20.6 7.8,13.2 2,8.6 9.4,8.4');
  star.setAttribute('fill', '#e7c56a');
  star.setAttribute('stroke', '#1c1917');
  star.setAttribute('stroke-width', '1.2');
  svg.append(star);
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
    const variant = readRuleset() === 'variant';
    const pieceCount = 7;
    let state: UrState = urStart(pieceCount);
    let seat: 0 | 1 = 0;
    let roll: number | null = null;
    let coins = [0, 0, 0, 0];
    let landPath = -1;
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const bench = el('div', 'dice-row');
    const coinsRow = el('div', 'dice-row');
    const grid = el('div', 'board-grid t8');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, coinsRow, bench, grid, actions);

    const ownerAt = (visualRow: number, path: number): { seat: 0 | 1; piece: number } | null => {
      const who: 0 | 1 | null = visualRow === 0 ? 1 : visualRow === 2 ? 0 : null;
      if (who !== null) {
        const piece = state.pieces[who].indexOf(path);
        return piece >= 0 ? { seat: who, piece } : null;
      }
      for (const side of [0, 1] as const) {
        const piece = state.pieces[side].indexOf(path);
        if (piece >= 0) return { seat: side, piece };
      }
      return null;
    };

    const paintCoins = () => {
      coinsRow.replaceChildren();
      coins.forEach((face) => {
        const coin = el('span', face ? 'ur-coin is-up' : 'ur-coin');
        coin.setAttribute('aria-hidden', 'true');
        coinsRow.append(coin);
      });
    };

    const paint = () => {
      const arrived = landPath;
      landPath = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const off = [0, 1].map((side) => state.pieces[side as 0 | 1].filter((pos) => pos === 14).length);
      status.textContent = done
        ? '終局'
        : `${names[seat]}の番　${roll === null ? '未振り' : `${roll}歩`}　上がり ${off[0]}-${off[1]}${variant ? '　変則' : ''}`;
      const moves = roll ? urMoves(state, seat, roll) : [];
      paintCoins();
      bench.replaceChildren();
      state.pieces[seat].forEach((pos, piece) => {
        if (pos >= 0) return;
        const move = moves.find((item) => item.piece === piece);
        const node = button('', `die${move ? ' legal' : ''}`, () => {
          if (move) void act(move);
        });
        node.append(pieceVisual(seat === 0 ? 'dark' : 'light'));
        node.setAttribute('aria-label', seat === 0 ? '先手の駒' : '後手の駒');
        node.disabled = !move || !human();
        bench.append(node);
      });
      grid.replaceChildren();
      SPOT.forEach((path, index) => {
        const visualRow = Math.floor(index / 8);
        if (path === null) {
          grid.append(el('span', 'sq'));
          return;
        }
        const who = ownerAt(visualRow, path);
        const move = who && who.seat === seat ? moves.find((item) => item.piece === who.piece) : undefined;
        const node = button('', `sq${UR_ROSETTE.has(path) ? ' is-rosette' : ''}${move ? ' legal' : ''}`, () => {
          if (move) void act(move);
        });
        if (UR_ROSETTE.has(path)) node.append(rosette());
        if (who) node.append(pieceVisual(who.seat === 0 ? 'dark' : 'light', { motion: path === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', who ? (who.seat === 0 ? '先手の駒' : '後手の駒') : 'マス');
        node.disabled = !move || !human();
        grid.append(node);
      });
      actions.replaceChildren();
      if (!done && human() && roll === null) {
        actions.append(button('振る', 'btn primary', () => {
          playSound('dice');
          void throwDice();
        }));
      }
    };

    const end = (winner: 0 | 1) => {
      done = true;
      paint();
      saveResult({ win: winner === 0 });
      showResult({ heading: `${seatName(mode, winner)}の勝ち`, detail: `${pieceCount}駒すべて上がりました。`, onAgain: restart });
    };

    const pass = () => {
      seat = seat === 0 ? 1 : 0;
      roll = null;
      paint();
    };

    const act = async (move: UrMove) => {
      if (done || roll === null) return;
      if (human()) playSound('click');
      const applied = applyUr(state, seat, move, variant);
      state = applied.state;
      landPath = move.to;
      if (urFinished(state, seat)) {
        end(seat);
        return;
      }
      if (!applied.again) seat = seat === 0 ? 1 : 0;
      roll = null;
      paint();
      if (alive() && !human()) void throwDice();
    };

    const throwDice = async () => {
      const reveal = () => {
        coins = rollUrCoins();
        const faces = coins.reduce((sum, face) => sum + face, 0);
        roll = faces + (variant ? 1 : 0);
      };
      if (!human()) {
        await playAiBeat({ alive, sound: 'dice', tone: 'calm', aim: () => coinsRow, act: reveal });
      } else reveal();
      if (!alive() || done) return;
      paint();
      const moves = roll ? urMoves(state, seat, roll) : [];
      if (!moves.length) {
        paint();
        pass();
        if (alive() && !human()) void throwDice();
        return;
      }
      if (!human()) {
        const ranked = [...moves].sort((a, b) => scoreUr(state, seat, b) - scoreUr(state, seat, a));
        const move = ranked[0];
        if (!move) return;
        const target = [...grid.children].find((node) => node.classList.contains('legal')) ?? grid;
        await playAiBeat({
          alive,
          sound: 'click',
          tone: 'calm',
          aim: () => target,
          act: () => {
            void act(move);
          },
        });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
