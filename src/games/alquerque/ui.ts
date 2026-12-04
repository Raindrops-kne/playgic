import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { alqBloom, alqMoves, alquerqueStart, applyAlq, type AlqMove } from './logic';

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
    let board = alquerqueStart();
    let seat: 1 | 2 = 1;
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const human = () => mode === 'local' || seat === 1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t5');
    root.replaceChildren(status, grid);

    const moves = () => (done ? [] : alqMoves(board, seat, true));

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done
        ? '終局'
        : `${names[seat - 1]}の番　${board.filter((cell) => cell === 1).length}-${board.filter((cell) => cell === 2).length}${festival ? '　変則' : ''}`;
      const legal = moves();
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const lands = picked === null ? [] : legal.filter((move) => move.from === picked).map((move) => move.path[0]!);
        const mine = cell === seat && legal.some((move) => move.from === index);
        const node = button('', `sq${lands.includes(index) || mine ? ' legal' : ''}`, () => choose(index));
        if (cell === 1 || cell === 2) node.append(pieceVisual(cell === 1 ? 'dark' : 'light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 1 ? '先手' : cell === 2 ? '後手' : '空き');
        node.disabled = done || !human() || (!lands.includes(index) && !mine);
        grid.append(node);
      });
    };

    const finish = (winner: 1 | 2) => {
      done = true;
      paint();
      saveResult({ win: winner === 1 });
      showResult({ heading: `${seatName(mode, winner - 1)}の勝ち`, detail: '相手の駒を取り切るか、行き場をなくしました。', onAgain: restart });
    };

    const choose = (index: number) => {
      const legal = moves();
      if (picked !== null) {
        const move = legal.filter((item) => item.from === picked && item.path[0] === index).sort((a, b) => b.taken.length - a.taken.length)[0];
        if (move) {
          if (human()) playSound('click');
          playMove(move);
          return;
        }
      }
      picked = legal.some((move) => move.from === index) ? index : null;
      paint();
    };

    const playMove = (move: AlqMove) => {
      board = applyAlq(board, move);
      landAt = move.path.at(-1) ?? move.from;
      if (festival && move.taken.length) board = alqBloom(board, seat);
      picked = null;
      const foe = seat === 1 ? 2 : 1;
      if (!board.includes(foe)) {
        finish(seat);
        return;
      }
      seat = foe;
      if (!alqMoves(board, seat, true).length) {
        finish(foe);
        return;
      }
      paint();
      if (!human()) void ai();
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      const legal = alqMoves(board, seat, true);
      const move = [...legal].sort((a, b) => b.taken.length - a.taken.length || b.path.length - a.path.length)[0];
      if (!move) return;
      await playAiBeat({
        alive,
        aim: () => grid.children.item(move.path[move.path.length - 1] ?? move.from),
        sound: 'click',
        tone: move.taken.length ? 'good' : 'calm',
        act: () => playMove(move),
      });
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
