import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, rollFace, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { ceeBest, ceeName, ceeRank, keepCee } from './logic';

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
    const totalRounds = 5;
    const variant = readRuleset() === 'variant';
    const rounds = [0, 0];
    let round = 1;
    let seat = 0;
    let rolls = 0;
    let dice = variant ? [1, 1, 1, 1] : [1, 1, 1];
    let held = [0, 0];
    let phase: 'roll' | 'next' = 'roll';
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
        : `第${round}回／${totalRounds}　${names[seat]}　${rolls}/3　${rounds[0]}-${rounds[1]}${variant ? '　変則' : ''}`;
      renderDice(row, dice);
      actions.replaceChildren();
      if (done || !human()) return;
      if (phase === 'roll' && rolls < 3) {
        actions.append(button(rolls === 0 ? '振る' : '振り直す', 'btn primary', () => {
          playSound('dice');
          toss();
          if (rolls >= 3) keep();
        }));
      }
      if (phase === 'roll' && rolls > 0) actions.append(button('確定', 'btn', () => keep()));
    };

    const toss = () => {
      dice = variant ? [rollFace(), rollFace(), rollFace(), rollFace()] : [rollFace(), rollFace(), rollFace()];
      rolls += 1;
      paint();
      row.querySelectorAll('.die').forEach((die) => die.classList.add('is-rolling'));
    };

    const aiToss = async () => {
      while (alive() && !done && rolls < 3) {
        const rank = rolls === 0 ? 0 : variant ? ceeBest(dice) : ceeRank(dice);
        if (rolls > 0 && keepCee(rank, 3 - rolls)) break;
        const kept = await playAiBeat({
          alive,
          sound: 'dice',
          tone: 'calm',
          aim: () => row,
          act: () => {
            toss();
          },
        });
        if (!kept) return;
      }
      if (alive() && !done) keep();
    };

    const keep = () => {
      held[seat] = variant ? ceeBest(dice) : ceeRank(dice);
      if (seat === 0) {
        seat = 1;
        rolls = 0;
        phase = 'roll';
        paint();
        if (mode === 'ai') void aiToss();
        return;
      }
      const left = held[0] ?? 0;
      const right = held[1] ?? 0;
      const award = (rank: number) => (variant && rank >= 100 ? 2 : 1);
      if (left > right) rounds[0] += award(left);
      if (right > left) rounds[1] += award(right);
      if (round >= totalRounds) {
        done = true;
        paint();
        const winner = rounds[0] === rounds[1] ? -1 : rounds[0] > rounds[1] ? 0 : 1;
        saveResult({ win: winner === 0 });
        showResult({
          heading: winner < 0 ? '引き分け' : `${seatName(mode, winner)}の勝ち`,
          detail: `${ceeName(left)} / ${ceeName(right)}　${rounds[0]}-${rounds[1]}`,
          onAgain: restart,
        });
        return;
      }
      round += 1;
      seat = 0;
      rolls = 0;
      held = [0, 0];
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
