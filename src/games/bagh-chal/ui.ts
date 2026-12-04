import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, session, showResult, type PlayMode,
} from '../shared/shell';
import { chipTray } from '../shared/pile';
import { applyBagh, baghStart, BAGH_GOATS, goatPlaces, goatSteps, tigerMoves } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let humanTiger = false;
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
    const quota = 5;
    let board = baghStart();
    let left = BAGH_GOATS;
    let caught = 0;
    let turn: 'goat' | 'tiger' = 'goat';
    let picked: number | null = null;
    let landAt = -1;
    let done = false;
    const humanPlays = () => mode === 'local' || (turn === 'tiger' ? humanTiger : !humanTiger);
    const status = el('p', 'status-line');
    const reserve = el('div', 'chip-bank');
    const grid = el('div', 'board-grid t5');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, reserve, grid);

    const finish = (goatWon: boolean) => {
      done = true;
      paint();
      const humanWon = mode === 'local' ? goatWon : humanTiger ? !goatWon : goatWon;
      saveResult({ win: humanWon });
      showResult({
        heading: goatWon ? '山羊の勝ち' : '虎の勝ち',
        detail: goatWon ? '虎の動きを止めました。' : `山羊を${quota}匹捕らえました。`,
        onAgain: restart,
      });
    };

    const paint = () => {
      const arrived = landAt;
      landAt = -1;
      status.textContent = done ? '終局' : `${turn === 'goat' ? '山羊' : '虎'}の番　残り ${left}　捕獲 ${caught}${festival ? '　変則' : ''}`;
      reserve.replaceChildren(chipTray('未配置', left, 'seed seed-light', 10), chipTray('捕獲', caught, 'seed seed-dark', 5));
      const places = turn === 'goat' && left > 0 ? goatPlaces(board) : [];
      const steps = turn === 'goat' && left === 0 ? goatSteps(board) : [];
      const jumps = turn === 'tiger' ? tigerMoves(board) : [];
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const can = humanPlays() && (places.includes(index) || steps.some((move) => move.to === index && move.from === picked) || jumps.some((move) => move.to === index && (picked === null ? false : move.from === picked)) || (turn === 'tiger' && cell === 2 && jumps.some((move) => move.from === index)) || (turn === 'goat' && left === 0 && cell === 1 && steps.some((move) => move.from === index)));
        const node = button('', `sq${can || index === picked ? ' legal' : ''}`, () => choose(index));
        if (cell === 2) node.append(pieceVisual('dark', { motion: index === arrived ? 'land' : undefined }));
        else if (cell === 1) node.append(pieceVisual('light', { motion: index === arrived ? 'land' : undefined }));
        node.setAttribute('aria-label', cell === 2 ? '虎' : cell === 1 ? '山羊' : '空き');
        node.disabled = done || !can;
        grid.append(node);
      });
      actions.replaceChildren();
      if (mode === 'ai') {
        actions.append(button(humanTiger ? '山羊を持つ' : '虎を持つ', 'btn', () => {
          humanTiger = !humanTiger;
          restart();
        }));
      }
    };

    const after = async () => {
      if (caught >= quota) {
        finish(false);
        return;
      }
      turn = turn === 'goat' ? 'tiger' : 'goat';
      picked = null;
      if (turn === 'tiger' && tigerMoves(board).length === 0) {
        finish(true);
        return;
      }
      if (turn === 'goat' && left === 0 && goatSteps(board).length === 0) {
        finish(false);
        return;
      }
      paint();
      if (alive() && !humanPlays()) void ai();
    };

    const choose = (index: number) => {
      if (humanPlays()) playSound('click');
      if (turn === 'goat' && left > 0) {
        board = board.slice();
        board[index] = 1;
        landAt = index;
        left -= 1;
        void after();
        return;
      }
      if (turn === 'goat') {
        if (picked === null) {
          picked = index;
          paint();
          return;
        }
        const move = goatSteps(board).find((item) => item.from === picked && item.to === index);
        if (!move) {
          picked = board[index] === 1 ? index : null;
          paint();
          return;
        }
        board = applyBagh(board, move.from, move.to);
        landAt = move.to;
        void after();
        return;
      }
      if (picked === null) {
        picked = index;
        paint();
        return;
      }
      const move = tigerMoves(board).find((item) => item.from === picked && item.to === index);
      if (!move) {
        picked = board[index] === 2 ? index : null;
        paint();
        return;
      }
      board = applyBagh(board, move.from, move.to, move.capture);
      landAt = move.to;
      if (move.capture >= 0) {
        caught += 1;
        if (festival) board[move.capture] = 2;
      }
      if (caught >= quota) {
        finish(false);
        return;
      }
      if (festival && move.capture >= 0 && tigerMoves(board).some((item) => item.from === move.to && item.capture >= 0)) {
        picked = move.to;
        paint();
        if (!humanPlays()) void ai();
        return;
      }
      void after();
    };

    const ai = async () => {
      if (!alive() || humanPlays()) return;
      let aimIndex = 0;
      if (turn === 'goat' && left > 0) aimIndex = goatPlaces(board)[0] ?? 0;
      else if (turn === 'goat') aimIndex = goatSteps(board)[0]?.to ?? 0;
      else aimIndex = tigerMoves(board)[0]?.to ?? 0;
      await playAiBeat({
        alive,
        aim: () => grid.children.item(aimIndex),
        sound: 'click',
        tone: turn === 'tiger' ? 'danger' : 'calm',
        act: () => {
      if (turn === 'goat' && left > 0) {
        const spots = goatPlaces(board);
        const threat = (index: number) => {
          const next = board.slice();
          next[index] = 1;
          return tigerMoves(next).filter((move) => move.capture >= 0).length;
        };
        spots.sort((a, b) => threat(a) - threat(b));
        choose(spots[0]!);
        return;
      }
      if (turn === 'goat') {
        const steps = goatSteps(board);
        const ranked = [...steps].sort((a, b) => tigerMoves(applyBagh(board, b.from, b.to)).filter((move) => move.capture >= 0).length - tigerMoves(applyBagh(board, a.from, a.to)).filter((move) => move.capture >= 0).length);
        const move = ranked[0];
        if (!move) return;
        picked = move.from;
        choose(move.to);
        return;
      }
      const moves = tigerMoves(board);
      const jumps = moves.filter((move) => move.capture >= 0);
      const move = (jumps.length ? jumps : moves)[0];
      if (!move) return;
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
