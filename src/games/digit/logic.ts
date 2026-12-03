export function makeDigits(length: number, rng: () => number = Math.random): string {
  let text = '';
  for (let index = 0; index < length; index += 1) text += String(Math.floor(rng() * 10));
  return text;
}

export function showMs(length: number): number {
  return 700 + length * 280;
}

export function digitMatches(secret: string, entry: string, reverse = false): boolean {
  const target = reverse ? [...secret].reverse().join('') : secret;
  return entry === target;
}
