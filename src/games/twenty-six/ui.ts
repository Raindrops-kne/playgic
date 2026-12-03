import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { countTarget, rollTen, scoreTwentySix, targetForRound, TWENTY_SIX_ROUNDS } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const variant = readRuleset() === 'variant';
    const diceCount = variant ? 13 : 10;
    const matches = [0, 0];
    let round = 0;
    let seat = 0;
    let dice: number[] = [];
    let done = false;
    const seats = mode === 'ai' || mode === 'local' ? 2 : 2;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const row = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, row, actions);

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const target = targetForRound(round);
      const scores = `${scoreTwentySix(matches[0] ?? 0)}-${scoreTwentySix(matches[1] ?? 0)}`;
      status.textContent = done
        ? '終局'
        : `${names[seat]}　ラウンド ${round + 1}　目 ${target}　${scores}${variant ? '　変則' : ''}`;
      if (dice.length) renderDice(row, dice);
      else row.replaceChildren();
      actions.replaceChildren(button('振る', 'btn primary', () => void roll()));
      if (done || !human()) actions.replaceChildren();
    };

    const finish = () => {
      done = true;
      const scores = matches.map((count) => scoreTwentySix(count));
      paint();
      const winner = scores[0] === scores[1] ? -1 : (scores[0] ?? 0) > (scores[1] ?? 0) ? 0 : 1;
      saveResult({ win: winner === 0, score: scores[0], goal: 'high' });
      showResult({
        heading: winner < 0 ? '引き分け' : `${seatName(mode, winner)}の勝ち`,
        detail: `${scores[0]}点 対 ${scores[1]}点`,
        onAgain: restart,
      });
    };

    const throwDice = () => {
      dice = rollTen(Math.random, diceCount);
      const hit = countTarget(dice, targetForRound(round));
      matches[seat] = (matches[seat] ?? 0) + hit * (variant && hit >= 3 ? 2 : 1);
      if (seat < seats - 1) seat += 1;
      else {
        seat = 0;
        round += 1;
      }
      paint();
      row.querySelectorAll('.die').forEach((die) => die.classList.add('is-rolling'));
    };

    const roll = async () => {
      if (done) return;
      if (!human()) {
        await playAiBeat({
          alive,
          sound: 'dice',
          tone: 'calm',
          aim: () => row,
          act: () => {
            throwDice();
          },
        });
      } else {
        playSound('dice');
        throwDice();
      }
      if (!alive() || done) return;
      if (round >= TWENTY_SIX_ROUNDS) {
        finish();
        return;
      }
      if (!human()) void roll();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
