import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { renderDice } from '../shared/dice';
import {
  announce,
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  rollFace,
  saveResult,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import {
  HOME,
  LUDO_META,
  SAFE,
  START,
  TRACK,
  YARDS,
  activePlayer,
  aiChoice,
  commitMove,
  coordOf,
  createLudo,
  destination,
  legalTokens,
  passTurn,
} from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let seats = 4;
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
    const order = mode === 'ai' ? [0, 1, 2, 3] : seats === 2 ? [0, 2] : seats === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    let state = createLudo(order);
    let view = state.tokens.map((row) => row.slice());
    let die = 0;
    let shown = false;
    let legal: number[] = [];
    let waiting: ((tokenIndex: number) => void) | null = null;
    const alive = () => life.alive(token);
    const human = (player: number) => mode === 'local' || player === 0;
    const status = el('p', 'status-line');
    const choices = el('div', 'choice-row');
    const board = el('div', 'ludo');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const surge = readRuleset() === 'variant';
    root.replaceChildren(status, choices, board, diceRow, actions);
    if (mode === 'local') {
      for (const count of [2, 3, 4]) {
        const choice = button(`${count}人`, count === seats ? 'btn primary' : 'btn', () => {
          seats = count;
          restart();
        });
        choices.append(choice);
      }
    }

    const cellClass = new Map<string, string>();
    TRACK.forEach((cell, index) => cellClass.set(`${cell[0]},${cell[1]}`, SAFE.has(index) ? 'cell track star' : 'cell track'));
    HOME.forEach((path, player) => path.forEach((cell) => cellClass.set(`${cell[0]},${cell[1]}`, `cell home p${player}`)));
    YARDS.forEach((yard, player) => yard.forEach((cell) => cellClass.set(`${cell[0]},${cell[1]}`, `cell yard p${player}`)));
    for (let row = 6; row <= 8; row += 1) {
      for (let col = 6; col <= 8; col += 1) {
        const key = `${row},${col}`;
        if (!cellClass.has(key)) cellClass.set(key, 'cell center');
      }
    }
    for (const player of [0, 1, 2, 3]) {
      const start = TRACK[START[player] ?? 0];
      if (start) cellClass.set(`${start[0]},${start[1]}`, 'cell track start star');
    }

    const paint = () => {
      if (!alive()) return;
      const player = activePlayer(state);
      const meta = LUDO_META[player];
      status.textContent = state.winner === null ? `${meta?.name ?? ''}の番${surge ? '　変則' : ''}` : '終局';
      board.replaceChildren();
      board.style.setProperty('--p0', LUDO_META[0].color);
      const finished = [0, 1, 2, 3].map((id) => (view[id] ?? []).filter((pos) => pos === 56).length);
      const stacks = new Map<string, Array<{ player: number; token: number }>>();
      for (const id of order) {
        for (let tokenIndex = 0; tokenIndex < 4; tokenIndex += 1) {
          if ((view[id]?.[tokenIndex] ?? -1) === 56) continue;
          const coord = coordOf(id, view[id]?.[tokenIndex] ?? -1, tokenIndex);
          if (!coord) continue;
          const key = `${coord[0]},${coord[1]}`;
          const list = stacks.get(key) ?? [];
          list.push({ player: id, token: tokenIndex });
          stacks.set(key, list);
        }
      }
      for (let row = 0; row < 15; row += 1) {
        for (let col = 0; col < 15; col += 1) {
          const key = `${row},${col}`;
          const cell = el('div', cellClass.get(key) ?? 'cell');
          if (cell.classList.contains('center') && row === 7 && col === 7) {
            cell.textContent = finished.filter((count) => count > 0).length ? finished.join('') : '';
          }
          if (cell.className.includes('star')) cell.dataset.star = '★';
          const pieces = stacks.get(key) ?? [];
          if (pieces.length > 0) {
            const top = pieces[0];
            const piece = button(pieces.length > 1 ? String(pieces.length) : '', 'token', () => {
              const playable = pieces.find((item) => item.player === player && legal.includes(item.token));
              if (playable && waiting) waiting(playable.token);
            });
            piece.style.background = LUDO_META[top?.player ?? 0].color;
            if (pieces.some((item) => item.player === player && legal.includes(item.token))) piece.classList.add('legal');
            cell.append(piece);
          } else if (cell.dataset.star) {
            cell.textContent = '★';
          }
          const tint = cell.className.match(/p(\d)/);
          if (tint && !cell.classList.contains('center')) {
            cell.style.background = `${LUDO_META[Number(tint[1])]?.color ?? '#fff'}22`;
          }
          board.append(cell);
        }
      }
      renderDice(diceRow, [shown ? die : 1], { interactive: false });
      if (!shown) diceRow.querySelectorAll('.die').forEach((node) => node.classList.add('pending'));
    };

    const animate = async (player: number, tokenIndex: number, roll: number) => {
      const from = state.tokens[player]?.[tokenIndex] ?? -1;
      const to = destination(from, roll);
      if (to === null) return;
      const steps: number[] = [];
      if (from < 0) steps.push(0);
      else for (let pos = from + 1; pos <= to; pos += 1) steps.push(pos);
      for (const pos of steps) {
        view = state.tokens.map((row) => row.slice());
        view[player]![tokenIndex] = pos;
        paint();
        await sleep(320);
        if (!alive()) return;
      }
    };

    const turn = async () => {
      while (alive() && state.winner === null) {
        legal = [];
        view = state.tokens.map((row) => row.slice());
        paint();
        const player = activePlayer(state);
        die = human(player) ? await new Promise<number>((resolve) => {
          actions.replaceChildren(button('サイコロを振る', 'btn primary', () => resolve(rollFace())));
        }) : await playAiBeat({ alive, sound: 'dice', tone: 'calm', aim: () => root.querySelector('.ludo') }).then(() => rollFace());
        if (!alive()) return;
        shown = true;
        actions.replaceChildren();
        if (state.sixes >= 2 && die === 6) {
          announce('3連続の6で、このターンは終わりです');
          state = passTurn(state);
          await sleep(450);
          continue;
        }
        legal = legalTokens(state, die, surge);
        paint();
        if (legal.length === 0) {
          announce('進める駒がありません');
          await sleep(450);
          state = passTurn(state);
          continue;
        }
        const choice = human(player)
          ? await new Promise<number>((resolve) => {
              waiting = resolve;
            })
          : aiChoice(state, die);
        waiting = null;
        if (!alive()) return;
        await animate(player, choice, die);
        state = commitMove(state, choice, die, true, surge);
        view = state.tokens.map((row) => row.slice());
        legal = [];
        paint();
        await sleep(420);
      }
      if (!alive() || state.winner === null) return;
      const winner = LUDO_META[state.winner];
      saveResult({ win: state.winner === 0 });
      showResult({ heading: `${winner?.name ?? ''}の勝ち`, detail: '4つの駒がゴールに入りました。', onAgain: restart });
    };

    paint();
    refreshRecord();
    void turn();
  }
}
