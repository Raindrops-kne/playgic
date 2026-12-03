import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  announce,
  button,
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
import { festivalBuddy, hexIndex, hexMove, hexSwapWorthy, hexWinner } from './logic';

function hexPoints(cx: number, cy: number, radius: number): string {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 180) * (60 * index - 30);
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`;
  }).join(' ');
}

function pixel(q: number, r: number): [number, number] {
  const radius = 18;
  return [radius * Math.sqrt(3) * (q + r / 2) + 28, radius * 1.5 * r + 28];
}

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
    const festival = readRuleset() === 'variant';
    const size = 9;
    let board = Array<number>(size * size).fill(0);
    let turn = 1;
    let owner = [0, 0, 1];
    let over = false;
    let moves = 0;
    let offerSwap = false;
    const alive = () => life.alive(token);
    const human = (color: number) => mode === 'local' || owner[color] === 0;
    const status = el('p', 'status-line');
    const actions = el('div', 'row-actions');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const edge = pixel(size - 1, size - 1);
    svg.setAttribute('viewBox', `0 0 ${Math.ceil(edge[0] + 40)} ${Math.ceil(edge[1] + 40)}`);
    svg.setAttribute('class', 'fit-svg');
    root.replaceChildren(status, svg, actions);

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const who = names[owner[turn] ?? 0] ?? '';
      status.textContent = over ? '終局' : `${who}の番　${turn === 1 ? '左右' : '上下'}をつなぐ${festival ? '　変則' : ''}`;
      svg.replaceChildren();
      for (let r = 0; r < size; r += 1) {
        for (let q = 0; q < size; q += 1) {
          const index = hexIndex(q, r, size);
          const [x, y] = pixel(q, r);
          const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
          poly.setAttribute('points', hexPoints(x, y, 16));
          const value = board[index] ?? 0;
          poly.setAttribute('fill', value === 1 ? '#1c1917' : value === 2 ? '#9a3412' : human(turn) && !over ? '#f3e6c4' : '#fff');
          poly.setAttribute('stroke', '#1c1917');
          poly.dataset.index = String(index);
          poly.setAttribute('stroke-width', q === 0 || q === size - 1 || r === 0 || r === size - 1 ? '2' : '1');
          if (value === 0 && !over && human(turn)) {
            poly.style.cursor = 'pointer';
            poly.addEventListener('click', () => void place(index));
          }
          svg.append(poly);
        }
      }
      actions.replaceChildren();
      if (offerSwap && !over) {
        actions.append(
          button('色を入れ替える', 'btn', () => {
            owner = [0, 1, 0];
            turn = 2;
            offerSwap = false;
            announce('先手の駒を後手が受け取りました');
            paint();
          }),
        );
      }
    };

    const finish = (color: number) => {
      over = true;
      offerSwap = false;
      paint();
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const seat = owner[color] ?? 0;
      saveResult({ win: seat === 0 });
      showResult({
        heading: `${names[seat]}の勝ち`,
        detail: color === 1 ? '左右がつながりました。' : '上下がつながりました。',
        onAgain: restart,
      });
    };

    const place = async (index: number) => {
      if (over || board[index] !== 0 || !human(turn) && mode === 'local') return;
      if (!human(turn)) return;
      board[index] = turn;
      if (festival && !hexWinner(board, size)) {
        const buddy = festivalBuddy(board, index, size);
        if (buddy !== null) board[buddy] = turn;
      }
      moves += 1;
      offerSwap = false;
      const won = hexWinner(board, size);
      if (won) {
        finish(won);
        return;
      }
      if (moves === 1 && mode === 'ai' && hexSwapWorthy(index, size)) {
        owner = [0, 1, 0];
        turn = 2;
        announce('AIが初手を入れ替え、あなたの担当は上下になりました');
        paint();
        return;
      }
      if (moves === 1 && mode === 'local') offerSwap = true;
      turn = turn === 1 ? 2 : 1;
      paint();
      if (mode === 'ai' && owner[turn] === 1) void oppose();
    };

    const oppose = async () => {
      if (!alive() || over || human(turn)) return;
      const move = hexMove(board, size, turn);
      await playAiBeat({
        alive,
        aim: () => svg.querySelector(`[data-index="${move}"]`),
        sound: 'click',
        tone: 'calm',
        act: () => {
          board[move] = turn;
          if (festival && !hexWinner(board, size)) {
            const buddy = festivalBuddy(board, move, size);
            if (buddy !== null) board[buddy] = turn;
          }
          const after = hexWinner(board, size);
          if (after) {
            finish(after);
            return;
          }
          turn = turn === 1 ? 2 : 1;
          paint();
        },
      });
    };

    paint();
    refreshRecord();
  }
}
