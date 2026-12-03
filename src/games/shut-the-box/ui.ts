import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  rollFace,
  saveResult,
  seatName,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import { chooseCombo, combinations, extendable, oneDieAllowed } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  const restart = () => {
    hideResult();
    void match(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  onRuleset(() => restart());
  restart();

  async function match(token: number): Promise<void> {
    const alive = () => life.alive(token);
    const status = el('p', 'status-line');
    const tiles = el('div', 'tile-row');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const festival = readRuleset() === 'variant';
    const maxTile = 9;
    root.replaceChildren(status, tiles, diceRow, actions);

    const round = async (owner: number): Promise<number> => {
      let open = Array.from({ length: maxTile }, (_, index) => index + 1);
      let dice: number[] = [];
      let target = 0;
      let selected: number[] = [];
      let useOne = false;
      let result: number | null = null;
      const human = mode === 'local' || owner === 0;
      const names = [seatName(mode, 0), seatName(mode, 1)];

      const sumOpen = () => open.reduce((total, value) => total + value, 0);

      const paint = () => {
        if (!alive()) return;
        const hints = target ? extendable(open, target, selected) : [];
        const picked = selected.reduce((total, value) => total + value, 0);
        status.textContent = `${names[owner]}の番　${target ? `出目 ${target}` : '未ロール'}　選択 ${picked}　残り ${sumOpen()}${festival ? '　変則' : ''}`;
        tiles.replaceChildren();
        for (let number = 1; number <= maxTile; number += 1) {
          const up = open.includes(number);
          const tile = button(String(number), 'tile puzzle-num', () => {
            if (!up || target === 0) return;
            selected = selected.includes(number) ? selected.filter((value) => value !== number) : selected.concat(number);
            paint();
          });
          if (!up) tile.classList.add('down');
          if (selected.includes(number)) tile.classList.add('is-on');
          else if (hints.includes(number)) tile.classList.add('legal');
          tile.disabled = !human || !up || target === 0;
          tiles.append(tile);
        }
        const pending = useOne ? 1 : festival ? 3 : 2;
        renderDice(diceRow, dice.length ? dice : Array.from({ length: pending }, () => 1), { interactive: false });
        if (dice.length === 0) diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('pending'));
        actions.replaceChildren();
        if (!human || result !== null) return;
        if (target === 0) {
          if (oneDieAllowed(open)) {
            const choice = el('label', 'check');
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = useOne;
            input.addEventListener('change', () => {
              useOne = input.checked;
            });
            choice.append(input, document.createTextNode('サイコロ1個'));
            actions.append(choice);
          }
          actions.append(button('振る', 'btn primary', () => void throwDice()));
          return;
        }
        const confirm = button('この札を倒す', 'btn primary', () => apply());
        confirm.disabled = picked !== target;
        actions.append(confirm);
      };

      const stop = (score: number) => {
        result = score;
        paint();
      };

      const apply = () => {
        const picked = selected.reduce((total, value) => total + value, 0);
        if (picked !== target) return;
        open = open.filter((value) => !selected.includes(value));
        selected = [];
        target = 0;
        dice = [];
        useOne = oneDieAllowed(open);
        if (open.length === 0) {
          stop(0);
          return;
        }
        paint();
        if (!human) void throwDice();
      };

      const throwDice = async () => {
        if (result !== null) return;
        const count = useOne && oneDieAllowed(open) ? 1 : festival ? 3 : 2;
        dice = Array.from({ length: count }, () => rollFace());
        target = dice.reduce((total, value) => total + value, 0);
        selected = [];
        paint();
        if (combinations(open, target).length === 0) {
          await sleep(550);
          stop(sumOpen());
          return;
        }
        if (!human) {
          await playAiBeat({
            alive,
            sound: 'dice',
            tone: 'calm',
            aim: () => diceRow,
            act: () => {
              selected = chooseCombo(open, target);
              paint();
            },
          });
          if (alive()) apply();
        }
      };

      paint();
      if (!human) void throwDice();
      while (result === null && alive()) await sleep(40);
      return result ?? sumOpen();
    };

    const first = await round(0);
    if (!alive()) return;
    const second = await round(1);
    if (!alive()) return;
    const names = [seatName(mode, 0), seatName(mode, 1)];
    const shut = first === 0;
    const heading = first === second ? (shut ? '両者 Shut the Box' : '引き分け') : first < second ? `${names[0]}の勝ち` : `${names[1]}の勝ち`;
    saveResult({ win: first < second || (shut && second !== 0), score: first, goal: 'low' });
    showResult({
      heading: shut && first <= second ? 'Shut the Box!' : heading,
      detail: `${names[0]} 残${first}　${names[1]} 残${second}`,
      onAgain: restart,
    });
    refreshRecord();
  }
}
