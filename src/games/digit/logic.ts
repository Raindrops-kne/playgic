export function makeDigits(length: number, rng: () => number = Math.random): string {
  let text = '';
  for (let index = 0; index < length; index += 1) text += String(Math.floor(rng() * 10));
  return text;
}

export function showMs(length: number): number {
  return 700 + length * 280;
}
