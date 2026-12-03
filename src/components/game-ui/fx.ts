import { playSound, type SoundName } from './SoundManager';

function reducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hostOf(node: Element): HTMLElement {
  const host = node as HTMLElement;
  host.classList.add('fx-host');
  return host;
}

export function flash(node: Element | null, sound: SoundName = 'deal'): void {
  if (!node) return;
  node.classList.remove('fx-flash');
  void (node as HTMLElement).offsetWidth;
  node.classList.add('fx-flash');
  playSound(sound);
}

export function ripple(node: Element | null): void {
  if (!node) return;
  node.classList.remove('fx-ripple');
  void (node as HTMLElement).offsetWidth;
  node.classList.add('fx-ripple');
  playSound('click');
}

export function popScore(node: Element | null, text: string): void {
  if (!node) return;
  playSound('score');
  if (reducedMotion()) return;
  const host = hostOf(node);
  host.querySelectorAll('.fx-pop').forEach((item) => item.remove());
  const pop = document.createElement('span');
  pop.className = 'fx-pop';
  pop.textContent = text;
  pop.setAttribute('aria-hidden', 'true');
  host.append(pop);
  pop.addEventListener('animationend', () => pop.remove());
}

export function spark(node: Element | null, sound: SoundName = 'capture'): void {
  if (!node) return;
  playSound(sound);
  if (reducedMotion()) return;
  const host = hostOf(node);
  for (let index = 0; index < 7; index += 1) {
    const bit = document.createElement('i');
    bit.className = 'fx-spark';
    const angle = (Math.PI * 2 * index) / 7;
    bit.style.setProperty('--fx-x', `${Math.cos(angle) * 22}px`);
    bit.style.setProperty('--fx-y', `${Math.sin(angle) * 16}px`);
    bit.setAttribute('aria-hidden', 'true');
    host.append(bit);
    bit.addEventListener('animationend', () => bit.remove());
  }
}
