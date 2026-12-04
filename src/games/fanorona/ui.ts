import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { applyFan, chainMoves, fanCount, fanMoves, fanoronaStart, F_COLS, withSplash, type FanMove } from './logic';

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
    let board = fanoronaStart();
    let seat: 1 | 2 = 1;
    let chain: { from: number; reverse: [number, number] } | null = null;
    let landAt = -1;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t9');
    root.replaceChildren(status, grid);

    const legal = () => {
      if (chain) return chainMoves(board, seat, chain.from, chain.reverse);
      return fanMoves(board, seat);
    };

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done
        ? '終局'
        : `${names[seat - 1]}の番　${fanCount(board, 1)}-${fanCount(board, 2)}${festival ? '　変則' : ''}`;
      const moves = done ? [] : legal();
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const move = moves.find((item) => item.to === index);
        const selected = moves.some((item) => item.from === index);
        const node = button('', `sq${move || selected ? ' legal' : ''}`, () => {
          if (!move) return;
          void act(move);
        });
        if (cell === 1 || cell === 2) node.append(pieceVisual(cell === 1 ? 'dark' : 'light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 1 ? '先手' : cell === 2 ? '後手' : '空き');
        node.disabled = done || !human() || !move;
        grid.append(node);
      });
    };

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒を取り切るか、行き場をなくしました。', onAgain: restart });
    };

    const act = async (move: FanMove) => {
      if (human()) playSound('click');
      const landed = festival ? withSplash(board, move) : move;
      board = applyFan(board, landed);
      landAt = move.to;
      const dr = Math.floor(move.to / F_COLS) - Math.floor(move.from / F_COLS);
      const dc = (move.to % F_COLS) - (move.from % F_COLS);
      const next = landed.taken.length ? chainMoves(board, seat, landed.to, [dr, dc]) : [];
      if (next.length) {
        chain = { from: move.to, reverse: [dr, dc] };
        paint();
        if (!human()) {
          const chainMove = [...next].sort((a, b) => b.taken.length - a.taken.length)[0]!;
          await playAiBeat({
            alive,
            aim: () => grid.children.item(chainMove.to),
            sound: 'click',
            tone: 'good',
            act: () => {
              void act(chainMove);
            },
          });
        }
        return;
      }
      chain = null;
      if (fanCount(board, seat === 1 ? 2 : 1) === 0) {
        finish(seat);
        return;
      }
      seat = seat === 1 ? 2 : 1;
      if (!fanMoves(board, seat).length) {
        finish(seat === 1 ? 2 : 1);
        return;
      }
      paint();
      if (alive() && !human()) {
        const moves = fanMoves(board, seat);
        const captures = moves.filter((item) => item.taken.length);
        const pool = captures.length ? captures : moves;
        const nextMove = [...pool].sort((a, b) => b.taken.length - a.taken.length)[0];
        if (!nextMove) return;
        await playAiBeat({
          alive,
          aim: () => grid.children.item(nextMove.to),
          sound: 'click',
          tone: nextMove.taken.length ? 'good' : 'calm',
          act: () => {
            void act(nextMove);
          },
        });
      }
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
