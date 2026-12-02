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
import {
  CATEGORIES,
  Y_LABEL,
  aiHolds,
  aiPickCategory,
  categoryScore,
  sheetFull,
  totalScore,
  upperBonus,
  upperTotal,
  type YCat,
  type YSheet,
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
  restart();

  async function game(token: number): Promise<void> {
    const sheets: [YSheet, YSheet] = [{}, {}];
    let seat = 0;
    let dice = [1, 1, 1, 1, 1];
    let holds = [false, false, false, false, false];
    let rolls = 3;
    let rolled = false;
    const alive = () => life.alive(token);
    const human = (value: number) => mode === 'local' || value === 0;
    const status = el('p', 'status-line');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const columns = el('div', 'sheet-grid');
    root.replaceChildren(status, diceRow, actions, columns);

    const finish = () => {
      const mine = totalScore(sheets[0]);
      const theirs = totalScore(sheets[1]);
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const heading = mine === theirs ? '引き分け' : mine > theirs ? `${names[0]}の勝ち` : `${names[1]}の勝ち`;
      saveResult({ win: mine > theirs, score: mine, goal: 'high' });
      showResult({ heading, detail: `${names[0]} ${mine}点、${names[1]} ${theirs}点`, onAgain: restart });
    };

    const assign = (category: YCat) => {
      sheets[seat] = { ...sheets[seat], [category]: categoryScore(category, dice) };
      if (sheetFull(sheets[0]) && sheetFull(sheets[1])) {
        paint();
        finish();
        return;
      }
      seat = seat === 0 ? 1 : 0;
      dice = [1, 1, 1, 1, 1];
      holds = [false, false, false, false, false];
      rolls = 3;
      rolled = false;
      paint();
      if (alive() && !human(seat)) void runAi();
    };

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = `${names[seat]}の番　${names[0]} ${totalScore(sheets[0])}　${names[1]} ${totalScore(sheets[1])}　残り${rolls}回`;
      renderDice(diceRow, dice, {
        holds,
        interactive: rolled && rolls > 0 && human(seat),
        onToggle: (index) => {
          if (!rolled || rolls === 0 || !human(seat)) return;
          holds[index] = !holds[index];
          paint();
        },
      });
      if (!rolled) diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('pending'));
      actions.replaceChildren();
      if (human(seat) && rolls > 0) {
        actions.append(
          button(rolled ? '残りの目を振る' : 'サイコロを振る', 'btn primary', () => {
            dice = dice.map((value, index) => (!rolled || !holds[index] ? rollFace() : value));
            rolled = true;
            rolls -= 1;
            announce(`${names[seat]}の出目 ${dice.join('、')}`);
            paint();
          }),
        );
      }
      columns.replaceChildren();
      for (const owner of [0, 1] as const) {
        const sheet = el('div', 'sheet');
        sheet.append(el('p', 'sheet-label', names[owner]));
        for (const category of CATEGORIES) {
          const filled = sheets[owner][category];
          const preview = rolled && owner === seat && filled === undefined ? categoryScore(category, dice) : null;
          const row = button('', preview === null ? 'cat' : 'cat legal', () => {
            if (preview === null || !human(seat)) return;
            assign(category);
          });
          row.disabled = preview === null;
          row.append(el('span', '', Y_LABEL[category]), el('span', '', filled === undefined ? (preview === null ? '—' : String(preview)) : String(filled)));
          sheet.append(row);
        }
        sheet.append(el('p', 'sheet-note', `上段 ${upperTotal(sheets[owner])} / 63　ボーナス ${upperBonus(sheets[owner])}`));
        columns.append(sheet);
      }
    };

    async function runAi(): Promise<void> {
      await sleep(280);
      if (!alive()) return;
      dice = dice.map(() => rollFace());
      rolled = true;
      rolls = 2;
      paint();
      while (rolls > 0 && alive()) {
        await sleep(380);
        holds = aiHolds(dice, sheets[seat]);
        if (holds.every(Boolean)) break;
        dice = dice.map((value, index) => (holds[index] ? value : rollFace()));
        rolls -= 1;
        paint();
      }
      if (!alive()) return;
      await sleep(240);
      assign(aiPickCategory(dice, sheets[seat]));
    }

    paint();
    refreshRecord();
  }
}
