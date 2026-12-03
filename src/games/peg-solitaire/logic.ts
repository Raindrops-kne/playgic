export const PEG_HOLES: ReadonlyArray<readonly [number, number]> = (() => {
  const holes: Array<readonly [number, number]> = [];
  for (let row = 0; row < 7; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      if (row >= 2 && row <= 4 || col >= 2 && col <= 4) holes.push([row, col]);
    }
  }
  return holes;
})();

const KEY = new Map(PEG_HOLES.map(([row, col], index) => [`${row},${col}`, index]));

export function pegStart(): boolean[] {
  return PEG_HOLES.map(([row, col]) => !(row === 3 && col === 3));
}

export interface PegJump {
  from: number;
  over: number;
  to: number;
}

export function pegJumps(pegs: readonly boolean[]): PegJump[] {
  const jumps: PegJump[] = [];
  PEG_HOLES.forEach(([row, col], from) => {
    if (!pegs[from]) return;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const over = KEY.get(`${row + dr},${col + dc}`);
      const to = KEY.get(`${row + dr * 2},${col + dc * 2}`);
      if (over === undefined || to === undefined || !pegs[over] || pegs[to]) continue;
      jumps.push({ from, over, to });
    }
  });
  return jumps;
}

export function applyPeg(pegs: readonly boolean[], jump: PegJump): boolean[] {
  const next = pegs.slice();
  next[jump.from] = false;
  next[jump.over] = false;
  next[jump.to] = true;
  return next;
}

export function applyPegChain(pegs: readonly boolean[], jump: PegJump): boolean[] {
  let next = applyPeg(pegs, jump);
  let landing = jump.to;
  const fromHole = PEG_HOLES[jump.from];
  const toHole = PEG_HOLES[jump.to];
  if (!fromHole || !toHole) return next;
  const dr = Math.sign(toHole[0] - fromHole[0]);
  const dc = Math.sign(toHole[1] - fromHole[1]);
  for (let guard = 0; guard < 8; guard += 1) {
    const more = pegJumps(next).find((item) => {
      if (item.from !== landing) return false;
      const start = PEG_HOLES[item.from];
      const end = PEG_HOLES[item.to];
      if (!start || !end) return false;
      return Math.sign(end[0] - start[0]) === dr && Math.sign(end[1] - start[1]) === dc;
    });
    if (!more) break;
    next = applyPeg(next, more);
    landing = more.to;
  }
  return next;
}

export function pegsLeft(pegs: readonly boolean[]): number {
  return pegs.filter(Boolean).length;
}

export function pegCenter(pegs: readonly boolean[]): boolean {
  const center = KEY.get('3,3');
  return center !== undefined && pegsLeft(pegs) === 1 && pegs[center] === true;
}
