import { playSound } from './SoundManager';

const SUIT_NAME = ['スペード', 'ハート', 'ダイヤ', 'クラブ'] as const;
const SUIT_PATH = [
  'M12 2c-4.2 4.6-8 8.1-8 12.1a4.9 4.9 0 0 0 7.6 4.1c.3 1.3-.2 2.6-1.6 3.6h4c-1.4-1-1.9-2.3-1.6-3.6A4.9 4.9 0 0 0 20 14.1C20 10.1 16.2 6.6 12 2z',
  'M12 21.2 10.6 19.9C5.4 15.2 2 12.2 2 8.6 2 5.6 4.3 3.4 7.3 3.4c1.7 0 3.3.8 4.4 2.1 1.1-1.3 2.7-2.1 4.4-2.1C19.1 3.4 21.4 5.6 21.4 8.6c0 3.6-3.4 6.6-8.6 11.3L12 21.2z',
  'M12 2.2 21 12 12 21.8 3 12 12 2.2z',
  'M12 2.4c-1.7 1.7-2.8 3.3-2.8 5 0 1.2.6 2.2 1.6 2.8C9.2 10.7 8 12.2 8 14a3.4 3.4 0 0 0 3.5 3.4c.2 0 .4 0 .5-.1V17.4c-.8.3-1.4 1-1.6 2.2h5.2c-.2-1.2-.8-1.9-1.6-2.2v-.1c.1 0 .3.1.5.1A3.4 3.4 0 0 0 18 14c0-1.8-1.2-3.3-2.8-3.8 1-.6 1.6-1.6 1.6-2.8 0-1.7-1.1-3.3-2.8-5z',
] as const;
const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export interface PlayingCardFace {
  rank: number;
  suit: number;
}

function suitSvg(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

function paintSuit(svg: SVGSVGElement, suit: number): void {
  const path = svg.querySelector('path');
  path?.setAttribute('d', SUIT_PATH[suit] ?? SUIT_PATH[0]);
}

function cardBackArt(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 80 112');
  svg.setAttribute('class', 'pc-back-art');
  svg.setAttribute('aria-hidden', 'true');
  const frame = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  frame.setAttribute('x', '6');
  frame.setAttribute('y', '6');
  frame.setAttribute('width', '68');
  frame.setAttribute('height', '100');
  frame.setAttribute('rx', '8');
  frame.setAttribute('fill', 'none');
  frame.setAttribute('stroke', '#f3e6c4');
  frame.setAttribute('stroke-width', '1.6');
  const diamond = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  diamond.setAttribute('d', 'M40 22 L62 56 L40 90 L18 56 Z');
  diamond.setAttribute('fill', '#9a3412');
  diamond.setAttribute('stroke', '#f3e6c4');
  diamond.setAttribute('stroke-width', '1.4');
  const crest = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  crest.setAttribute('d', SUIT_PATH[0]);
  crest.setAttribute('transform', 'translate(28 44) scale(1)');
  crest.setAttribute('fill', '#f3e6c4');
  const shine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  shine.setAttribute('d', 'M14 18 L28 18 L16 40 Z');
  shine.setAttribute('fill', '#fff');
  shine.setAttribute('opacity', '0.18');
  svg.append(frame, diamond, crest, shine);
  return svg;
}

export function playingCard(
  card: PlayingCardFace | null,
  options: { faceDown?: boolean; selected?: boolean; reveal?: boolean; label?: string; empty?: boolean } = {},
): HTMLDivElement {
  const faceDown = !options.empty && (options.faceDown || !card);
  const red = !!card && (card.suit === 1 || card.suit === 2);
  const node = document.createElement('div');
  node.className = 'playing-card';
  if (red) node.classList.add('is-red');
  if (options.empty) node.classList.add('is-empty');
  if (options.selected) node.classList.add('is-selected');
  const rank = card ? (RANK[card.rank] ?? String(card.rank)) : '';
  const suitName = card ? (SUIT_NAME[card.suit] ?? 'スート') : '';
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', options.label ?? (faceDown || !card ? '裏向きのカード' : `${suitName}の${rank}`));

  const inner = document.createElement('div');
  inner.className = 'playing-card-inner';
  const face = document.createElement('div');
  face.className = 'playing-card-face';
  const back = document.createElement('div');
  back.className = 'playing-card-back';
  back.setAttribute('aria-hidden', 'true');
  back.append(cardBackArt());

  if (card && !faceDown) {
    const corner = (flipped: boolean) => {
      const block = document.createElement('div');
      block.className = flipped ? 'pc-corner is-flipped' : 'pc-corner';
      const text = document.createElement('span');
      text.textContent = rank;
      const mark = suitSvg();
      mark.classList.add('pc-suit');
      paintSuit(mark, card.suit);
      block.append(text, mark);
      return block;
    };
    const center = document.createElement('div');
    center.className = 'pc-center';
    const big = suitSvg();
    big.classList.add('pc-suit-lg');
    paintSuit(big, card.suit);
    center.append(big);
    face.append(corner(false), center, corner(true));
  }

  inner.append(face, back);
  node.append(inner);

  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (faceDown) node.classList.add('is-down');
  else if (options.reveal) {
    playSound('flip');
    if (!reduced) {
      node.classList.add('is-down');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => node.classList.remove('is-down'));
      });
    }
  }
  return node;
}

export function cardButton(
  card: PlayingCardFace | null,
  options: {
    faceDown?: boolean;
    selected?: boolean;
    reveal?: boolean;
    empty?: boolean;
    compact?: boolean;
    className?: string;
    disabled?: boolean;
    label?: string;
    onClick?: () => void;
  } = {},
): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = `card-btn${options.className ? ` ${options.className}` : ''}`;
  const face = playingCard(card, {
    faceDown: options.faceDown,
    selected: options.selected,
    reveal: options.reveal,
    empty: options.empty,
    label: options.label,
  });
  if (options.compact) face.classList.add('is-compact');
  node.append(face);
  if (options.disabled) node.disabled = true;
  if (options.onClick) node.addEventListener('click', options.onClick);
  return node;
}
