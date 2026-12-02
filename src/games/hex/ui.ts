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
  sleep,
  type PlayMode,
} from '../shared/shell';
import { hexIndex, hexMove, hexSwapWorthy, hexWinner } from './logic';

const SIZE = 9;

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
  restart();

  async function game(token: number): Promise<void> {
    let board = Array<number>(SIZE * SIZE).fill(0);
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
    svg.setAttribute('viewBox', '0 0 340 310');
    svg.setAttribute('class', 'fit-svg');
    root.replaceChildren(status, svg, el('p', 'legend', '黒は左右、赤茶は上下。金色は次に置ける空きです。'), actions);

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const who = names[owner[turn] ?? 0] ?? '';
      status.textContent = over ? '終局' : `${who}の番　${turn === 1 ? '左右' : '上下'}をつなぐ`;
      svg.replaceChildren();
      for (let r = 0; r < SIZE; r += 1) {
        for (let q = 0; q < SIZE; q += 1) {
          const index = hexIndex(q, r, SIZE);
          const [x, y] = pixel(q, r);
          const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
          poly.setAttribute('points', hexPoints(x, y, 16));
          const value = board[index] ?? 0;
          poly.setAttribute('fill', value === 1 ? '#1c1917' : value === 2 ? '#9a3412' : human(turn) && !over ? '#f3e6c4' : '#fff');
          poly.setAttribute('stroke', '#1c1917');
          poly.setAttribute('stroke-width', q === 0 || q === SIZE - 1 || r === 0 || r === SIZE - 1 ? '2' : '1');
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
      moves += 1;
      offerSwap = false;
      const won = hexWinner(board, SIZE);
      if (won) {
        finish(won);
        return;
      }
      if (moves === 1 && mode === 'ai' && hexSwapWorthy(index, SIZE)) {
        owner = [0, 1, 0];
        turn = 2;
        announce('AIが初手を入れ替え、あなたの担当は上下になりました');
        paint();
        return;
      }
      if (moves === 1 && mode === 'local') offerSwap = true;
      turn = turn === 1 ? 2 : 1;
      paint();
      if (mode === 'ai' && owner[turn] === 1) {
        await sleep(220);
        if (!alive() || over) return;
        const move = hexMove(board, SIZE, turn);
        board[move] = turn;
        const after = hexWinner(board, SIZE);
        if (after) {
          finish(after);
          return;
        }
        turn = turn === 1 ? 2 : 1;
        paint();
      }
    };

    paint();
    refreshRecord();
  }
}
