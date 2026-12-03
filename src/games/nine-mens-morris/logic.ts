export const ADJ: ReadonlyArray<readonly number[]> = [
  [1, 9],
  [0, 2, 4],
  [1, 14],
  [4, 10],
  [1, 3, 5, 7],
  [4, 13],
  [7, 11],
  [4, 6, 8],
  [7, 12],
  [0, 10, 21],
  [3, 9, 11, 18],
  [6, 10, 15],
  [8, 13, 17],
  [5, 12, 14, 20],
  [2, 13, 23],
  [11, 16],
  [15, 17, 19],
  [12, 16],
  [10, 19],
  [16, 18, 20, 22],
  [13, 19],
  [9, 22],
  [19, 21, 23],
  [14, 22],
];

export const MILLS: ReadonlyArray<readonly number[]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [12, 13, 14],
  [15, 16, 17],
  [18, 19, 20],
  [21, 22, 23],
  [0, 9, 21],
  [3, 10, 18],
  [6, 11, 15],
  [1, 4, 7],
  [16, 19, 22],
  [8, 12, 17],
  [5, 13, 20],
  [2, 14, 23],
];

export const MORRIS_POINTS: ReadonlyArray<readonly [number, number]> = [
  [8, 8], [50, 8], [92, 8],
  [22, 22], [50, 22], [78, 22],
  [36, 36], [50, 36], [64, 36],
  [8, 50], [22, 50], [36, 50],
  [64, 50], [78, 50], [92, 50],
  [36, 64], [50, 64], [64, 64],
  [22, 78], [50, 78], [78, 78],
  [8, 92], [50, 92], [92, 92],
];

export interface Morris {
  board: number[];
  hand: [number, number];
  turn: 1 | 2;
  phase: 'place' | 'move' | 'remove';
  removals: number;
  winner: 0 | 1 | 2;
  fly: boolean;
  surge: boolean;
}

export function initialMorris(fly = true, surge = false): Morris {
  return { board: Array<number>(24).fill(0), hand: [9, 9], turn: 1, phase: 'place', removals: 0, winner: 0, fly, surge };
}

function clone(state: Morris): Morris {
  return {
    board: state.board.slice(),
    hand: [...state.hand],
    turn: state.turn,
    phase: state.phase,
    removals: state.removals,
    winner: state.winner,
    fly: state.fly,
    surge: state.surge,
  };
}

export function pieceCount(board: readonly number[], player: number): number {
  return board.filter((cell) => cell === player).length;
}

function millFilled(board: readonly number[], mill: readonly number[], player: number): boolean {
  return mill.every((index) => board[index] === player);
}

function formed(before: readonly number[], after: readonly number[], index: number, player: number): number {
  return MILLS.filter((mill) => mill.includes(index) && millFilled(after, mill, player) && !millFilled(before, mill, player)).length;
}

export function inMill(board: readonly number[], index: number): boolean {
  const player = board[index] ?? 0;
  if (player === 0) return false;
  return MILLS.some((mill) => mill.includes(index) && millFilled(board, mill, player));
}

export function flying(state: Morris, player: number): boolean {
  return state.fly && state.hand[player - 1] === 0 && pieceCount(state.board, player) === 3;
}

export function removable(state: Morris): number[] {
  const opponent = state.turn === 1 ? 2 : 1;
  const enemy = state.board.map((cell, index) => (cell === opponent ? index : -1)).filter((index) => index >= 0);
  const loose = enemy.filter((index) => !inMill(state.board, index));
  return loose.length > 0 ? loose : enemy;
}

function hasAction(state: Morris, player: number): boolean {
  if ((state.hand[player - 1] ?? 0) > 0) return state.board.some((cell) => cell === 0);
  if (flying(state, player)) return state.board.some((cell) => cell === 0);
  return state.board.some((cell, index) => cell === player && (ADJ[index] ?? []).some((next) => state.board[next] === 0));
}

function finishTurn(state: Morris, made: number): Morris {
  const next = clone(state);
  if (made > 0) {
    next.phase = 'remove';
    next.removals = made * (state.surge ? 2 : 1);
    return next;
  }
  return pass(next);
}

function pass(state: Morris): Morris {
  const next = clone(state);
  next.turn = next.turn === 1 ? 2 : 1;
  next.phase = next.hand[0] === 0 && next.hand[1] === 0 ? 'move' : 'place';
  next.removals = 0;
  const opponent = next.turn;
  if (next.hand[opponent - 1] === 0 && (pieceCount(next.board, opponent) < 3 || !hasAction(next, opponent))) {
    next.winner = opponent === 1 ? 2 : 1;
  }
  return next;
}

