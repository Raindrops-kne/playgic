import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import {
  announce,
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
import { onRuleset, readRuleset } from '../shared/ruleset';
import { pigHold } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  const restart = () => {
    hideResult();
    void game(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  onRuleset(() => restart());
  restart();

  async function game(token: number): Promise<void> {
    const festival = readRuleset() === 'variant';
    const goal = 100;
    const totals = [0, 0];
    let seat = 0;
    let turn = 0;
    let face = 1;
    let shown = false;
    const alive = () => life.alive(token);
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, diceRow, actions);

    const finish = (winner: number) => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      saveResult({ win: winner === 0, score: totals[0], goal: 'high' });
      showResult({
        heading: `${names[winner]}の勝ち`,
        detail: `${names[0]} ${totals[0]}点、${names[1]} ${totals[1]}点`,
        onAgain: restart,
      });
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = `${names[seat]}の番　ターン ${turn}点　${names[0]} ${totals[0]}　${names[1]} ${totals[1]}　目標 ${goal}${festival ? '　変則' : ''}`;
      renderDice(diceRow, [face], { interactive: false });
      if (!shown) diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('pending'));
      actions.replaceChildren();
      if (!human()) return;
      const roll = button('振る', 'btn primary', () => void rollOnce());
      const hold = button('この点で降りる', 'btn legal', () => bank());
      hold.disabled = turn <= 0;
      actions.append(roll, hold);
    };

    const bank = () => {
      totals[seat] = (totals[seat] ?? 0) + turn;
      turn = 0;
      if ((totals[seat] ?? 0) >= goal) {
        paint();
        finish(seat);
        return;
      }
      seat = seat === 0 ? 1 : 0;
      shown = false;
      paint();
      if (alive() && !human()) void runAi();
    };

    const rollOnce = async () => {
      face = rollFace();
      shown = true;
      if (face === 1) {
        turn = 0;
        announce(`${seatName(mode, seat)}は1。ターンの点は0になります`);
        paint();
        await sleep(450);
        if (!alive()) return;
        seat = seat === 0 ? 1 : 0;
        shown = false;
        paint();
        if (!human()) void runAi();
        return;
      }
      turn += face;
      if (festival && face === 6) turn *= 2;
      announce(`${face}、ターン ${turn}点`);
      paint();
    };

    async function runAi(): Promise<void> {
      while (alive() && !human()) {
        await playAiBeat({
          alive,
          sound: 'dice',
          tone: 'calm',
          aim: () => diceRow.querySelector('.die'),
        });
        if (!alive()) return;
        await rollOnce();
        if (human() || (totals[seat] ?? 0) >= goal) return;
        if (pigHold(totals[seat] ?? 0, turn, goal)) {
          bank();
          return;
        }
      }
    }

    paint();
    refreshRecord();
  }
}
