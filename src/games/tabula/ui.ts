import { renderDice } from '../shared/dice';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { applyTabula, scoreTabula, tabulaDice, tabulaDone, tabulaLines, tabulaMoves, tabulaStart, type TabulaMove, type TabulaState } from './logic';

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
    let state: TabulaState = tabulaStart();
    let seat: 0 | 1 = 0;
    let dice: number[] = [];
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const diceRow = el('div', 'dice-row');
    const track = el('div', 'board-grid t12');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, diceRow, track, actions, el('p', 'legend', '2個の目で盤外から入り、1周してすべて上げる。単騎は戻れます。ゾロ目は4回。'));

    const options = (): Array<{ die: number; move: TabulaMove }> => {
      const found: Array<{ die: number; move: TabulaMove }> = [];
      const seen = new Set<number>();
      dice.forEach((die) => {
        if (seen.has(die)) return;
        seen.add(die);
        for (const move of tabulaMoves(state, seat, die)) found.push({ die, move });
      });
      return found;
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const off = [0, 1].map((side) => state.pieces[side as 0 | 1].filter((pos) => pos === 24).length);
      status.textContent = done ? '終局' : `${names[seat]}の番　上がり ${off[0]}-${off[1]}`;
      if (dice.length) renderDice(diceRow, dice);
      else diceRow.replaceChildren();
      const choices = human() ? options() : [];
      track.replaceChildren();
      for (let point = 0; point < 24; point += 1) {
        const mine = state.pieces[seat].filter((pos) => pos === point).length;
        const foe = state.pieces[seat === 0 ? 1 : 0].filter((pos) => pos === point).length;
        const mark = mine && foe ? `${mine}/${foe}` : mine ? `●${mine}` : foe ? `○${foe}` : '';
        const legal = choices.some((choice) => choice.move.to === point);
        const node = button(mark, `sq${legal ? ' legal' : ''}${mine ? ' fill' : ''}`, () => playTo(point));
        node.disabled = !legal;
        track.append(node);
      }
      actions.replaceChildren();
      const waiting = state.pieces[seat].filter((pos) => pos < 0).length;
      if (waiting) actions.append(el('span', 'status-line', `入場前 ${waiting}`));
      if (!done && human() && !dice.length) actions.append(button('振る', 'btn primary', () => void throwDice()));
      if (!done && human() && choices.some((choice) => choice.move.to === 24)) actions.append(button('上げる', 'btn primary', () => playTo(24)));
    };

    const finish = (winner: 0 | 1) => {
      done = true;
      paint();
      saveResult({ win: winner === 0 });
      showResult({ heading: `${seatName(mode, winner)}の勝ち`, detail: '15駒すべて上がりました。', onAgain: restart });
    };

    const consume = (die: number, move: TabulaMove) => {
      state = applyTabula(state, seat, move);
      const index = dice.indexOf(die);
      if (index >= 0) dice.splice(index, 1);
      if (tabulaDone(state, seat)) {
        finish(seat);
        return;
      }
      if (!options().length) {
        dice = [];
        seat = seat === 0 ? 1 : 0;
      }
      paint();
      if (!done && !human() && dice.length) void followAi();
      else if (!done && !human() && !dice.length) void throwDice();
    };

    const playTo = (point: number) => {
      const choice = options().find((item) => item.move.to === point);
      if (!choice) return;
      consume(choice.die, choice.move);
    };

    const followAi = async () => {
      await sleep(220);
      if (!alive() || done || human()) return;
      const lines = tabulaLines(state, seat, dice);
      const line = [...lines].sort((a, b) => scoreTabula(b) - scoreTabula(a))[0] ?? [];
      if (!line.length) {
        dice = [];
        seat = seat === 0 ? 1 : 0;
        paint();
        if (!human()) void throwDice();
        return;
      }
      const move = line[0]!;
      const die = dice.find((face) => tabulaMoves(state, seat, face).some((item) => item.piece === move.piece && item.to === move.to)) ?? dice[0]!;
      consume(die, move);
    };

    const throwDice = async () => {
      dice = tabulaDice();
      paint();
      if (!options().length) {
        await sleep(300);
        dice = [];
        seat = seat === 0 ? 1 : 0;
        paint();
        if (alive() && !human()) void throwDice();
        return;
      }
      if (!human()) void followAi();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
