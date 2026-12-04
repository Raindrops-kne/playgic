import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, session, showResult, type PlayMode,
} from '../shared/shell';
import { applyKona, jumpsFor, konaneAdjacent, konaneStart, type KonaJump } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let humanWhite = false;
  let size: 6 | 8 = 6;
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
    const long = readRuleset() === 'variant';
    let board = konaneStart(size);
    let phase: 'black' | 'white' | 'play' = 'black';
    let opened: number | null = null;
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const playingHuman = () => {
      if (mode === 'local') return true;
      if (phase === 'black') return !humanWhite;
      if (phase === 'white') return humanWhite;
      return seat === 2 ? humanWhite : !humanWhite;
    };
    const status = el('p', 'status-line');
    const grid = el('div', `board-grid t${size}`);
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid);

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      const humanWon = mode === 'local' ? winner === 1 : humanWhite ? winner === 2 : winner === 1;
      saveResult({ win: humanWon });
      showResult({ heading: winner === 1 ? '黒の勝ち' : '白の勝ち', detail: '相手が飛べなくなりました。', onAgain: restart });
    };

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      status.textContent = done
        ? '終局'
        : `${phase === 'play' ? `${seat === 1 ? '黒' : '白'}の番` : `${phase === 'black' ? '黒' : '白'}が1つ除く`}${long ? '　変則' : ''}`;
      const jumps = phase === 'play' && !done ? jumpsFor(board, size, seat, long) : [];
      grid.className = `board-grid t${size}`;
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const landings = picked === null ? [] : jumps.filter((jump) => jump.from === picked).map((jump) => jump.to);
        const mine = cell === seat && jumps.some((jump) => jump.from === index);
        const removable = (phase === 'black' && cell === 1) || (phase === 'white' && cell === 2 && opened !== null && konaneAdjacent(size, opened, index));
        const node = button('', `sq${landings.includes(index) || mine || removable ? ' legal' : ''}`, () => choose(index));
        if (cell === 1 || cell === 2) node.append(pieceVisual(cell === 1 ? 'dark' : 'light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 1 ? '黒' : cell === 2 ? '白' : '空き');
        node.disabled = done || !playingHuman() || (!landings.includes(index) && !mine && !removable);
        grid.append(node);
      });
      actions.replaceChildren(
        button(size === 6 ? '8×8' : '6×6', 'btn', () => {
          size = size === 6 ? 8 : 6;
          restart();
        }),
      );
      if (mode === 'ai') actions.append(button(humanWhite ? '黒を持つ' : '白を持つ', 'btn', () => {
        humanWhite = !humanWhite;
        restart();
      }));
    };

    const pass = () => {
      seat = seat === 1 ? 2 : 1;
      picked = null;
      if (!jumpsFor(board, size, seat, long).length) {
        finish(seat === 1 ? 2 : 1);
        return;
      }
      paint();
      if (!playingHuman()) void ai();
    };

    const choose = (index: number) => {
      if (playingHuman()) playSound('click');
      if (phase === 'black') {
        board = board.slice();
        board[index] = 0;
        landAt = index;
        opened = index;
        phase = 'white';
        seat = 2;
        paint();
        if (!playingHuman()) void ai();
        return;
      }
      if (phase === 'white') {
        board = board.slice();
        board[index] = 0;
        landAt = index;
        phase = 'play';
        seat = 1;
        paint();
        if (!playingHuman()) void ai();
        return;
      }
      const jumps = jumpsFor(board, size, seat, long);
      if (picked !== null) {
        const jump = jumps.find((item) => item.from === picked && item.to === index);
        if (jump) {
          board = applyKona(board, jump);
          landAt = index;
          pass();
          return;
        }
      }
      picked = jumps.some((jump) => jump.from === index) ? index : null;
      paint();
    };

    const ai = async () => {
      if (!alive() || done || playingHuman()) return;
      let target = 0;
      let tone: 'good' | 'calm' = 'calm';
      const play = () => {
        if (phase === 'black') {
          const stones = board.flatMap((cell, index) => (cell === 1 ? [index] : []));
          target = stones[Math.floor(stones.length / 2)] ?? 0;
          choose(target);
          return;
        }
        if (phase === 'white' && opened !== null) {
          const stones = board.flatMap((cell, index) => (cell === 2 && konaneAdjacent(size, opened!, index) ? [index] : []));
          target = stones[0] ?? 0;
          choose(target);
          return;
        }
        const jumps = jumpsFor(board, size, seat, long);
        const jump = [...jumps].sort((a, b) => b.taken.length - a.taken.length)[0] as KonaJump | undefined;
        if (!jump) return;
        target = jump.to;
        tone = jump.taken.length > 1 ? 'good' : 'calm';
        picked = jump.from;
        choose(jump.to);
      };
      if (phase === 'black') {
        const stones = board.flatMap((cell, index) => (cell === 1 ? [index] : []));
        target = stones[Math.floor(stones.length / 2)] ?? 0;
      } else if (phase === 'white' && opened !== null) {
        const stones = board.flatMap((cell, index) => (cell === 2 && konaneAdjacent(size, opened!, index) ? [index] : []));
        target = stones[0] ?? 0;
      } else {
        const jumps = jumpsFor(board, size, seat, long);
        const jump = [...jumps].sort((a, b) => b.taken.length - a.taken.length)[0] as KonaJump | undefined;
        if (!jump) return;
        target = jump.to;
        tone = jump.taken.length > 1 ? 'good' : 'calm';
      }
      await playAiBeat({
        alive,
        aim: () => grid.children.item(target),
        sound: 'click',
        tone,
        act: play,
      });
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
