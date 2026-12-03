export function hanoiStart(disks: number): number[][] {
  return [Array.from({ length: disks }, (_, index) => disks - index), [], []];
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

export function hanoiSolved(pegs: readonly (readonly number[])[], disks: number): boolean {
  return pegs[2]?.length === disks;
}

export function hanoiBest(disks: number): number {
  return 2 ** disks - 1;
}
