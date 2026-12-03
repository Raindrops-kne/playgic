export const NIM_START = [3, 5, 7] as const;

const lossMemo = new Map<string, boolean>();

export function isLoss(piles: readonly number[]): boolean {
  const key = piles.join(',');
  const cached = lossMemo.get(key);
  if (cached !== undefined) return cached;
  let losing = true;
  for (let index = 0; index < piles.length; index += 1) {
    const pile = piles[index] ?? 0;
    for (let take = 1; take <= pile; take += 1) {
      const next = piles.slice();
      next[index] = pile - take;
      if (next.every((value) => value === 0)) continue;
      if (isLoss(next)) {
        losing = false;
        break;
      }
    }
    if (!losing) break;
  }
  lossMemo.set(key, losing);
  return losing;
}

export function legalTakes(piles: readonly number[]): { index: number; count: number }[] {
  const moves: { index: number; count: number }[] = [];
  for (let index = 0; index < piles.length; index += 1) {
    const pile = piles[index] ?? 0;
    for (let count = 1; count <= pile; count += 1) moves.push({ index, count });
  }
  return moves;
}

export function applyTake(piles: readonly number[], index: number, count: number): number[] | null {
  const pile = piles[index] ?? 0;
  if (count < 1 || count > pile) return null;
  const next = piles.slice();
  next[index] = pile - count;
  return next;
}

export function festivalTake(piles: readonly number[], index: number, count: number): { piles: number[]; again: boolean } | null {
  const next = applyTake(piles, index, count);
  if (!next) return null;
  if ((next[index] ?? 0) !== 0 || next.every((value) => value === 0)) return { piles: next, again: false };
  for (let step = 1; step < next.length; step += 1) {
    const pile = (index + step) % next.length;
    if ((next[pile] ?? 0) > 0) {
      next[pile] = (next[pile] ?? 0) - 1;
      return { piles: next, again: next.some((value) => value > 0) };
    }
  }
  return { piles: next, again: false };
}

const festivalMemo = new Map<string, boolean>();

export function festivalLoss(piles: readonly number[]): boolean {
  const key = piles.join(',');
  const cached = festivalMemo.get(key);
  if (cached !== undefined) return cached;
  let losing = true;
  for (const move of legalTakes(piles)) {
    const resolved = festivalTake(piles, move.index, move.count);
    if (!resolved || resolved.piles.every((value) => value === 0)) continue;
    const wins = resolved.again ? !festivalLoss(resolved.piles) : festivalLoss(resolved.piles);
    if (wins) {
      losing = false;
      break;
    }
  }
  festivalMemo.set(key, losing);
  return losing;
}

export function bestTake(piles: readonly number[], rng: () => number = Math.random, festival = false): { index: number; count: number } | null {
  const moves = legalTakes(piles);
  if (moves.length === 0) return null;
  const winning = moves.filter((move) => {
    if (!festival) {
      const next = applyTake(piles, move.index, move.count);
      return next !== null && next.some((value) => value > 0) && isLoss(next);
    }
    const resolved = festivalTake(piles, move.index, move.count);
    if (!resolved || resolved.piles.every((value) => value === 0)) return false;
    return resolved.again ? !festivalLoss(resolved.piles) : festivalLoss(resolved.piles);
  });
  const pool = winning.length > 0 ? winning : moves;
  return pool[Math.floor(rng() * pool.length)] ?? pool[0] ?? null;
}

export function stonesLeft(piles: readonly number[]): number {
  return piles.reduce((total, value) => total + value, 0);
}
