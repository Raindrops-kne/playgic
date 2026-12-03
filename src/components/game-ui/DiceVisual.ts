import { playSound } from './SoundManager';

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[32, 32]],
  2: [[18, 18], [46, 46]],
  3: [[18, 18], [32, 32], [46, 46]],
  4: [[18, 18], [46, 18], [18, 46], [46, 46]],
  5: [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]],
  6: [[18, 16], [18, 32], [18, 48], [46, 16], [46, 32], [46, 48]],
};

function svgEl(name: string): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

export function diceVisual(
  value: number,
  options: {
    held?: boolean;
    rolling?: boolean;
    disabled?: boolean;
    suggested?: boolean;
    landed?: boolean;
    onToggle?: () => void;
  } = {},
): HTMLButtonElement {
  const face = Math.min(6, Math.max(1, Math.round(value) || 1));
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'die';
  if (options.held) button.classList.add('held');
  if (options.suggested) button.classList.add('legal');
  if (options.rolling && !options.held) button.classList.add('is-rolling');
  if (options.landed && !options.held && !options.rolling) button.classList.add('is-land');
  button.disabled = !!options.disabled;
  button.setAttribute('aria-label', options.held ? `${face}の目、キープ中` : `${face}の目`);

  const svg = svgEl('svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', 'die-svg');
  svg.setAttribute('aria-hidden', 'true');

  const body = svgEl('rect');
  body.setAttribute('class', 'die-body');
  body.setAttribute('x', '3');
  body.setAttribute('y', '3');
  body.setAttribute('width', '58');
  body.setAttribute('height', '58');
  body.setAttribute('rx', '12');
  const shade = svgEl('path');
  shade.setAttribute('class', 'die-shade');
  shade.setAttribute('d', 'M14 52 Q32 58 52 46 L52 50 Q32 60 12 50 Z');
  const rim = svgEl('rect');
  rim.setAttribute('class', 'die-rim');
  rim.setAttribute('x', '7');
  rim.setAttribute('y', '7');
  rim.setAttribute('width', '50');
  rim.setAttribute('height', '50');
  rim.setAttribute('rx', '9');
  const gloss = svgEl('ellipse');
  gloss.setAttribute('class', 'die-gloss');
  gloss.setAttribute('cx', '24');
  gloss.setAttribute('cy', '16');
  gloss.setAttribute('rx', '14');
  gloss.setAttribute('ry', '7');
  svg.append(body, shade, rim, gloss);

  for (const [cx, cy] of PIPS[face] ?? PIPS[1]) {
    const pip = svgEl('circle');
    pip.setAttribute('cx', String(cx));
    pip.setAttribute('cy', String(cy));
    pip.setAttribute('r', '5.1');
    pip.setAttribute('class', 'die-pip');
    const glint = svgEl('circle');
    glint.setAttribute('cx', String(cx - 1.5));
    glint.setAttribute('cy', String(cy - 1.6));
    glint.setAttribute('r', '1.5');
    glint.setAttribute('class', 'die-glint');
    svg.append(pip, glint);
  }
  button.append(svg);

  if (options.held) {
    const badge = document.createElement('span');
    badge.className = 'die-keep';
    badge.textContent = 'KEEP';
    badge.setAttribute('aria-hidden', 'true');
    button.append(badge);
  }

  if (options.onToggle) {
    button.addEventListener('click', () => {
      playSound('click');
      options.onToggle?.();
    });
  }
  return button;
}
