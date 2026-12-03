import { pieceVisual, type PieceTone } from './PieceVisual';

export function boardCell(options: {
  lit?: boolean;
  legal?: boolean;
  piece?: PieceTone | null;
  ariaLabel: string;
  disabled?: boolean;
  onClick?: () => void;
}): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gcell';
  if (options.lit) button.classList.add('is-lit');
  if (options.legal) button.classList.add('is-legal');
  button.disabled = !!options.disabled;
  button.setAttribute('aria-label', options.ariaLabel);
  if (options.piece) button.append(pieceVisual(options.piece, { glow: !!options.lit }));
  if (options.onClick) button.addEventListener('click', options.onClick);
  return button;
}
