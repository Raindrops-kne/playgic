const PIPS: Record<number, Array<[number, number]>> = {
  1: [[1, 1]],
  2: [[0, 2], [2, 0]],
  3: [[0, 2], [1, 1], [2, 0]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]],
};

export function dieFace(value: number): HTMLElement {
  const face = document.createElement('span');
  face.className = 'die-pips';
  face.setAttribute('aria-hidden', 'true');
  const marks = new Set((PIPS[value] ?? PIPS[1]).map(([row, col]) => `${row}${col}`));
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const pip = document.createElement('i');
      pip.className = marks.has(`${row}${col}`) ? 'pip on' : 'pip';
      face.append(pip);
    }
  }
  return face;
}

export function renderDice(
  parent: HTMLElement,
  values: number[],
  options: {
    holds?: boolean[];
    interactive?: boolean;
    suggest?: boolean[];
    onToggle?: (index: number) => void;
  } = {},
): void {
  parent.replaceChildren();
  values.forEach((value, index) => {
    const die = document.createElement('button');
    die.type = 'button';
    die.className = 'die';
    if (options.holds?.[index]) die.classList.add('held');
    if (options.suggest?.[index]) die.classList.add('legal');
    die.disabled = !options.interactive;
    const held = options.holds?.[index] ? '、キープ中' : '';
    die.setAttribute('aria-label', `${value}の目${held}`);
    die.append(dieFace(value));
    if (options.onToggle) die.addEventListener('click', () => options.onToggle?.(index));
    parent.append(die);
  });
}
