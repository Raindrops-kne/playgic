import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  saveResult,
  seatName,
  session,
  showResult,
  type PlayMode,
} from '../shared/shell';
import { G_SIZE, aiGomoku, gomokuIndex, gomokuLine } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  const restart = () => {
    hideResult();
    void game(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  onRuleset(() => restart());
  restart();

  async function game(token: number): Promise<void> {
    let board = Array<number>(G_SIZE * G_SIZE).fill(0);
    let turn = 1;
    let over = false;
    let last = -1;
    let win = new Set<number>();
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const festival = readRuleset() === 'variant';
    const need = 5;
    const grid = el('div', 'gomo');
    root.replaceChildren(status, grid);

    const threats = (player: number) => {
      const found: number[] = [];
      for (let index = 0; index < board.length; index += 1) {
        if (board[index] !== 0) continue;
        const trial = board.slice();
        trial[index] = player;
        if (gomokuLine(trial, index, need)) found.push(index);
      }
      return found;
    };

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = over ? '終局' : `${names[turn - 1]}の番${festival ? '　変則' : ''}`;
      const urgent = over || !human(turn) ? [] : threats(turn === 1 ? 2 : 1);
      grid.replaceChildren();
      for (let index = 0; index < board.length; index += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell-btn';
        const value = board[index] ?? 0;
        if (value === 1) cell.classList.add('p1');
        if (value === 2) cell.classList.add('p2');
        if (value === 1 || value === 2) {
          cell.append(pieceVisual(value === 1 ? 'dark' : 'light', { glow: win.has(index), motion: index === last ? 'land' : undefined }));
        }
        if (urgent.includes(index) || win.has(index)) cell.classList.add('legal');
        if (index === last) cell.style.boxShadow = 'inset 0 0 0 2px #9a3412';
        cell.disabled = over || value !== 0 || !human(turn);
        cell.setAttribute('aria-label', `${Math.floor(index / G_SIZE) + 1}行 ${index % G_SIZE + 1}列`);
        cell.addEventListener('click', () => void place(index));
        grid.append(cell);
      }
    };

    const oppose = async () => {
      if (!alive() || over || human(turn)) return;
      const move = aiGomoku(board, turn, need);
      await playAiBeat({
        alive,
        aim: () => grid.children.item(move),
        sound: 'click',
        tone: 'calm',
        act: () => place(move, false),
      });
    };

    const place = async (index: number, chain = true) => {
      if (over || board[index] !== 0) return;
      board[index] = turn;
      last = index;
      playSound('place');
      let echo = -1;
      if (festival) {
        const col = index % G_SIZE;
        const neighbors = [index - 1, index + 1, index - G_SIZE, index + G_SIZE].filter((next) => {
          if (next < 0 || next >= board.length || board[next] !== 0) return false;
          const nextCol = next % G_SIZE;
          return Math.abs(nextCol - col) <= 1;
        });
        echo = neighbors[0] ?? -1;
        if (echo >= 0) board[echo] = turn;
      }
      const line = gomokuLine(board, index, need) ?? (echo >= 0 ? gomokuLine(board, echo, need) : null);
      if (line) {
        win = new Set(line);
        over = true;
        paint();
        const names = [seatName(mode, 0), seatName(mode, 1)];
        saveResult({ win: turn === 1 });
        showResult({ heading: `${names[turn - 1]}の勝ち`, detail: `${need}つ並びました。`, onAgain: restart });
        return;
      }
      if (board.every((value) => value !== 0)) {
        over = true;
        paint();
        saveResult({ win: false });
        showResult({ heading: '引き分け', detail: '置く場所がなくなりました。', onAgain: restart });
        return;
      }
      turn = turn === 1 ? 2 : 1;
      paint();
      if (chain && !human(turn)) void oppose();
    };

    paint();
    refreshRecord();
    if (board[gomokuIndex(7, 7)] === 0) {
      /* opening is free */
    }
  }
}