export function place(state: Morris, index: number): Morris | null {
  if (state.winner || state.phase !== 'place' || (state.hand[state.turn - 1] ?? 0) <= 0 || state.board[index] !== 0) return null;
  const next = clone(state);
  const before = next.board.slice();
  next.board[index] = next.turn;
  next.hand[next.turn - 1] -= 1;
  return finishTurn(next, formed(before, next.board, index, next.turn));
}

export function destinations(state: Morris, from: number): number[] {
  if (state.phase !== 'move' || state.board[from] !== state.turn) return [];
  if (flying(state, state.turn)) return state.board.map((cell, index) => (cell === 0 ? index : -1)).filter((index) => index >= 0);
  return (ADJ[from] ?? []).filter((index) => state.board[index] === 0);
}

export function movePiece(state: Morris, from: number, to: number): Morris | null {
  if (!destinations(state, from).includes(to)) return null;
  const next = clone(state);
  const before = next.board.slice();
  next.board[to] = next.turn;
  next.board[from] = 0;
  return finishTurn(next, formed(before, next.board, to, next.turn));
}

export function removePiece(state: Morris, index: number): Morris | null {
  if (state.phase !== 'remove' || !removable(state).includes(index)) return null;
  const next = clone(state);
  next.board[index] = 0;
  next.removals -= 1;
  const opponent = next.turn === 1 ? 2 : 1;
  if (next.removals > 0 && pieceCount(next.board, opponent) > 0 && removable(next).length > 0) return next;
  return pass(next);
}

export interface MorrisAction {
  kind: 'place' | 'move' | 'remove';
  index: number;
  from?: number;
}

export function morrisActions(state: Morris): MorrisAction[] {
  if (state.winner) return [];
  if (state.phase === 'remove') return removable(state).map((index) => ({ kind: 'remove', index }));
  if (state.phase === 'place') {
    return state.board.flatMap((cell, index) => (cell === 0 ? [{ kind: 'place' as const, index }] : []));
  }
  const actions: MorrisAction[] = [];
  for (let from = 0; from < 24; from += 1) {
    for (const index of destinations(state, from)) actions.push({ kind: 'move', from, index });
  }
  return actions;
}

export function applyMorris(state: Morris, action: MorrisAction): Morris | null {
  if (action.kind === 'place') return place(state, action.index);
  if (action.kind === 'remove') return removePiece(state, action.index);
  if (action.from === undefined) return null;
  return movePiece(state, action.from, action.index);
}

function mobility(state: Morris, player: 1 | 2): number {
  if (state.hand[player - 1] > 0) return state.board.filter((cell) => cell === 0).length;
  let moves = 0;
  for (let index = 0; index < 24; index += 1) {
    if (state.board[index] !== player) continue;
    moves += flying({ ...state, turn: player }, player)
      ? state.board.filter((cell) => cell === 0).length
      : (ADJ[index] ?? []).filter((next) => state.board[next] === 0).length;
  }
  return moves;
}

function evaluate(state: Morris, me: 1 | 2): number {
  if (state.winner === me) return 10000;
  if (state.winner !== 0) return -10000;
  const opp: 1 | 2 = me === 1 ? 2 : 1;
  const mine = pieceCount(state.board, me) + (state.hand[me - 1] ?? 0);
  const theirs = pieceCount(state.board, opp) + (state.hand[opp - 1] ?? 0);
  return (mine - theirs) * 20 + mobility(state, me) - mobility(state, opp);
}

function search(state: Morris, depth: number, alpha: number, beta: number, me: 1 | 2): number {
  if (state.winner || depth === 0) return evaluate(state, me);
  const actions = morrisActions(state);
  if (actions.length === 0) return evaluate(state, me);
  const maximizing = state.turn === me;
  let value = maximizing ? -Infinity : Infinity;
  let a = alpha;
  let b = beta;
  for (const action of actions) {
    const next = applyMorris(state, action);
    if (!next) continue;
    const score = search(next, depth - 1, a, b, me);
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

export function aiMorris(state: Morris): MorrisAction {
  const actions = morrisActions(state);
  const me = state.turn;
  let best = actions[0] ?? { kind: 'place' as const, index: 0 };
  let bestScore = -Infinity;
  const depth = state.phase === 'place' ? 2 : 3;
  for (const action of actions) {
    const next = applyMorris(state, action);
    if (!next) continue;
    const score = search(next, depth - 1, -Infinity, Infinity, me) + Math.random() * 0.01;
    if (score > bestScore) {
      bestScore = score;
      best = action;
    }
  }
  return best;
}
