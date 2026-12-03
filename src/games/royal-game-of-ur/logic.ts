export const UR_PIECES = 7;
export const UR_ROSETTE = new Set([3, 7, 13]);

export function urShared(index: number): boolean {
  return index >= 4 && index <= 11;
}

export interface UrMove {
  piece: number;
  to: number;
  capture: number;
}

export interface UrState {
  pieces: [number[], number[]];
}

export function urStart(count = UR_PIECES): UrState {
  const pieces = Math.max(1, count);
  return { pieces: [Array(pieces).fill(-1), Array(pieces).fill(-1)] };
}

export function rollUrCoins(rng: () => number = Math.random): number[] {
  return [0, 1, 2, 3].map(() => (rng() < 0.5 ? 1 : 0));
}

export function rollUr(rng: () => number = Math.random): number {
  return rollUrCoins(rng).reduce((sum, face) => sum + face, 0);
}

export function urMoves(state: UrState, seat: 0 | 1, roll: number): UrMove[] {
  if (roll <= 0) return [];
  const mine = state.pieces[seat];
  const foe = state.pieces[seat === 0 ? 1 : 0];
  const moves: UrMove[] = [];
  mine.forEach((pos, piece) => {
    if (pos >= 14) return;
    const to = pos < 0 ? roll - 1 : pos + roll;
    if (to > 14) return;
    if (to === 14) {
      if (pos >= 0) moves.push({ piece, to, capture: -1 });
      return;
    }
    if (mine.includes(to)) return;
    const foeIndex = foe.indexOf(to);
    if (foeIndex >= 0) {
      if (!urShared(to) || UR_ROSETTE.has(to)) return;
      moves.push({ piece, to, capture: foeIndex });
      return;
    }
    moves.push({ piece, to, capture: -1 });
  });
  return moves;
}

export function applyUr(state: UrState, seat: 0 | 1, move: UrMove, festival = false): { state: UrState; again: boolean } {
  const pieces: [number[], number[]] = [state.pieces[0].slice(), state.pieces[1].slice()];
  pieces[seat][move.piece] = move.to;
  if (move.capture >= 0) pieces[seat === 0 ? 1 : 0][move.capture] = -1;
  const rosette = move.to < 14 && UR_ROSETTE.has(move.to);
  const captureAgain = festival && move.capture >= 0;
  return { state: { pieces }, again: rosette || captureAgain };
}

export function urFinished(state: UrState, seat: 0 | 1): boolean {
  return state.pieces[seat].every((pos) => pos === 14);
}

export function scoreUr(state: UrState, seat: 0 | 1, move: UrMove): number {
  let score = move.to === 14 ? 30 : move.to;
  if (move.capture >= 0) score += 12;
  if (UR_ROSETTE.has(move.to)) score += 4;
  if (state.pieces[seat][move.piece] === -1) score += 2;
  return score;
}
