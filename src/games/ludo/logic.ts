export const TRACK: ReadonlyArray<readonly [number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

export const START = [39, 0, 13, 26] as const;

export const HOME: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
];

export const YARDS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[10, 1], [10, 4], [13, 1], [13, 4]],
  [[1, 1], [1, 4], [4, 1], [4, 4]],
  [[1, 10], [1, 13], [4, 10], [4, 13]],
  [[10, 10], [10, 13], [13, 10], [13, 13]],
];

export const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export const LUDO_META = [
  { name: '赤', color: '#9a3412' },
  { name: '青', color: '#1d4e89' },
  { name: '黄', color: '#a16207' },
  { name: '緑', color: '#3f6212' },
] as const;

export interface LudoState {
  tokens: number[][];
  order: number[];
  turn: number;
  sixes: number;
  winner: number | null;
}

export function createLudo(order: number[]): LudoState {
  return {
    tokens: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]),
    order,
    turn: 0,
    sixes: 0,
    winner: null,
  };
}

export function activePlayer(state: LudoState): number {
  return state.order[state.turn] ?? 0;
}

export function trackIndex(player: number, pos: number): number | null {
  if (pos < 0 || pos > 50) return null;
  return (START[player]! + pos) % 52;
}

export function coordOf(player: number, pos: number, token: number): readonly [number, number] | null {
  if (pos < 0) return YARDS[player]?.[token] ?? null;
  if (pos <= 50) {
    const index = trackIndex(player, pos);
    return index === null ? null : TRACK[index] ?? null;
  }
  if (pos <= 55) return HOME[player]?.[pos - 51] ?? null;
  return null;
}

function blocked(tokens: number[][], player: number, pos: number): boolean {
  if (pos > 50) return false;
  const land = trackIndex(player, pos);
  if (land === null || SAFE.has(land)) return false;
  for (let other = 0; other < 4; other += 1) {
    if (other === player) continue;
    let count = 0;
    for (let token = 0; token < 4; token += 1) {
      const there = tokens[other]?.[token] ?? -1;
      if (there >= 0 && there <= 50 && trackIndex(other, there) === land) count += 1;
    }
    if (count >= 2) return true;
  }
  return false;
}

export function destination(from: number, roll: number): number | null {
  if (from === 56) return null;
  if (from < 0) return roll === 6 ? 0 : null;
  const next = from + roll;
  return next > 56 ? null : next;
}

function distances(roll: number, surge: boolean): number[] {
  return surge && roll === 6 ? [12, 6] : [roll];
}

export function legalTokens(state: LudoState, roll: number, surge = false): number[] {
  if (state.winner !== null || roll < 1 || roll > 6) return [];
  if (state.sixes >= 2 && roll === 6) return [];
  const player = activePlayer(state);
  const found: number[] = [];
  for (let token = 0; token < 4; token += 1) {
    const from = state.tokens[player]?.[token] ?? -1;
    for (const dist of distances(roll, surge)) {
      const next = destination(from, dist);
      if (next === null || blocked(state.tokens, player, next)) continue;
      found.push(token);
      break;
    }
  }
  return found;
}

export function commitMove(state: LudoState, token: number, roll: number, bonusSix = true, surge = false): LudoState {
  if (!legalTokens(state, roll, surge).includes(token)) return state;
  const player = activePlayer(state);
  const from = state.tokens[player]?.[token] ?? -1;
  let to: number | null = null;
  for (const dist of distances(roll, surge)) {
    const next = destination(from, dist);
    if (next === null || blocked(state.tokens, player, next)) continue;
    to = next;
    break;
  }
  if (to === null) return state;
  const tokens = state.tokens.map((row) => row.slice());
  tokens[player]![token] = to;
  if (to <= 50) {
    const land = trackIndex(player, to);
    if (land !== null && !SAFE.has(land)) {
      for (let other = 0; other < 4; other += 1) {
        if (other === player) continue;
        for (let piece = 0; piece < 4; piece += 1) {
          const pos = tokens[other]?.[piece] ?? -1;
          if (pos >= 0 && pos <= 50 && trackIndex(other, pos) === land) tokens[other]![piece] = -1;
        }
      }
    }
  }
  const won = (tokens[player] ?? []).every((pos) => pos === 56);
  const extra = bonusSix && roll === 6 && !won;
  return {
    tokens,
    order: state.order,
    turn: extra ? state.turn : (state.turn + 1) % state.order.length,
    sixes: extra ? state.sixes + 1 : 0,
    winner: won ? player : null,
  };
}

export function passTurn(state: LudoState): LudoState {
  return { ...state, turn: (state.turn + 1) % state.order.length, sixes: 0 };
}

export function aiChoice(state: LudoState, roll: number): number {
  const options = legalTokens(state, roll);
  let best = options[0] ?? 0;
  let bestScore = -Infinity;
  const player = activePlayer(state);
  for (const token of options) {
    const before = state.tokens[player]?.[token] ?? -1;
    const next = commitMove(state, token, roll);
    const after = next.tokens[player]?.[token] ?? -1;
    let score = after * 2;
    if (after === 56) score += 120;
    if (after >= 51) score += 35;
    if (before < 0) score += 28;
    const captured = next.tokens.reduce((total, row, owner) => {
      if (owner === player) return total;
      return total + row.filter((pos) => pos < 0).length;
    }, 0);
    const previous = state.tokens.reduce((total, row, owner) => {
      if (owner === player) return total;
      return total + row.filter((pos) => pos < 0).length;
    }, 0);
    score += (captured - previous) * 70;
    if (score > bestScore) {
      bestScore = score;
      best = token;
    }
  }
  return best;
}
