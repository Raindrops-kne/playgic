import type { Card } from '../shared/cards';

export function pyramidIndex(row: number, col: number): number {
  return (row * (row + 1)) / 2 + col;
}

export function pyramidParents(index: number): [number, number] | null {
  let row = 0;
  let start = 0;
  while (start + row + 1 <= index) {
    start += row + 1;
    row += 1;
  }
  if (row === 0) return null;
  const col = index - start;
  const parent = pyramidIndex(row - 1, 0);
  if (col === 0) return [parent, parent];
  if (col === row) return [parent + col - 1, parent + col - 1];
  return [parent + col - 1, parent + col];
}

export function pyramidExposed(present: readonly boolean[], index: number): boolean {
  if (!present[index]) return false;
  for (let child = 0; child < 28; child += 1) {
    const parents = pyramidParents(child);
    if (parents && present[child] && (parents[0] === index || parents[1] === index)) return false;
  }
  return true;
}

export function pyramidPair(left: Card, right: Card): boolean {
  return left.rank + right.rank === 13;
}

export function pyramidKing(card: Card): boolean {
  return card.rank === 13;
}
