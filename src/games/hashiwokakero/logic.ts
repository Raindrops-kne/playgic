export interface Island {
  r: number;
  c: number;
  need: number;
}

export interface Bridge {
  a: number;
  b: number;
  count: 1 | 2;
}

export const HASHI_STAGES: ReadonlyArray<{ name: string; islands: Island[] }> = [
  {
    name: '十字路',
    islands: [
      { r: 0, c: 0, need: 2 }, { r: 0, c: 2, need: 3 }, { r: 0, c: 4, need: 2 },
      { r: 2, c: 0, need: 3 }, { r: 2, c: 2, need: 4 }, { r: 2, c: 4, need: 3 },
      { r: 4, c: 0, need: 2 }, { r: 4, c: 2, need: 3 }, { r: 4, c: 4, need: 2 },
    ],
  },
  {
    name: '二重橋',
    islands: [
      { r: 0, c: 0, need: 2 },
      { r: 0, c: 3, need: 4 },
      { r: 0, c: 5, need: 1 },
      { r: 2, c: 3, need: 1 },
    ],
  },
];

function keyOf(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function bridgeBetween(bridges: readonly Bridge[], a: number, b: number): Bridge | undefined {
  const key = keyOf(a, b);
  return bridges.find((bridge) => keyOf(bridge.a, bridge.b) === key);
}

function aligned(islands: readonly Island[], a: number, b: number): boolean {
  const left = islands[a];
  const right = islands[b];
  if (!left || !right || a === b) return false;
  return left.r === right.r || left.c === right.c;
}

function between(islands: readonly Island[], a: number, b: number): boolean {
  const left = islands[a]!;
  const right = islands[b]!;
  return islands.some((island, index) => {
    if (index === a || index === b) return false;
    if (left.r === right.r && island.r === left.r) {
      return island.c > Math.min(left.c, right.c) && island.c < Math.max(left.c, right.c);
    }
    if (left.c === right.c && island.c === left.c) {
      return island.r > Math.min(left.r, right.r) && island.r < Math.max(left.r, right.r);
    }
    return false;
  });
}

export function crosses(islands: readonly Island[], bridges: readonly Bridge[], a: number, b: number): boolean {
  const left = islands[a]!;
  const right = islands[b]!;
  const horizontal = left.r === right.r;
  for (const bridge of bridges) {
    const one = islands[bridge.a]!;
    const two = islands[bridge.b]!;
    const otherHorizontal = one.r === two.r;
    if (horizontal === otherHorizontal) continue;
    const h1 = horizontal ? left : one;
    const h2 = horizontal ? right : two;
    const v1 = horizontal ? one : left;
    const v2 = horizontal ? two : right;
    const row = h1.r;
    const col = v1.c;
    const crossesRow = col > Math.min(h1.c, h2.c) && col < Math.max(h1.c, h2.c);
    const crossesCol = row > Math.min(v1.r, v2.r) && row < Math.max(v1.r, v2.r);
    if (crossesRow && crossesCol) return true;
  }
  return false;
}

export function canBridge(islands: readonly Island[], bridges: readonly Bridge[], a: number, b: number): boolean {
  if (!aligned(islands, a, b) || between(islands, a, b) || crosses(islands, bridges, a, b)) return false;
  const used = (index: number) => bridges.reduce((sum, bridge) => sum + (bridge.a === index || bridge.b === index ? bridge.count : 0), 0);
  const current = bridgeBetween(bridges, a, b)?.count ?? 0;
  return used(a) - current < islands[a]!.need && used(b) - current < islands[b]!.need;
}

export function toggleBridge(islands: readonly Island[], bridges: readonly Bridge[], a: number, b: number): Bridge[] | null {
  if (!aligned(islands, a, b) || between(islands, a, b)) return null;
  const current = bridgeBetween(bridges, a, b)?.count ?? 0;
  const rest = bridges.filter((bridge) => keyOf(bridge.a, bridge.b) !== keyOf(a, b));
  if (current === 2) return rest;
  const next = (current + 1) as 1 | 2;
  if (crosses(islands, rest, a, b)) return null;
  const used = (index: number) => rest.reduce((sum, bridge) => sum + (bridge.a === index || bridge.b === index ? bridge.count : 0), 0);
  if (used(a) + next > islands[a]!.need || used(b) + next > islands[b]!.need) return current === 0 ? null : rest;
  return [...rest, { a, b, count: next }];
}

export function festivalBridge(islands: readonly Island[], bridges: readonly Bridge[]): Bridge[] {
  let next = bridges.map((bridge) => ({ ...bridge }));
  for (let guard = 0; guard < islands.length; guard += 1) {
    const used = islands.map(() => 0);
    for (const bridge of next) {
      used[bridge.a] = (used[bridge.a] ?? 0) + bridge.count;
      used[bridge.b] = (used[bridge.b] ?? 0) + bridge.count;
    }
    let added = false;
    for (let left = 0; left < islands.length && !added; left += 1) {
      if ((islands[left]?.need ?? 0) - (used[left] ?? 0) !== 1) continue;
      const options: number[] = [];
      for (let right = 0; right < islands.length; right += 1) {
        if (right === left) continue;
        if ((islands[right]?.need ?? 0) - (used[right] ?? 0) < 1) continue;
        if ((bridgeBetween(next, left, right)?.count ?? 0) >= 2) continue;
        if (!canBridge(islands, next, left, right)) continue;
        options.push(right);
      }
      if (options.length !== 1) continue;
      const toggled = toggleBridge(islands, next, left, options[0]!);
      if (!toggled) continue;
      next = toggled;
      added = true;
    }
    if (!added) break;
  }
  return next;
}

export function hashiConnected(islands: readonly Island[], bridges: readonly Bridge[]): boolean {
  if (!islands.length) return false;
  const parent = islands.map((_, index) => index);
  const find = (index: number): number => (parent[index] === index ? index : (parent[index] = find(parent[index]!)));
  for (const bridge of bridges) {
    const left = find(bridge.a);
    const right = find(bridge.b);
    if (left !== right) parent[left] = right;
  }
  const root = find(0);
  return islands.every((_, index) => find(index) === root);
}

export function hashiSolved(islands: readonly Island[], bridges: readonly Bridge[]): boolean {
  const used = islands.map(() => 0);
  for (const bridge of bridges) {
    used[bridge.a] = (used[bridge.a] ?? 0) + bridge.count;
    used[bridge.b] = (used[bridge.b] ?? 0) + bridge.count;
  }
  return islands.every((island, index) => used[index] === island.need) && hashiConnected(islands, bridges);
}
