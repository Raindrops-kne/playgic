import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { renderDice } from '../shared/dice';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, rollFace, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { cargoScore, shouldRerollCargo, voyageOf } from './logic';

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
    const maxRolls = readRuleset() === 'variant' ? 4 : 3;
    const scores = [0, 0];
    let seat = 0;
    let rolls = 0;
    let dice = [1, 1, 1, 1, 1].map(() => rollFace());
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const row = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, row, actions);

    const paint = () => {
      const voyage = voyageOf(dice);
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const mark = maxRolls === 4 ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `${names[seat]}の番　${rolls}/${maxRolls}　積荷 ${cargoScore(voyage, maxRolls === 4)}${mark}`;
      renderDice(row, dice, { holds: dice.map((_, index) => voyage.locked.includes(index)) });
      actions.replaceChildren();
      if (done || !human()) return;
      if (rolls < maxRolls) actions.append(button(rolls === 0 ? '振る' : '振り直す', 'btn primary', () => roll()));
      if (rolls > 0) actions.append(button('確定', 'btn', () => stand()));
    };

    const roll = () => {
      const locked = new Set(voyageOf(dice).locked);
      dice = dice.map((value, index) => (rolls > 0 && locked.has(index) ? value : rollFace()));
      rolls += 1;
      playSound('dice');
      paint();
      if (rolls >= maxRolls) stand();
    };

    const stand = () => {
      scores[seat] = cargoScore(voyageOf(dice), maxRolls === 4);
      if (seat === 0) {
        seat = 1;
        rolls = 0;
        dice = [1, 1, 1, 1, 1].map(() => rollFace());
        paint();
        if (alive() && mode === 'ai') void ai();
        return;
      }
      done = true;
      paint();
      const winner = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1;
      saveResult({ win: winner === 0 });
      showResult({
        heading: winner < 0 ? '引き分け' : `${seatName(mode, winner)}の勝ち`,
        detail: `積荷 ${scores[0]} 対 ${scores[1]}`,
        onAgain: restart,
      });
    };

    const ai = async () => {
      while (alive() && seat === 1 && rolls < maxRolls && !done) {
        await playAiBeat({ alive, sound: 'dice', tone: 'calm', aim: () => root.querySelector('.die') });
        if (!alive() || seat !== 1 || done) return;
        if (rolls > 0 && !shouldRerollCargo(voyageOf(dice), maxRolls - rolls)) break;
        const locked = new Set(rolls > 0 ? voyageOf(dice).locked : []);
        dice = dice.map((value, index) => (locked.has(index) ? value : rollFace()));
        rolls += 1;
        paint();
      }
      if (alive() && seat === 1 && !done) stand();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
