import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { applySura, suraBurst, suraCapture, surakartaStart, suraSteps } from './logic';

function svgEl(name: string): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

function arcArt(): SVGElement {
  const svg = svgEl('svg');
  svg.setAttribute('viewBox', '-18 -18 136 136');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'sura-arcs');
  svg.setAttribute('aria-hidden', 'true');
  const cell = (index: number): [number, number] => {
    const row = Math.floor(index / 6);
    const col = index % 6;
    return [(col + 0.5) * (100 / 6), (row + 0.5) * (100 / 6)];
  };
  const corners: Array<[number, number, number, number]> = [];
  for (let k = 1; k <= 3; k += 1) {
    corners.push([k, k * 6, -16, -16]);
    corners.push([5 - k, k * 6 + 5, 116, -16]);
    corners.push([30 + k, (5 - k) * 6, -16, 116]);
    corners.push([30 + (5 - k), (5 - k) * 6 + 5, 116, 116]);
  }
  for (const [from, to, cx, cy] of corners) {
    const [x1, y1] = cell(from);
    const [x2, y2] = cell(to);
    const path = svgEl('path');
    path.setAttribute('d', `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', '#1c1917');
    path.setAttribute('stroke-width', '2.2');
    path.setAttribute('stroke-linecap', 'round');
    svg.append(path);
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
    let board = surakartaStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const wrap = el('div', 'sura-wrap');
    const grid = el('div', 'board-grid t6');
    wrap.append(arcArt(), grid);
    root.replaceChildren(status, wrap);

    const stepsFrom = (from: number) => suraSteps(board, from);
    const targets = (from: number) => [...stepsFrom(from), ...suraCapture(board, from, seat)];

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const counts = [1, 2].map((side) => board.filter((cell) => cell === side).length);
      status.textContent = done ? '終局' : `${names[seat - 1]}の番　${counts[0]}-${counts[1]}${festival ? '　変則' : ''}`;
      const legal = picked === null ? [] : targets(picked);
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const mine = cell === seat;
        const node = button('', `sq${legal.includes(index) || (mine && (stepsFrom(index).length || suraCapture(board, index, seat).length)) ? ' legal' : ''}`, () => choose(index));
        if (cell === 1 || cell === 2) node.append(pieceVisual(cell === 1 ? 'dark' : 'light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 1 ? '先手' : cell === 2 ? '後手' : '空き');
        node.disabled = done || !human() || (!legal.includes(index) && !mine);
        grid.append(node);
      });
    };

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒がなくなりました。', onAgain: restart });
    };

    const choose = (index: number) => {
      if (picked !== null && targets(picked).includes(index)) {
        if (human()) playSound('click');
        const capturing = (board[index] ?? 0) !== 0 && board[index] !== seat;
        const mover = seat;
        board = applySura(board, picked, index);
        landAt = index;
        if (festival && capturing) {
          for (const extra of suraBurst(board, index, mover)) board[extra] = 0;
        }
        picked = null;
        const foe = seat === 1 ? 2 : 1;
        if (!board.includes(foe)) {
          finish(seat);
          return;
        }
        seat = foe;
        const any = board.some((cell, from) => cell === seat && (stepsFrom(from).length || suraCapture(board, from, seat).length));
        if (!any) {
          finish(foe);
          return;
        }
        paint();
        if (!human()) void ai();
        return;
      }
      picked = board[index] === seat ? index : null;
      paint();
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      const captures: Array<[number, number]> = [];
      const steps: Array<[number, number]> = [];
      board.forEach((cell, from) => {
        if (cell !== seat) return;
        for (const to of suraCapture(board, from, seat)) captures.push([from, to]);
        for (const to of stepsFrom(from)) steps.push([from, to]);
      });
      const pool = captures.length ? captures : steps;
      const move = pool[Math.floor(Math.random() * pool.length)];
      if (!move) return;
      await playAiBeat({
        alive,
        aim: () => grid.children.item(move[1]),
        sound: 'click',
        tone: captures.length ? 'good' : 'calm',
        act: () => {
          picked = move[0];
          choose(move[1]);
        },
      });
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
