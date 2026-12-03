const ORTH: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function konaneStart(size: 6 | 8): number[] {
  return Array.from({ length: size * size }, (_, index) => ((Math.floor(index / size) + (index % size)) % 2 === 0 ? 1 : 2));
}

export function konaneAdjacent(size: number, a: number, b: number): boolean {
  const ar = Math.floor(a / size);
  const ac = a % size;
  const br = Math.floor(b / size);
  const bc = b % size;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
}

export interface KonaJump {
  from: number;
  to: number;
  taken: number[];
}

function explore(board: readonly number[], size: number, start: number, seat: 1 | 2): KonaJump[] {
  const jumps: KonaJump[] = [];
  const walk = (current: number, taken: number[], live: number[]) => {
    const row = Math.floor(current / size);
    const col = current % size;
    for (const [dr, dc] of ORTH) {
      const landRow = row + dr * 2;
      const landCol = col + dc * 2;
      if (landRow < 0 || landCol < 0 || landRow >= size || landCol >= size) continue;
      const over = (row + dr) * size + (col + dc);
      const land = landRow * size + landCol;
      if (live[over] === 0 || live[over] === seat || live[land] !== 0) continue;
      const nextTaken = [...taken, over];
      const next = live.slice();
      next[land] = seat;
      next[current] = 0;
      next[over] = 0;
      jumps.push({ from: start, to: land, taken: nextTaken });
      walk(land, nextTaken, next);
    }
  };
  walk(start, [], board.slice());
  return jumps;
}

export function jumpsFor(board: readonly number[], size: number, seat: 1 | 2): KonaJump[] {
  const jumps: KonaJump[] = [];
  board.forEach((cell, index) => {
    if (cell === seat) jumps.push(...explore(board, size, index, seat));
  });
  return jumps;
}

export function applyKona(board: readonly number[], jump: KonaJump): number[] {
  const next = board.slice();
  const seat = next[jump.from] ?? 0;
  next[jump.from] = 0;
  for (const index of jump.taken) next[index] = 0;
  next[jump.to] = seat;
  return next;
}
