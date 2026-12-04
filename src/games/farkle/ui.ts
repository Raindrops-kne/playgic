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
  paced,
  sleep,
  type PlayMode,
} from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { FARKLE_GOAL, bestSelection, hasScoringDice, scoreDice, shouldBank } from './logic';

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
    const totals = [0, 0];
    let seat = 0;
    let turnScore = 0;
    let remaining = 6;
    let pool: number[] = [];
    let picked: boolean[] = [];
    let phase: 'need' | 'choose' = 'need';
    const alive = () => life.alive(token);
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const diceRow = el('div', 'dice-row');
    const festival = readRuleset() === 'variant';
    const goal = FARKLE_GOAL;
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, diceRow, actions);

    const names = () => [seatName(mode, 0), seatName(mode, 1)];

    const finish = () => {
      const winner = (totals[0] ?? 0) >= goal ? 0 : 1;
      saveResult({ win: winner === 0, score: totals[0], goal: 'high' });
      showResult({
        heading: `${names()[winner]}の勝ち`,
        detail: `${names()[0]} ${totals[0]}点、${names()[1]} ${totals[1]}点`,
        onAgain: restart,
      });
    };

    const selection = () => pool.filter((_, index) => picked[index]);

    const paint = () => {
      if (!alive()) return;
      const selectedScore = scoreDice(selection());
      status.textContent = `${names()[seat]}の番　ターン ${turnScore}点　${names()[0]} ${totals[0]}　${names()[1]} ${totals[1]}　目標 ${goal.toLocaleString('ja-JP')}${festival ? '　変則' : ''}`;
      const suggestion = bestSelection(pool)?.indexes ?? [];
      renderDice(diceRow, pool.length ? pool : [1, 1, 1, 1, 1, 1], {
        holds: picked,
        suggest: pool.map((_, index) => suggestion.includes(index) && !picked[index]),
        interactive: phase === 'choose' && human(),
        onToggle: (index) => {
          picked[index] = !picked[index];
          paint();
        },
      });
      if (phase === 'need') diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('pending'));
      actions.replaceChildren();
      if (!human()) return;
      if (phase === 'need') {
        actions.append(button(`${remaining}個を振る`, 'btn primary', () => roll()));
        return;
      }
      const keep = button(selectedScore ? `キープして振る（${selectedScore}）` : '役になる目を選ぶ', 'btn primary', () => keepAndRoll(selectedScore ?? 0));
      keep.disabled = selectedScore === null;
      const bank = button('得点を確定', 'btn', () => bankScore(selectedScore));
      bank.disabled = turnScore <= 0 && selectedScore === null;
      actions.append(keep, bank);
    };

    const pass = (farkle: boolean) => {
      if (farkle) announce(`${names()[seat]}はファーケル。ターンの点は0です`);
      turnScore = 0;
      remaining = 6;
      pool = [];
      picked = [];
      phase = 'need';
      seat = seat === 0 ? 1 : 0;
      paint();
      if (alive() && !human()) void runAi();
    };

    const roll = () => {
      pool = Array.from({ length: remaining }, () => rollFace());
      picked = pool.map(() => false);
      phase = 'choose';
      if (!hasScoringDice(pool)) {
        paint();
        window.setTimeout(() => {
          if (alive()) pass(true);
        }, paced(720));
        return;
      }
      paint();
    };

    const keepAndRoll = (selectedScore: number) => {
      const kept = picked.filter(Boolean).length;
      const hot = festival && kept === pool.length;
      turnScore += selectedScore * (hot ? 2 : 1);
      remaining = kept === pool.length ? 6 : pool.length - kept;
      pool = [];
      picked = [];
      phase = 'need';
      announce(`ターン ${turnScore}点。残りダイス ${remaining}`);
      paint();
    };

    const bankScore = (selectedScore: number | null) => {
      if (selectedScore) turnScore += selectedScore;
      totals[seat] = (totals[seat] ?? 0) + turnScore;
      const banked = totals[seat] ?? 0;
      turnScore = 0;
      if (banked >= goal) {
        paint();
        finish();
        return;
      }
      pass(false);
    };

    async function runAi(): Promise<void> {
      let left = 6;
      let running = 0;
      while (alive() && !human()) {
        await playAiBeat({ alive, sound: 'dice', tone: 'calm', aim: () => root.querySelector('.die') });
        pool = Array.from({ length: left }, () => rollFace());
        picked = pool.map(() => false);
        phase = 'choose';
        paint();
        if (!hasScoringDice(pool)) {
          await sleep(640);
          pass(true);
          return;
        }
        const best = bestSelection(pool);
        if (!best) {
          pass(true);
          return;
        }
        picked = pool.map((_, index) => best.indexes.includes(index));
        paint();
        await sleep(560);
        running += best.score;
        turnScore = running;
        left = best.indexes.length === pool.length ? 6 : pool.length - best.indexes.length;
        if ((totals[seat] ?? 0) + running >= goal || shouldBank(totals[seat] ?? 0, running, left)) {
          bankScore(null);
          return;
        }
        phase = 'need';
        pool = [];
        paint();
      }
    }

    paint();
    refreshRecord();
  }
}
