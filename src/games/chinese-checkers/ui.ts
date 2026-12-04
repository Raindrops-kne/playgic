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
import { aiStarMove, allMoves, boardCells, inGoal, parseKey, pieceMoves, pixel, tipCells, won, type StarMove } from './logic';

function hexPoints(cx: number, cy: number, radius: number): string {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = (Math.PI / 180) * (60 * index - 30);
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`;
  }).join(' ');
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
    const variant = readRuleset() === 'variant';
    const need = 10;
    const cells = boardCells();
    const board = new Set(cells);
    let pieces: [string[], string[]] = [tipCells(1), tipCells(-1)];
    let turn: 0 | 1 = 0;
    let selected: string | null = null;
    let landCell = '';
    let over = false;
    const alive = () => life.alive(token);
    const human = (player: 0 | 1) => mode === 'local' || player === 0;
    const status = el('p', 'status-line');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'fit-svg');
    const points = cells.map((cell) => {
      const [q, r] = parseKey(cell);
      return pixel(q, r, 15);
    });
    const minX = Math.min(...points.map((point) => point[0]));
    const minY = Math.min(...points.map((point) => point[1]));
    const maxX = Math.max(...points.map((point) => point[0]));
    const maxY = Math.max(...points.map((point) => point[1]));
    svg.setAttribute('viewBox', `${minX - 20} ${minY - 20} ${maxX - minX + 40} ${maxY - minY + 40}`);
    root.replaceChildren(status, svg);

    const paint = () => {
      if (!alive()) return;
      const arrived = landCell;
      landCell = '';
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = over ? '終局' : `${names[turn]}の番　対角へ ${need}${variant ? '　変則' : ''}`;
      const occupied = new Set([...pieces[0], ...pieces[1]]);
      const moves: StarMove[] = !over && selected && human(turn) ? pieceMoves(selected, occupied, board) : [];
      svg.replaceChildren();
      for (const cell of cells) {
        const [q, r] = parseKey(cell);
        const [x, y] = pixel(q, r, 15);
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.dataset.cell = cell;
        poly.setAttribute('points', hexPoints(x, y, 13));
        const goal = inGoal(cell, 0) || inGoal(cell, 1);
        const move = moves.find((item) => item.to === cell);
        poly.setAttribute('fill', move ? '#f3e6c4' : goal ? '#f4efe6' : '#fff');
        poly.setAttribute('stroke', move?.hop ? '#a16207' : '#1c1917');
        poly.setAttribute('stroke-dasharray', move?.hop ? '3 2' : '');
        if (move) {
          poly.style.cursor = 'pointer';
          poly.addEventListener('click', () => choose(move));
        }
        svg.append(poly);
      }
      pieces.forEach((group, player) => {
        for (const cell of group) {
          const [q, r] = parseKey(cell);
          const [x, y] = pixel(q, r, 15);
          const stone = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          stone.setAttribute('cx', String(x));
          stone.setAttribute('cy', String(y));
          stone.setAttribute('r', '7');
          stone.setAttribute('fill', player === 0 ? '#1c1917' : '#9a3412');
          stone.setAttribute('stroke', cell === selected ? '#f3e6c4' : '#1c1917');
          stone.setAttribute('stroke-width', cell === selected ? '2' : '1');
          if (cell === arrived) stone.classList.add('is-land');
          if (!over && human(turn) && player === turn) {
            stone.style.cursor = 'pointer';
            stone.addEventListener('click', () => {
              selected = selected === cell ? null : cell;
              paint();
            });
          }
          svg.append(stone);
        }
      });
    };

    const finish = (player: 0 | 1) => {
      over = true;
      selected = null;
      paint();
      const names = [seatName(mode, 0), seatName(mode, 1)];
      saveResult({ win: player === 0 });
      showResult({
        heading: `${names[player]}の勝ち`,
        detail: `${need}個の駒が対角の陣地に入りました。`,
        onAgain: restart,
      });
    };

    const choose = (move: StarMove) => {
      if (over || !human(turn)) return;
      const again = variant && !inGoal(move.from, turn) && inGoal(move.to, turn);
      pieces[turn] = pieces[turn].map((cell) => (cell === move.from ? move.to : cell));
      landCell = move.to;
      selected = null;
      if (won(pieces[turn], turn, need)) {
        finish(turn);
        return;
      }
      if (!again) turn = turn === 0 ? 1 : 0;
      paint();
      if (!human(turn)) void ai();
    };

    const ai = async () => {
      if (!alive() || over || human(turn)) return;
      const occupied = new Set([...pieces[0], ...pieces[1]]);
      const moves = allMoves(pieces[turn], occupied, board);
      const move = aiStarMove(pieces[turn], pieces[turn === 0 ? 1 : 0], board, turn) ?? moves[0];
      if (!move) {
        turn = turn === 0 ? 1 : 0;
        paint();
        return;
      }
      await playAiBeat({
        alive,
        aim: () => svg.querySelector(`[data-cell="${move.to}"]`),
        sound: 'click',
        tone: 'calm',
        act: () => {
          const again = variant && !inGoal(move.from, turn) && inGoal(move.to, turn);
          pieces[turn] = pieces[turn].map((cell) => (cell === move.from ? move.to : cell));
          landCell = move.to;
          if (won(pieces[turn], turn, need)) {
            finish(turn);
            return;
          }
          if (!again) turn = turn === 0 ? 1 : 0;
          paint();
        },
      });
      if (alive() && !over && !human(turn)) void ai();
    };

    paint();
    refreshRecord();
  }
}
