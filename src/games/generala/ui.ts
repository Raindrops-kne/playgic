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
import {
  G_CATS,
  G_LABEL,
  aiGeneralaCategory,
  aiGeneralaHolds,
  doubleGenerala,
  generalaAward,
  generalaOpen,
  generalaTotal,
  instantGenerala,
  type GCat,
  type GSheet,
} from './logic';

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
    const sheets: [GSheet, GSheet] = [{}, {}];
    const bonus = [0, 0];
    let seat = 0;
    let dice = [1, 1, 1, 1, 1];
    let holds = [false, false, false, false, false];
    const festival = readRuleset() === 'variant';
    const maxRolls = festival ? 4 : 3;
    let rollsLeft = maxRolls;
    let used = 0;
    let rolled = false;
    const alive = () => life.alive(token);
    const human = (value: number) => mode === 'local' || value === 0;
    const status = el('p', 'status-line');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const columns = el('div', 'sheet-grid');
    root.replaceChildren(status, diceRow, actions, columns);

    const scoreOf = (owner: number) => generalaTotal(sheets[owner] ?? {}) + (bonus[owner] ?? 0);

    const finish = (heading: string) => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      saveResult({ win: scoreOf(0) > scoreOf(1) || heading.includes(names[0]), score: scoreOf(0), goal: 'high' });
      showResult({ heading, detail: `${names[0]} ${scoreOf(0)}点、${names[1]} ${scoreOf(1)}点`, onAgain: restart });
    };

    const special = (): boolean => {
      if (!rolled) return false;
      if (instantGenerala(dice, used) && sheets[seat].generala === undefined) {
        sheets[seat] = { ...sheets[seat], generala: 50 };
        paint();
        finish(`${seatName(mode, seat)}が1投目のジェネララで勝利`);
        return true;
      }
      if (doubleGenerala(sheets[seat], dice)) {
        bonus[seat] = (bonus[seat] ?? 0) + 100;
        paint();
        finish(`${seatName(mode, seat)}がダブルジェネララで勝利`);
        return true;
      }
      return false;
    };

    const assign = (category: GCat) => {
      sheets[seat] = { ...sheets[seat], [category]: generalaAward(category, dice, used, festival) };
      if (generalaOpen(sheets[0]).length === 0 && generalaOpen(sheets[1]).length === 0) {
        paint();
        const mine = scoreOf(0);
        const theirs = scoreOf(1);
        const names = [seatName(mode, 0), seatName(mode, 1)];
        finish(mine === theirs ? '引き分け' : mine > theirs ? `${names[0]}の勝ち` : `${names[1]}の勝ち`);
        return;
      }
      seat = seat === 0 ? 1 : 0;
      nextTurn();
    };

    const nextTurn = () => {
      dice = [1, 1, 1, 1, 1];
      holds = [false, false, false, false, false];
      rollsLeft = maxRolls;
      used = 0;
      rolled = false;
      paint();
      if (alive() && !human(seat)) void runAi();
    };

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = `${names[seat]}の番　${names[0]} ${scoreOf(0)}　${names[1]} ${scoreOf(1)}　${used === 0 ? '未投' : `${used}投目`}${maxRolls === 4 ? '　変則' : ''}`;
      renderDice(diceRow, dice, {
        holds,
        interactive: rolled && rollsLeft > 0 && human(seat),
        onToggle: (index) => {
          holds[index] = !holds[index];
          paint();
        },
      });
      if (!rolled) diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('pending'));
      actions.replaceChildren();
      if (human(seat) && rollsLeft > 0) {
        actions.append(
          button(rolled ? '残りの目を振る' : 'サイコロを振る', 'btn primary', () => {
            dice = dice.map((value, index) => (!rolled || !holds[index] ? rollFace() : value));
            rolled = true;
            used += 1;
            rollsLeft -= 1;
            announce(`${names[seat]}の出目 ${dice.join('、')}`);
            if (!special()) paint();
          }),
        );
      }
      columns.replaceChildren();
      for (const owner of [0, 1] as const) {
        const sheet = el('div', 'sheet');
        sheet.append(el('p', 'sheet-label', `${names[owner]}　${scoreOf(owner)}点`));
        for (const category of G_CATS) {
          const filled = sheets[owner][category];
          const preview = rolled && owner === seat && filled === undefined ? generalaAward(category, dice, used, festival) : null;
          const row = button('', preview === null ? 'cat' : 'cat legal', () => {
            if (preview === null || !human(seat)) return;
            assign(category);
          });
          row.disabled = preview === null;
          row.append(el('span', '', G_LABEL[category]), el('span', '', filled === undefined ? (preview === null ? '—' : String(preview)) : String(filled)));
          sheet.append(row);
        }
        columns.append(sheet);
      }
    };

    async function runAi(): Promise<void> {
      await playAiBeat({ alive, sound: 'dice', tone: 'calm', aim: () => root.querySelector('.die') });
      if (!alive()) return;
      dice = dice.map(() => rollFace());
      rolled = true;
      used = 1;
      rollsLeft = maxRolls - 1;
      if (special()) return;
      paint();
      while (rollsLeft > 0 && alive()) {
        await sleep(680);
        holds = aiGeneralaHolds(dice);
        if (holds.every(Boolean)) break;
        dice = dice.map((value, index) => (holds[index] ? value : rollFace()));
        used += 1;
        rollsLeft -= 1;
        if (special()) return;
        paint();
      }
      if (!alive()) return;
      await sleep(480);
      assign(aiGeneralaCategory(dice, sheets[seat], used));
    }

    paint();
    refreshRecord();
  }
}
