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

function explore(board: readonly number[], size: number, start: number, seat: 1 | 2, long = false): KonaJump[] {
  const jumps: KonaJump[] = [];
  const spans = long ? [2, 3] : [2];
  const walk = (current: number, taken: number[], live: number[]) => {
    const row = Math.floor(current / size);
    const col = current % size;
    for (const [dr, dc] of ORTH) {
      for (const span of spans) {
        const landRow = row + dr * span;
        const landCol = col + dc * span;
        if (landRow < 0 || landCol < 0 || landRow >= size || landCol >= size) continue;
        const land = landRow * size + landCol;
        if (live[land] !== 0) continue;
        const mids: number[] = [];
        let blocked = false;
        for (let step = 1; step < span; step += 1) {
          const mid = (row + dr * step) * size + (col + dc * step);
          if (live[mid] === 0 || live[mid] === seat) blocked = true;
          else mids.push(mid);
        }
        if (blocked || mids.length === 0) continue;
        const nextTaken = [...taken, ...mids];
        const next = live.slice();
        next[land] = seat;
        next[current] = 0;
        for (const mid of mids) next[mid] = 0;
        jumps.push({ from: start, to: land, taken: nextTaken });
        walk(land, nextTaken, next);
      }
    }
  };
  walk(start, [], board.slice());
  return jumps;
}

export function jumpsFor(board: readonly number[], size: number, seat: 1 | 2, long = false): KonaJump[] {
  const jumps: KonaJump[] = [];
  board.forEach((cell, index) => {
    if (cell === seat) jumps.push(...explore(board, size, index, seat, long));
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
