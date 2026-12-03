import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, rollFace, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { BUNCO_GOAL, buncoRoll } from './logic';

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
    const goal = BUNCO_GOAL;
    const wins = [0, 0];
    let round = 1;
    let seat = 0;
    let score = [0, 0];
    let dice = [1, 1, 1];
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const row = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, row, actions);

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done
        ? '終局'
        : `第${round}回　${names[seat]}　${score[0]}-${score[1]}　勝ち ${wins[0]}-${wins[1]}${variant ? '　変則' : ''}`;
      renderDice(row, dice);
      actions.replaceChildren();
      if (!done && human()) actions.append(button('振る', 'btn primary', () => void roll(true)));
    };

    const nextRound = (): boolean => {
      if (round >= 6) {
        done = true;
        paint();
        const winner = wins[0] === wins[1] ? -1 : wins[0] > wins[1] ? 0 : 1;
        saveResult({ win: winner === 0 });
        showResult({
          heading: winner < 0 ? '引き分け' : `${seatName(mode, winner)}の勝ち`,
          detail: `${wins[0]}ラウンド 対 ${wins[1]}ラウンド`,
          onAgain: restart,
        });
        return false;
      }
      round += 1;
      score = [0, 0];
      seat = (round + 1) % 2;
      paint();
      return alive() && !human();
    };

    const throwDice = (): boolean => {
      dice = [rollFace(), rollFace(), rollFace()];
      const result = buncoRoll(dice, round, variant);
      score[seat] = (score[seat] ?? 0) + result.points;
      if ((score[seat] ?? 0) >= goal) {
        wins[seat] += 1;
        const follow = nextRound();
        row.querySelectorAll('.die').forEach((die) => die.classList.add('is-rolling'));
        return follow;
      }
      if (!result.again) seat = seat === 0 ? 1 : 0;
      paint();
      row.querySelectorAll('.die').forEach((die) => die.classList.add('is-rolling'));
      return alive() && !human();
    };

    const roll = async (byHuman: boolean) => {
      if (done) return;
      let follow = false;
      if (!byHuman) {
        await playAiBeat({
          alive,
          sound: 'dice',
          tone: 'calm',
          aim: () => row,
          act: () => {
            follow = throwDice();
          },
        });
      } else {
        playSound('dice');
        follow = throwDice();
      }
      if (follow && alive() && !done) void roll(false);
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
