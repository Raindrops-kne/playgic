import { renderDice } from '../shared/dice';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, rollFace, saveResult, seatName, session, showResult, sleep, type PlayMode,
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
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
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
    root.replaceChildren(status, row, actions, el('p', 'legend', 'ラウンドと同じ目の数だけ加点。3つ揃うとバンコで続き。21点でその回の勝ち。'));

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `第${round}回　${names[seat]}　${score[0]}-${score[1]}　勝ち ${wins[0]}-${wins[1]}`;
      renderDice(row, dice);
      actions.replaceChildren();
      if (!done && human()) actions.append(button('振る', 'btn primary', () => void roll()));
    };

    const nextRound = () => {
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
        return;
      }
      round += 1;
      score = [0, 0];
      seat = (round + 1) % 2;
      paint();
      if (alive() && !human()) void roll();
    };

    const roll = async () => {
      if (done) return;
      dice = [rollFace(), rollFace(), rollFace()];
      const result = buncoRoll(dice, round);
      score[seat] = (score[seat] ?? 0) + result.points;
      paint();
      if ((score[seat] ?? 0) >= BUNCO_GOAL) {
        wins[seat] += 1;
        nextRound();
        return;
      }
      if (!result.again) seat = seat === 0 ? 1 : 0;
      paint();
      if (alive() && !human()) {
        await sleep(280);
        if (alive()) void roll();
      }
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
