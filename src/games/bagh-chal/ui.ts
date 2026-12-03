import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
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
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let board = baghStart();
    let left = BAGH_GOATS;
    let caught = 0;
    let turn: 'goat' | 'tiger' = 'goat';
    let picked: number | null = null;
    let done = false;
    const humanPlays = () => mode === 'local' || (turn === 'tiger' ? humanTiger : !humanTiger);
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t5');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, actions, grid, el('p', 'legend', '山羊は20匹を置き、その後1マス。虎は山羊を飛び越えて5匹取れば勝ち。'));

    const finish = (goatWon: boolean) => {
      done = true;
      paint();
      const humanWon = mode === 'local' ? goatWon : humanTiger ? !goatWon : goatWon;
      saveResult({ win: humanWon });
      showResult({ heading: goatWon ? '山羊の勝ち' : '虎の勝ち', detail: goatWon ? '虎の動きを止めました。' : '山羊を5匹捕らえました。', onAgain: restart });
    };

    const paint = () => {
      status.textContent = done ? '終局' : `${turn === 'goat' ? '山羊' : '虎'}の番　残り ${left}　捕獲 ${caught}`;
      const places = turn === 'goat' && left > 0 ? goatPlaces(board) : [];
      const steps = turn === 'goat' && left === 0 ? goatSteps(board) : [];
      const jumps = turn === 'tiger' ? tigerMoves(board) : [];
      grid.replaceChildren();
      board.forEach((cell, index) => {
        const can = humanPlays() && (places.includes(index) || steps.some((move) => move.to === index && move.from === picked) || jumps.some((move) => move.to === index && (picked === null ? false : move.from === picked)) || (turn === 'tiger' && cell === 2 && jumps.some((move) => move.from === index)) || (turn === 'goat' && left === 0 && cell === 1 && steps.some((move) => move.from === index)));
        const node = button(cell === 2 ? '虎' : cell === 1 ? '羊' : '', `sq${cell === 2 ? ' fill' : ''}${can || index === picked ? ' legal' : ''}`, () => choose(index));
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
      if (caught >= 5) {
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
      if (alive() && !humanPlays()) {
        await sleep(240);
        if (alive()) ai();
      }
    };

    const choose = (index: number) => {
      if (turn === 'goat' && left > 0) {
        board = board.slice();
        board[index] = 1;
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
      if (move.capture >= 0) caught += 1;
      void after();
    };

    const ai = () => {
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
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
