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

export function pyramidPair(left: Card, right: Card, sum = 13): boolean {
  return left.rank + right.rank === sum;
}

export function nextPyramidClear(
  present: readonly boolean[],
  pyramid: readonly (Card | null | undefined)[],
  waste: readonly Card[],
): Array<number | 'waste'> {
  const open: Array<number | 'waste'> = [];
  present.forEach((on, index) => {
    if (on && pyramid[index] && pyramidExposed(present, index)) open.push(index);
  });
  if (waste[0]) open.push('waste');
  const cardOf = (index: number | 'waste') => (index === 'waste' ? waste[0] : pyramid[index]);
  for (const index of open) {
    const card = cardOf(index);
    if (card && pyramidKing(card, 13)) return [index];
  }
  for (let left = 0; left < open.length; left += 1) {
    for (let right = left + 1; right < open.length; right += 1) {
      const a = cardOf(open[left]!);
      const b = cardOf(open[right]!);
      if (a && b && pyramidPair(a, b, 13)) return [open[left]!, open[right]!];
    }
  }
  return [];
}

export function pyramidKing(card: Card, sum = 13): boolean {
  return card.rank === sum;
}
