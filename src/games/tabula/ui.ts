import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  button, currentMode, el, hideResult, onMode, refreshRecord, saveResult, seatName, session, showResult, sleep, type PlayMode,
} from '../shared/shell';
import { chipTray, countBadge, seedBed } from '../shared/pile';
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
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const blast = readRuleset() === 'variant';
    const copies = 4;
    let state: TabulaState = tabulaStart();
    let seat: 0 | 1 = 0;
    let dice: number[] = [];
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const diceRow = el('div', 'dice-row');
    const bench = el('div', 'chip-bank');
    const track = el('div', 'board-grid t12');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, diceRow, bench, track, actions);

    const options = (): Array<{ die: number; move: TabulaMove }> => {
      const found: Array<{ die: number; move: TabulaMove }> = [];
      const seen = new Set<number>();
      dice.forEach((die) => {
        if (seen.has(die)) return;
        seen.add(die);
        for (const move of tabulaMoves(state, seat, die, blast)) found.push({ die, move });
      });
      return found;
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const off = [0, 1].map((side) => state.pieces[side as 0 | 1].filter((pos) => pos === 24).length);
      status.textContent = done ? '終局' : `${names[seat]}の番　上がり ${off[0]}-${off[1]}${blast ? '　変則' : ''}`;
      if (dice.length) renderDice(diceRow, dice);
      else diceRow.replaceChildren();
      const choices = human() ? options() : [];
      track.replaceChildren();
      for (let point = 0; point < 24; point += 1) {
        const mine = state.pieces[seat].filter((pos) => pos === point).length;
        const foe = state.pieces[seat === 0 ? 1 : 0].filter((pos) => pos === point).length;
        const legal = choices.some((choice) => choice.move.to === point);
        const node = button('', `sq tabula-point${legal ? ' legal' : ''}`, () => playTo(point));
        const seeds = seedBed(0);
        for (let piece = 0; piece < Math.min(mine, 4); piece += 1) seeds.append(el('i', 'seed seed-dark'));
        for (let piece = 0; piece < Math.min(foe, 4); piece += 1) seeds.append(el('i', 'seed seed-light'));
        node.append(seeds);
        const label = mine && foe ? `${mine}/${foe}` : String(mine || foe || 0);
        if (mine || foe) node.append(countBadge(label));
        node.setAttribute('aria-label', mine || foe ? label : '空');
        node.disabled = !legal;
        track.append(node);
      }
      actions.replaceChildren();
      const waiting = state.pieces[seat].filter((pos) => pos < 0).length;
      bench.replaceChildren(waiting ? chipTray('入場前', waiting, 'seed seed-dark', 8) : el('span', 'chip-label', '入場前 0'));
      if (!done && human() && !dice.length) {
        actions.append(button('振る', 'btn primary', () => {
          playSound('dice');
          void throwDice();
        }));
      }
      if (!done && human() && choices.some((choice) => choice.move.to === 24)) actions.append(button('上げる', 'btn primary', () => playTo(24)));
    };

    const finish = (winner: 0 | 1) => {
      done = true;
      paint();
      saveResult({ win: winner === 0 });
      showResult({ heading: `${seatName(mode, winner)}の勝ち`, detail: '15駒すべて上がりました。', onAgain: restart });
    };

    const consume = (die: number, move: TabulaMove) => {
      state = applyTabula(state, seat, move, blast);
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
      if (!alive() || done || human()) return;
      const lines = tabulaLines(state, seat, dice, blast);
      const line = [...lines].sort((a, b) => scoreTabula(b) - scoreTabula(a))[0] ?? [];
      if (!line.length) {
        dice = [];
        seat = seat === 0 ? 1 : 0;
        paint();
        if (!human()) void throwDice();
        return;
      }
      const move = line[0]!;
      const die = dice.find((face) => tabulaMoves(state, seat, face, blast).some((item) => item.piece === move.piece && item.to === move.to)) ?? dice[0]!;
      await playAiBeat({
        alive,
        sound: 'click',
        tone: 'calm',
        aim: () => track.children.item(Math.min(move.to, 23)),
        act: () => {
          consume(die, move);
        },
      });
    };

    const throwDice = async () => {
      dice = tabulaDice(Math.random, copies);
      paint();
      diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('is-rolling'));
      if (!human()) {
        await sleep(680);
        if (!alive() || done) return;
      }
      if (!options().length) {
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
