export function hanoiStart(disks: number, pegs = 3): number[][] {
  const columns = Math.min(4, Math.max(3, pegs));
  return [
    Array.from({ length: disks }, (_, index) => disks - index),
    ...Array.from({ length: columns - 1 }, () => [] as number[]),
  ];
}

export function hanoiMove(pegs: readonly (readonly number[])[], from: number, to: number): number[][] | null {
  const disk = pegs[from]?.at(-1);
  const onto = pegs[to]?.at(-1);
  if (disk === undefined || (onto !== undefined && disk > onto)) return null;
  const next = pegs.map((peg) => peg.slice());
  next[from]!.pop();
  next[to]!.push(disk);
  return next;
}

export function hanoiFollow(pegs: readonly (readonly number[])[], from: number, to: number): number[][] | null {
  const next = hanoiMove(pegs, from, to);
  if (!next) return null;
  const goal = next.length - 1;
  if (to !== goal) return next;
  const top = next[goal]?.at(-1);
  if (top === undefined) return next;
  for (let peg = 0; peg < goal; peg += 1) {
    const disk = next[peg]?.at(-1);
    if (disk !== undefined && disk < top) {
      next[peg]!.pop();
      next[goal]!.push(disk);
      break;
    }
  }
  return next;
}

export function hanoiSolved(pegs: readonly (readonly number[])[], disks: number): boolean {
  return pegs[pegs.length - 1]?.length === disks;
}

export function hanoiBest(disks: number): number {
  return 2 ** disks - 1;
}
