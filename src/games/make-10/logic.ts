interface Piece {
  value: number;
  text: string;
}

function nearTen(value: number): boolean {
  return Math.abs(value - 10) < 1e-6;
}

export function solveTen(numbers: readonly number[], additive = false): string | null {
  const walk = (items: Piece[]): string | null => {
    const only = items[0];
    if (items.length === 1 && only) return nearTen(only.value) ? only.text : null;
    for (let left = 0; left < items.length; left += 1) {
      for (let right = 0; right < items.length; right += 1) {
        if (left === right) continue;
        const a = items[left];
        const b = items[right];
        if (!a || !b) continue;
        const rest = items.filter((_, index) => index !== left && index !== right);
        const options: Piece[] = [
          { value: a.value + b.value, text: `(${a.text}+${b.text})` },
          { value: a.value - b.value, text: `(${a.text}-${b.text})` },
        ];
        if (!additive) {
          options.push({ value: a.value * b.value, text: `(${a.text}×${b.text})` });
          if (Math.abs(b.value) > 1e-9) options.push({ value: a.value / b.value, text: `(${a.text}÷${b.text})` });
        }
        for (const option of options) {
          const hit = walk([...rest, option]);
          if (hit) return hit;
        }
      }
    }
    return null;
  };
  return walk(numbers.map((value) => ({ value, text: String(value) })));
}

export function dealTen(rng: () => number = Math.random, additive = false): { numbers: number[]; sample: string } {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const numbers = Array.from({ length: 4 }, () => 1 + Math.floor(rng() * 9));
    const sample = solveTen(numbers, additive);
    if (sample) return { numbers, sample };
  }
  return { numbers: [1, 2, 3, 4], sample: '((1+2)+3)+4' };
}

export function evaluateTen(source: string): number | null {
  const tokens = source.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('x', '*').match(/\d+|[()+\-*/]/g);
  if (!tokens || tokens.join('') !== source.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('x', '*').replaceAll(' ', '')) return null;
  let cursor = 0;
  const peek = () => tokens[cursor];
  const pull = () => tokens[cursor++];
  const parseExpression = (): number | null => {
    let value = parseTerm();
    if (value === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = pull();
      const right = parseTerm();
      if (right === null) return null;
      value = op === '+' ? value + right : value - right;
    }
    return value;
  };
  const parseTerm = (): number | null => {
    let value = parseFactor();
    if (value === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = pull();
      const right = parseFactor();
      if (right === null || (op === '/' && right === 0)) return null;
      value = op === '*' ? value * right : value / right;
    }
    return value;
  };
  const parseFactor = (): number | null => {
    const token = peek();
    if (token === '(') {
      pull();
      const value = parseExpression();
      if (pull() !== ')') return null;
      return value;
    }
    if (!token || !/^\d+$/.test(token)) return null;
    pull();
    return Number(token);
  };
  const value = parseExpression();
  if (value === null || cursor !== tokens.length) return null;
  return value;
}

export function expressionNumbers(source: string): number[] {
  return (source.match(/\d+/g) ?? []).map(Number);
}

export function usesExactNumbers(source: string, numbers: readonly number[]): boolean {
  const used = expressionNumbers(source).sort((a, b) => a - b);
  const expected = numbers.slice().sort((a, b) => a - b);
  return used.length === expected.length && used.every((value, index) => value === expected[index]);
}
