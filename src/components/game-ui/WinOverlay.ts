export function renderWinOverlay(
  panel: HTMLElement,
  options: {
    heading: string;
    detail: string;
    celebrate: boolean;
    onAgain: () => void;
    onCopy: (button: HTMLButtonElement) => void;
  },
): void {
  panel.replaceChildren();
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const confetti = document.createElement('div');
  confetti.className = 'confetti';
  confetti.setAttribute('aria-hidden', 'true');
  if (options.celebrate && !reduced) {
    const colors = ['#9a3412', '#1c1917', '#a16207', '#f3e6c4', '#fff'];
    for (let index = 0; index < 36; index += 1) {
      const bit = document.createElement('i');
      bit.className = 'confetti-bit';
      bit.style.left = `${(index * 17) % 100}%`;
      bit.style.animationDelay = `${(index % 8) * 0.05}s`;
      bit.style.background = colors[index % colors.length] ?? '#f3e6c4';
      confetti.append(bit);
    }
  }

  const glow = document.createElement('div');
  glow.className = 'win-glow';
  glow.setAttribute('aria-hidden', 'true');
  const card = document.createElement('div');
  card.className = 'win-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', options.heading);
  const heading = document.createElement('h2');
  heading.className = 'end-title';
  heading.textContent = options.heading;
  const detail = document.createElement('p');
  detail.className = 'end-detail';
  detail.textContent = options.detail;
  const actions = document.createElement('div');
  actions.className = 'end-actions';
  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'btn primary';
  again.textContent = 'もう一度遊ぶ';
  again.addEventListener('click', () => options.onAgain());
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'btn';
  copy.textContent = '結果をコピー';
  copy.addEventListener('click', () => options.onCopy(copy));
  actions.append(again, copy);
  card.append(heading, detail, actions);
  panel.append(confetti, ...(options.celebrate && !reduced ? [glow] : []), card);
  again.focus();
}
