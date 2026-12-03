export const STORE = [6, 13] as const;

export interface Mancala {
  pits: number[];
  turn: 0 | 1;
  over: boolean;
  winner: 0 | 1 | 2;
}

export interface SowResult {
  state: Mancala;
  path: number[];
  extra: boolean;
  captured: boolean;
}

export function initialMancala(seeds = 4): Mancala {
  return {
    pits: [seeds, seeds, seeds, seeds, seeds, seeds, 0, seeds, seeds, seeds, seeds, seeds, seeds, 0],
    turn: 0,
    over: false,
    winner: 2,
  };
}

export function sideStart(player: 0 | 1): number {
  return player === 0 ? 0 : 7;
}

export function legalPits(state: Mancala): number[] {
  if (state.over) return [];
  const start = sideStart(state.turn);
  const moves: number[] = [];
  for (let index = start; index < start + 6; index += 1) {
    if ((state.pits[index] ?? 0) > 0) moves.push(index);
  }
  return moves;
}

function opposite(index: number): number {
  return 12 - index;
}

function nextPit(index: number, turn: 0 | 1): number {
  let next = (index + 1) % 14;
  const skip = turn === 0 ? STORE[1] : STORE[0];
  if (next === skip) next = (next + 1) % 14;
  return next;
}

function finish(pits: number[]): Pick<Mancala, 'over' | 'winner' | 'pits'> {
  const empty0 = pits.slice(0, 6).every((count) => count === 0);
  const empty1 = pits.slice(7, 13).every((count) => count === 0);
  if (!empty0 && !empty1) return { pits, over: false, winner: 2 };
  const next = pits.slice();
  const rest0 = next.slice(0, 6).reduce((total, count) => total + count, 0);
  const rest1 = next.slice(7, 13).reduce((total, count) => total + count, 0);
  for (let index = 0; index < 6; index += 1) next[index] = 0;
  for (let index = 7; index < 13; index += 1) next[index] = 0;
  next[STORE[0]] = (next[STORE[0]] ?? 0) + rest0;
  next[STORE[1]] = (next[STORE[1]] ?? 0) + rest1;
  const winner = (next[STORE[0]] ?? 0) === (next[STORE[1]] ?? 0) ? 2 : (next[STORE[0]] ?? 0) > (next[STORE[1]] ?? 0) ? 0 : 1;
  return { pits: next, over: true, winner };
}

export function sow(state: Mancala, index: number, inflate = false): SowResult | null {
  if (!legalPits(state).includes(index)) return null;
  const pits = state.pits.slice();
  let stones = pits[index] ?? 0;
  pits[index] = 0;
  let cursor = index;
  const path: number[] = [];
  while (stones > 0) {
    cursor = nextPit(cursor, state.turn);
    pits[cursor] = (pits[cursor] ?? 0) + 1;
    stones -= 1;
    path.push(cursor);
  }
  const ownStore = STORE[state.turn];
  const extra = cursor === ownStore;
  let captured = false;
  const ownStart = sideStart(state.turn);
  const onOwnSide = cursor >= ownStart && cursor < ownStart + 6;
  if (!extra && onOwnSide && pits[cursor] === 1) {
    const opp = opposite(cursor);
    if ((pits[opp] ?? 0) > 0) {
      const oppositeCount = pits[opp] ?? 0;
      pits[ownStore] = (pits[ownStore] ?? 0) + (pits[cursor] ?? 0) + oppositeCount * (inflate ? 2 : 1);
      pits[cursor] = 0;
      pits[opp] = 0;
      captured = true;
    }
  }
  const ended = finish(pits);
  const turn = ended.over || extra ? state.turn : state.turn === 0 ? 1 : 0;
  return {
    state: { pits: ended.pits, turn, over: ended.over, winner: ended.winner },
    path,
    extra: extra && !ended.over,
    captured,
  };
}

function evaluate(state: Mancala, me: 0 | 1): number {
  const opp: 0 | 1 = me === 0 ? 1 : 0;
  if (state.over) return ((state.pits[STORE[me]] ?? 0) - (state.pits[STORE[opp]] ?? 0)) * 100;
  let mine = 0;
  let theirs = 0;
  for (let offset = 0; offset < 6; offset += 1) {
    mine += state.pits[sideStart(me) + offset] ?? 0;
    theirs += state.pits[sideStart(opp) + offset] ?? 0;
  }
  return ((state.pits[STORE[me]] ?? 0) - (state.pits[STORE[opp]] ?? 0)) * 12 + (mine - theirs);
}

function search(state: Mancala, depth: number, alpha: number, beta: number, me: 0 | 1, inflate = false): number {
  if (state.over || depth === 0) return evaluate(state, me);
  const moves = legalPits(state);
  if (moves.length === 0) return evaluate(state, me);
  const maximizing = state.turn === me;
  let value = maximizing ? -Infinity : Infinity;
  let a = alpha;
  let b = beta;
  for (const move of moves) {
    const next = sow(state, move, inflate);
    if (!next) continue;
    const score = search(next.state, depth - 1, a, b, me, inflate);
    if (maximizing) {
      value = Math.max(value, score);
      a = Math.max(a, value);
    } else {
      value = Math.min(value, score);
      b = Math.min(b, value);
    }
    if (a >= b) break;
  }
  return value;
}

export function aiPit(state: Mancala, depth = 6, inflate = false): number {
  const moves = legalPits(state);
  let best = moves[0] ?? sideStart(state.turn);
  let bestScore = -Infinity;
  for (const move of moves) {
    const next = sow(state, move, inflate);
    if (!next) continue;
    const score = search(next.state, depth - 1, -Infinity, Infinity, state.turn, inflate) + Math.random() * 0.01;
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}
