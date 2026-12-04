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
  sleep,
  type PlayMode,
} from '../shared/shell';
import { COLS, ROWS, aiConnect, connectLine, dropDisc, dropRow } from './logic';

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
    let board = Array<number>(COLS * ROWS).fill(0);
    let turn = 1;
    let over = false;
    let busy = false;
    let win = new Set<string>();
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 1;
    const status = el('p', 'status-line');
    const festival = readRuleset() === 'variant';
    const need = 4;
    const grid = el('div', 'c4');
    root.replaceChildren(status, grid);

    const paint = (view = board, dropKey = '') => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = over ? '終局' : `${names[turn - 1]}の番${festival ? '　変則' : ''}`;
      grid.replaceChildren();
      for (let row = 0; row < ROWS; row += 1) {
        for (let col = 0; col < COLS; col += 1) {
          const value = view[row * COLS + col] ?? 0;
          const landing = !over && !busy && dropRow(board, col) === row;
          const hole = document.createElement('button');
          hole.type = 'button';
          hole.className = 'hole';
          if (value === 1) hole.classList.add('p1');
          if (value === 2) hole.classList.add('p2');
          if (value === 1 || value === 2) {
            const disc = el('span', value === 1 ? 'piece piece-c4a' : 'piece piece-c4b');
            if (`${row},${col}` === dropKey) disc.classList.add('is-drop');
            disc.setAttribute('aria-hidden', 'true');
            hole.append(disc);
          }
          if (landing && human(turn)) hole.classList.add('legal');
          if (win.has(`${row},${col}`)) hole.classList.add('win');
          hole.disabled = !landing || !human(turn);
          hole.setAttribute('aria-label', `${col + 1}列`);
          hole.addEventListener('click', () => void choose(col));
          grid.append(hole);
        }
      }
    };

    const oppose = async () => {
      if (!alive() || over || human(turn)) return;
      const col = aiConnect(board, turn, need);
      const row = dropRow(board, col);
      await playAiBeat({
        alive,
        aim: () => (row === null ? null : grid.children.item(row * COLS + col)),
        sound: 'click',
        tone: 'calm',
        act: () => choose(col, false),
      });
    };

    const choose = async (col: number, chain = true) => {
      if (busy || over) return;
      const row = dropRow(board, col);
      if (row === null) return;
      busy = true;
      playSound('place');
      for (let cursor = 0; cursor <= row; cursor += 1) {
        const ghost = board.slice();
        ghost[cursor * COLS + col] = turn;
        paint(ghost, cursor === row ? `${cursor},${col}` : '');
        await sleep(150);
        if (!alive()) return;
      }
      const placed = dropDisc(board, col, turn);
      if (!placed) return;
      board = placed.board;
      let line = connectLine(board, placed.row, col, need);
      if (!line && festival) {
        for (const delta of [1, -1, 2, -2, 3, -3]) {
          const extraCol = (col + delta + COLS) % COLS;
          if (dropRow(board, extraCol) === null) continue;
          const extra = dropDisc(board, extraCol, turn);
          if (!extra) continue;
          board = extra.board;
          line = connectLine(board, extra.row, extraCol, need) ?? connectLine(board, placed.row, col, need);
          break;
        }
      }
      const landed = `${placed.row},${col}`;
      if (line) {
        win = new Set(line.map(([r, c]) => `${r},${c}`));
        over = true;
        busy = false;
        paint(board, landed);
        const names = [seatName(mode, 0), seatName(mode, 1)];
        saveResult({ win: turn === 1 });
        showResult({ heading: `${names[turn - 1]}の勝ち`, detail: `${need}つ並びました。`, onAgain: restart });
        return;
      }
      if (board.every((value) => value !== 0)) {
        over = true;
        busy = false;
        paint(board, landed);
        saveResult({ win: false });
        showResult({ heading: '引き分け', detail: '盤が埋まりました。', onAgain: restart });
        return;
      }
      turn = turn === 1 ? 2 : 1;
      busy = false;
      paint(board, landed);
      if (chain && !human(turn)) void oppose();
    };

    paint();
    refreshRecord();
  }
}
