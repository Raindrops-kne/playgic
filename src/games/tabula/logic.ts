export interface TabulaMove {
  piece: number;
  to: number;
  hit: boolean;
}

export interface TabulaState {
  pieces: [number[], number[]];
}

export function tabulaStart(): TabulaState {
  return { pieces: [Array(15).fill(-1), Array(15).fill(-1)] };
}

export function tabulaDice(rng: () => number = Math.random, copies = 4): number[] {
  const left = 1 + Math.floor(rng() * 6);
  const right = 1 + Math.floor(rng() * 6);
  return left === right ? Array.from({ length: copies }, () => left) : [left, right];
}

function onPoint(pieces: readonly number[], point: number): number {
  return pieces.filter((pos) => pos === point).length;
}

export function tabulaMoves(state: TabulaState, seat: 0 | 1, die: number, blast = false): TabulaMove[] {
  const mine = state.pieces[seat];
  const foe = state.pieces[seat === 0 ? 1 : 0];
  const home = mine.every((pos) => pos === 24 || pos >= 18);
  const moves: TabulaMove[] = [];
  mine.forEach((pos, piece) => {
    if (pos === 24) return;
    if (pos < 0) {
      const to = die - 1;
      const foes = onPoint(foe, to);
      if (blast || foes < 2) moves.push({ piece, to, hit: foes > 0 });
      return;
    }
    if (home && pos + die >= 24) {
      const furthest = Math.min(...mine.filter((item) => item < 24));
      if (pos + die === 24 || pos === furthest) moves.push({ piece, to: 24, hit: false });
      return;
    }
    const to = pos + die;
    if (to > 23) return;
    const foes = onPoint(foe, to);
    if (blast || foes < 2) moves.push({ piece, to, hit: foes > 0 });
  });
  return moves;
}

export function applyTabula(state: TabulaState, seat: 0 | 1, move: TabulaMove, blast = false): TabulaState {
  const pieces: [number[], number[]] = [state.pieces[0].slice(), state.pieces[1].slice()];
  pieces[seat][move.piece] = move.to;
  if (move.hit) {
    const foe = pieces[seat === 0 ? 1 : 0];
    if (blast) {
      for (let index = 0; index < foe.length; index += 1) if (foe[index] === move.to) foe[index] = -1;
    } else {
      const index = foe.findIndex((pos) => pos === move.to);
      if (index >= 0) foe[index] = -1;
    }
  }
  return { pieces };
}

export function tabulaLines(state: TabulaState, seat: 0 | 1, dice: readonly number[], blast = false): TabulaMove[][] {
  const lines: TabulaMove[][] = [];
  const walk = (current: TabulaState, remain: number[], acc: TabulaMove[]) => {
    let played = false;
    const seen = new Set<number>();
    remain.forEach((die, index) => {
      if (seen.has(die)) return;
      seen.add(die);
      const options = tabulaMoves(current, seat, die, blast);
      if (!options.length) return;
      played = true;
      for (const move of options) {
        const rest = remain.slice();
        rest.splice(index, 1);
        walk(applyTabula(current, seat, move, blast), rest, [...acc, move]);
      }
    });
    if (!played) lines.push(acc);
  };
  walk(state, [...dice], []);
  const longest = lines.reduce((max, line) => Math.max(max, line.length), 0);
  return lines.filter((line) => line.length === longest);
}

export function tabulaDone(state: TabulaState, seat: 0 | 1): boolean {
  return state.pieces[seat].every((pos) => pos === 24);
}

export function scoreTabula(line: readonly TabulaMove[]): number {
  return line.reduce((sum, move) => sum + (move.hit ? 8 : 0) + (move.to === 24 ? 6 : move.to / 24), 0);
}
