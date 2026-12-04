import { pieceVisual, type PieceTone } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, session, showResult, type PlayMode,
} from '../shared/shell';
import { applyHnef, hMoves, hnefataflStart, H_CORNERS, H_THRONE } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let humanSide: 1 | 2 = 1;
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
    const pulse = readRuleset() === 'variant';
    let board = hnefataflStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const human = () => mode === 'local' || seat === humanSide;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t9');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid);

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      const humanWon = mode === 'local' ? winner === 1 : winner === humanSide;
      saveResult({ win: humanWon });
      showResult({
        heading: winner === 2 ? '護衛の勝ち' : '包囲の勝ち',
        detail: winner === 2 ? '王が隅へ出ました。' : '王を捕らえました。',
        onAgain: restart,
      });
    };

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      status.textContent = done ? '終局' : `${seat === 1 ? '包囲' : '護衛'}の番${pulse ? '　変則' : ''}`;
      const moves = done ? [] : hMoves(board, seat);
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const targets = picked === null ? [] : moves.filter((move) => move.from === picked).map((move) => move.to);
        const mine = (cell === 1 && seat === 1) || ((cell === 2 || cell === 3) && seat === 2);
        const node = button('', `sq${cell === 3 ? ' is-on' : ''}${H_CORNERS.has(index) || index === H_THRONE ? ' is-rosette' : ''}${targets.includes(index) || (mine && moves.some((move) => move.from === index)) ? ' legal' : ''}`, () => choose(index));
        const tone: PieceTone | null = cell === 3 ? 'gold' : cell === 2 ? 'light' : cell === 1 ? 'dark' : null;
        if (tone) node.append(pieceVisual(tone, { glow: cell === 3, motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 3 ? '王' : cell === 2 ? '護衛' : cell === 1 ? '包囲' : '空き');
        node.disabled = done || !human() || (!targets.includes(index) && !(mine && moves.some((move) => move.from === index)));
        grid.append(node);
      });
      actions.replaceChildren();
      if (mode === 'ai') actions.append(button(humanSide === 1 ? '護衛を持つ' : '包囲を持つ', 'btn', () => {
        humanSide = humanSide === 1 ? 2 : 1;
        restart();
      }));
    };

    const choose = (index: number) => {
      const moves = hMoves(board, seat);
      if (picked !== null && moves.some((move) => move.from === picked && move.to === index)) {
        if (human()) playSound('click');
        const applied = applyHnef(board, picked, index, false, pulse);
        board = applied.board;
        landAt = index;
        picked = null;
        if (applied.winner) {
          finish(applied.winner);
          return;
        }
        seat = seat === 1 ? 2 : 1;
        if (!hMoves(board, seat).length) {
          finish(seat === 1 ? 2 : 1);
          return;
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
      const moves = hMoves(board, seat);
      const king = board.indexOf(3);
      const ranked = [...moves].sort((a, b) => score(board, b, king, pulse) - score(board, a, king, pulse));
      const move = ranked[0];
      if (!move) return;
      await playAiBeat({
        alive,
        aim: () => grid.children.item(move.to),
        sound: 'click',
        tone: 'calm',
        act: () => {
          choose(move.from);
          choose(move.to);
        },
      });
    };

    paint();
    if (!human()) void ai();
    refreshRecord();
    return () => {};
  }
}

function score(board: readonly number[], move: { from: number; to: number }, king: number, pulse = false): number {
  const piece = board[move.from] ?? 0;
  const applied = applyHnef(board, move.from, move.to, false, pulse);
  if (applied.winner === 2) return piece === 1 ? -100 : 100;
  if (applied.winner === 1) return piece === 1 ? 100 : -100;
  const nextKing = applied.board.indexOf(3);
  const corners = [0, 8, 72, 80];
  const distance = Math.min(...corners.map((corner) => Math.abs(Math.floor(nextKing / 9) - Math.floor(corner / 9)) + Math.abs((nextKing % 9) - (corner % 9))));
  if (piece === 3) return 40 - distance;
  if (piece === 2) return 20 - Math.abs(Math.floor(move.to / 9) - Math.floor(king / 9)) - Math.abs((move.to % 9) - (king % 9));
  return 10 - Math.abs(Math.floor(move.to / 9) - Math.floor(king / 9)) - Math.abs((move.to % 9) - (king % 9));
}
