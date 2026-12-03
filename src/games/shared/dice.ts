import { diceVisual } from '../../components/game-ui/DiceVisual';
import { playSound } from '../../components/game-ui/SoundManager';

export function renderDice(
  parent: HTMLElement,
  values: number[],
  options: {
    holds?: boolean[];
    interactive?: boolean;
    suggest?: boolean[];
    rolling?: boolean;
    landed?: boolean;
    onToggle?: (index: number) => void;
  } = {},
): void {
  parent.replaceChildren();
  if (options.rolling) playSound('dice');
  values.forEach((value, index) => {
    parent.append(
      diceVisual(value, {
        held: !!options.holds?.[index],
        rolling: !!options.rolling,
        landed: !!options.landed,
        disabled: !options.interactive,
        suggested: !!options.suggest?.[index],
        onToggle: options.onToggle ? () => options.onToggle?.(index) : undefined,
      }),
    );
  });
}
