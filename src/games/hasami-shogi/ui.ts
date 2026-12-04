import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { applyHasami, hasamiSlides, hasamiStart, hasamiWon } from './logic';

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
    const convert = readRuleset() === 'variant';
    let board = hasamiStart();
    let seat: 1 | 2 = 1;
    let caught = [0, 0];
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t9');
    root.replaceChildren(status, grid);

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `${names[seat - 1]}の番　捕獲 ${caught[0]}-${caught[1]}${convert ? '　変則' : ''}`;
      const slides = picked === null || done ? [] : hasamiSlides(board, picked);
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const mine = cell === seat && hasamiSlides(board, index).length > 0;
        const node = button('', `sq${slides.includes(index) || mine ? ' legal' : ''}`, () => choose(index));
        if (cell === 1 || cell === 2) node.append(pieceVisual(cell === 1 ? 'dark' : 'light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 1 ? '先手' : cell === 2 ? '後手' : '空き');
        node.disabled = done || !human() || (!slides.includes(index) && !mine);
        grid.append(node);
      });
    };

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: `捕獲 ${caught[0]} 対 ${caught[1]}`, onAgain: restart });
    };

    const choose = (index: number) => {
      if (picked !== null && hasamiSlides(board, picked).includes(index)) {
        if (human()) playSound('click');
        const applied = applyHasami(board, picked, index, convert);
        board = applied.board;
        caught[seat - 1] = (caught[seat - 1] ?? 0) + applied.taken.length;
        landAt = index;
        const own = board.filter((cell) => cell === seat).length;
        const foeCount = board.filter((cell) => cell === (seat === 1 ? 2 : 1)).length;
        picked = null;
        if (hasamiWon(caught[seat - 1] ?? 0, own, foeCount)) {
          finish(seat);
          return;
        }
        seat = seat === 1 ? 2 : 1;
        paint();
        if (!human()) void ai();
        return;
      }
      picked = board[index] === seat ? index : null;
      paint();
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      let best: { from: number; to: number; gain: number } | null = null;
      for (let from = 0; from < board.length; from += 1) {
        if (board[from] !== seat) continue;
        for (const to of hasamiSlides(board, from)) {
          const gain = applyHasami(board, from, to, convert).taken.length;
          if (!best || gain > best.gain) best = { from, to, gain };
        }
      }
      if (!best) return;
      const move = best;
      await playAiBeat({
        alive,
        aim: () => grid.children.item(move.to),
        sound: 'click',
        tone: move.gain > 0 ? 'good' : 'calm',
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
