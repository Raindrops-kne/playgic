export const MEMORY_GLYPHS = ['★', '●', '▲', '◆', '♥', '♠', '✦', '✚', '☾', '☂', '♬', '⚑'] as const;

export interface MemoryLayout {
  symbols: number[];
  cols: number;
  rows: number;
}

export function dealMemory(pairs: number, cols: number, rng: () => number = Math.random): MemoryLayout {
  const symbols = Array.from({ length: pairs }, (_, index) => [index, index]).flat();
  for (let index = symbols.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = symbols[index]!;
    symbols[index] = symbols[swap]!;
    symbols[swap] = current;
  }
  return { symbols, cols, rows: symbols.length / cols };
}

export function knownPair(memory: ReadonlyMap<number, number[]>, hidden: readonly boolean[]): [number, number] | null {
  for (const indexes of memory.values()) {
    const open = indexes.filter((index) => hidden[index]);
    const first = open[0];
    const second = open[1];
    if (first !== undefined && second !== undefined) return [first, second];
  }
  return null;
}
