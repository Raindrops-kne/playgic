import { renderDice } from '../shared/dice';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, rollFace, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { ceeName, ceeRank, keepCee } from './logic';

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
    const rounds = [0, 0];
    let round = 1;
    let seat = 0;
    let rolls = 0;
    let dice = [1, 1, 1];
    let held = [0, 0];
    let phase: 'roll' | 'next' = 'roll';
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const row = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, row, actions, el('p', 'legend', 'ピンゾロ、アラシ、シゴロ、目あり、ヒフミの強さ。5回勝負。'));

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `第${round}回　${names[seat]}　${rolls}/3　${rounds[0]}-${rounds[1]}`;
      renderDice(row, dice);
      actions.replaceChildren();
      if (done || !human()) return;
      if (phase === 'roll' && rolls < 3) actions.append(button(rolls === 0 ? '振る' : '振り直す', 'btn primary', () => void toss(false)));
      if (phase === 'roll' && rolls > 0) actions.append(button('確定', 'btn', () => keep()));
    };

    const toss = async (auto: boolean) => {
      dice = [rollFace(), rollFace(), rollFace()];
      rolls += 1;
      const rank = ceeRank(dice);
      paint();
      if (auto && alive() && rolls < 3 && !keepCee(rank, 3 - rolls)) {
        await sleep(280);
        if (alive()) void toss(true);
        return;
      }
      if (rolls >= 3 || auto) keep();
    };

    const keep = () => {
      held[seat] = ceeRank(dice);
      if (seat === 0) {
        seat = 1;
        rolls = 0;
        phase = 'roll';
        paint();
        if (mode === 'ai') void toss(true);
        return;
      }
      const left = held[0] ?? 0;
      const right = held[1] ?? 0;
      if (left > right) rounds[0] += 1;
      if (right > left) rounds[1] += 1;
      if (round >= 5) {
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
