export type PieceTone = 'dark' | 'light' | 'gold';
export type PieceMotion = 'flip' | 'land';

const TONE = {
  dark: { hi: '#d6d3d1', mid: '#57534e', lo: '#1c1917', rim: '#0c0a09' },
  light: { hi: '#ffffff', mid: '#f5f5f4', lo: '#a8a29e', rim: '#292524' },
  gold: { hi: '#fff8dc', mid: '#f0c14a', lo: '#a16207', rim: '#78350f' },
} as const;

function svgEl(name: string): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

export function pieceVisual(tone: PieceTone, options: { glow?: boolean; motion?: PieceMotion } = {}): HTMLSpanElement {
  const node = document.createElement('span');
  node.className = `piece piece-${tone}`;
  if (options.glow) node.classList.add('is-glow');
  if (options.motion === 'flip') node.classList.add('is-flip');
  if (options.motion === 'land') node.classList.add('is-land');
  node.setAttribute('aria-hidden', 'true');

  const ink = TONE[tone];
  const svg = svgEl('svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  const rim = svgEl('circle');
  rim.setAttribute('cx', '32');
  rim.setAttribute('cy', '33');
  rim.setAttribute('r', '27');
  rim.setAttribute('fill', ink.rim);
  const body = svgEl('circle');
  body.setAttribute('cx', '32');
  body.setAttribute('cy', '31');
  body.setAttribute('r', '25');
  body.setAttribute('fill', ink.mid);
  const shade = svgEl('ellipse');
  shade.setAttribute('cx', '32');
  shade.setAttribute('cy', '40');
  shade.setAttribute('rx', '20');
  shade.setAttribute('ry', '12');
  shade.setAttribute('fill', ink.lo);
  shade.setAttribute('opacity', '0.55');
  const face = svgEl('ellipse');
  face.setAttribute('cx', '32');
  face.setAttribute('cy', '28');
  face.setAttribute('rx', '20');
  face.setAttribute('ry', '16');
  face.setAttribute('fill', ink.hi);
  face.setAttribute('opacity', '0.92');
  const ring = svgEl('circle');
  ring.setAttribute('cx', '32');
  ring.setAttribute('cy', '31');
  ring.setAttribute('r', '18');
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', ink.lo);
  ring.setAttribute('stroke-width', '1.4');
  ring.setAttribute('opacity', '0.45');
  const glint = svgEl('ellipse');
  glint.setAttribute('cx', '23');
  glint.setAttribute('cy', '22');
  glint.setAttribute('rx', '7');
  glint.setAttribute('ry', '4');
  glint.setAttribute('fill', '#fff');
  glint.setAttribute('opacity', tone === 'dark' ? '0.28' : '0.72');
  svg.append(rim, body, shade, face, ring, glint);
  node.append(svg);
  return node;
}
