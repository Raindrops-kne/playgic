import { el } from './shell';

export function seedBed(count: number, seedClass = 'seed', maxVisible = 12): HTMLElement {
  const bed = el('span', 'seed-bed');
  bed.setAttribute('aria-hidden', 'true');
  const shown = Math.min(Math.max(count, 0), maxVisible);
  for (let index = 0; index < shown; index += 1) bed.append(el('i', seedClass));
  return bed;
}

export function countBadge(text: string | number): HTMLElement {
  return el('span', 'count-badge', String(text));
}

export function stockClass(count: number): string {
  if (count <= 0) return 'btn deck deck-0';
  if (count < 8) return 'btn deck deck-1';
  if (count < 18) return 'btn deck deck-2';
  if (count < 32) return 'btn deck deck-3';
  return 'btn deck deck-4';
}

export function wasteClass(count: number, extra = ''): string {
  const layers = count <= 1 ? 0 : count < 6 ? 1 : count < 14 ? 2 : 3;
  return `pcard deck deck-${layers}${extra}`;
}

export function chipTray(label: string, amount: number, seedClass = 'seed', maxVisible = 8, badge: string | number = amount): HTMLElement {
  const tray = el('div', 'chip-tray');
  tray.append(el('span', 'chip-label', label), seedBed(amount, seedClass, maxVisible), countBadge(badge));
  return tray;
}
