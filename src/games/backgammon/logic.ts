export interface Backgammon {
  board: number[];
  bar: [number, number];
  off: [number, number];
  turn: 0 | 1;
}

export interface Step {
  from: number;
  to: number;
  die: number;
}

export function initialBackgammon(): Backgammon {
  const board = Array<number>(24).fill(0);
  board[23] = 2;
  board[12] = 5;
  board[7] = 3;
  board[5] = 5;
  board[0] = -2;
  board[11] = -5;
  board[16] = -3;
  board[18] = -5;
  return { board, bar: [0, 0], off: [0, 0], turn: 0 };
}

export function cloneBackgammon(state: Backgammon): Backgammon {
  return { board: state.board.slice(), bar: [...state.bar], off: [...state.off], turn: state.turn };
}

function sign(player: 0 | 1): number {
  return player === 0 ? 1 : -1;
}

function homeReady(state: Backgammon, player: 0 | 1): boolean {
  if (state.bar[player] > 0) return false;
  if (player === 0) return state.board.every((count, index) => index < 6 || count <= 0);
  return state.board.every((count, index) => index > 17 || count >= 0);
}

function stepsForDie(state: Backgammon, die: number): Step[] {
  const player = state.turn;
  const found: Step[] = [];
  const seen = new Set<string>();
  const add = (step: Step) => {
    const key = `${step.from}:${step.to}:${step.die}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push(step);
  };
  if (state.bar[player] > 0) {
    const to = player === 0 ? 24 - die : die - 1;
    const count = state.board[to] ?? 0;
    if (player === 0 ? count > -2 : count < 2) add({ from: -1, to, die });
    return found;
  }
  for (let index = 0; index < 24; index += 1) {
    const count = state.board[index] ?? 0;
    if (player === 0 && count <= 0) continue;
    if (player === 1 && count >= 0) continue;
    const to = player === 0 ? index - die : index + die;
    if (to >= 0 && to <= 23) {
      const dest = state.board[to] ?? 0;
      if (player === 0 ? dest > -2 : dest < 2) add({ from: index, to, die });
      continue;
    }
    if (!homeReady(state, player)) continue;
    if (player === 0) {
      const farther = state.board.some((value, point) => point > index && value > 0);
      if (die === index + 1 || (die > index + 1 && !farther)) add({ from: index, to: -2, die });
    } else {
      const farther = state.board.some((value, point) => point < index && value < 0);
      const distance = 24 - index;
      if (die === distance || (die > distance && !farther)) add({ from: index, to: -2, die });
    }
  }
  return found;
}

function hitBlot(board: number[], bar: [number, number], point: number, player: 0 | 1): boolean {
  if (point < 0 || point > 23) return false;
  const dest = board[point] ?? 0;
  if (player === 0 && dest === -1) {
    board[point] = 0;
    bar[1] += 1;
    return true;
  }
  if (player === 1 && dest === 1) {
    board[point] = 0;
    bar[0] += 1;
    return true;
  }
  return false;
}

export function applyStep(state: Backgammon, step: Step, festival = false): Backgammon {
  const next = cloneBackgammon(state);
  const player = next.turn;
  const own = sign(player);
  if (step.from < 0) next.bar[player] -= 1;
  else next.board[step.from] = (next.board[step.from] ?? 0) - own;
  if (step.to < 0) {
    next.off[player] += 1;
    return next;
  }
  const struck = hitBlot(next.board, next.bar, step.to, player);
  next.board[step.to] = (next.board[step.to] ?? 0) + own;
  if (festival && struck) {
    hitBlot(next.board, next.bar, step.to - 1, player);
    hitBlot(next.board, next.bar, step.to + 1, player);
  }
  return next;
}

function removeDie(dice: number[], die: number): number[] {
  const next = dice.slice();
  const index = next.indexOf(die);
  if (index >= 0) next.splice(index, 1);
  return next;
}

export function sequences(state: Backgammon, dice: number[], festival = false): Step[][] {
  const found: Step[][] = [];
  const walk = (current: Backgammon, remaining: number[], path: Step[]) => {
    const options = [...new Set(remaining)].flatMap((die) => stepsForDie(current, die));
    if (options.length === 0 || remaining.length === 0) {
      found.push(path);
      return;
    }
    const seen = new Set<string>();
    for (const step of options) {
      const key = `${step.from}:${step.to}:${step.die}`;
      if (seen.has(key)) continue;
      seen.add(key);
      walk(applyStep(current, step, festival), removeDie(remaining, step.die), path.concat(step));
    }
  };
  walk(state, dice.slice(), []);
  const longest = found.reduce((max, path) => Math.max(max, path.length), 0);
  let best = found.filter((path) => path.length === longest);
  if (longest === 1 && dice.length === 2 && dice[0] !== dice[1]) {
    const high = Math.max(dice[0] ?? 0, dice[1] ?? 0);
    if (best.some((path) => path[0]?.die === high)) best = best.filter((path) => path[0]?.die === high);
  }
  const unique = new Map<string, Step[]>();
  for (const path of best) unique.set(path.map((step) => `${step.from}>${step.to}:${step.die}`).join('|'), path);
  return [...unique.values()];
}

export function expandDice(roll: readonly [number, number], copies = 4): number[] {
  return roll[0] === roll[1] ? Array.from({ length: copies }, () => roll[0]) : [roll[0], roll[1]];
}

function pip(state: Backgammon, player: 0 | 1): number {
  let total = state.bar[player] * 25;
  for (let index = 0; index < 24; index += 1) {
    const count = state.board[index] ?? 0;
    if (player === 0 && count > 0) total += count * (index + 1);
    if (player === 1 && count < 0) total += -count * (24 - index);
  }
  return total;
}

export function evaluate(state: Backgammon, player: 0 | 1): number {
  const opponent: 0 | 1 = player === 0 ? 1 : 0;
  if (state.off[player] >= 15) return 10000 + (state.off[opponent] === 0 ? 100 : 0);
  if (state.off[opponent] >= 15) return -10000;
  let score = (state.off[player] - state.off[opponent]) * 25;
  score += (state.bar[opponent] - state.bar[player]) * 18;
  score += (pip(state, opponent) - pip(state, player)) * 0.2;
  for (const count of state.board) {
    if (player === 0) {
      if (count >= 2) score += 2;
      if (count === 1) score -= 3;
      if (count === -1) score += 2;
    } else {
      if (count <= -2) score += 2;
      if (count === -1) score -= 3;
      if (count === 1) score += 2;
    }
  }
  return score;
}

export function chooseSequence(state: Backgammon, dice: number[], festival = false): Step[] {
  const options = sequences(state, dice, festival);
  if (options.length === 0) return [];
  const player = state.turn;
  let best = options[0] ?? [];
  let bestScore = -Infinity;
  for (const path of options) {
    let next = state;
    for (const step of path) next = applyStep(next, step, festival);
    const score = evaluate(next, player);
    if (score > bestScore) {
      bestScore = score;
      best = path;
    }
  }
  return best;
}

export function winnerOf(state: Backgammon): 0 | 1 | null {
  if (state.off[0] >= 15) return 0;
  if (state.off[1] >= 15) return 1;
  return null;
}

export function pointCount(board: number[], index: number): number {
  return board[index] ?? 0;
}
