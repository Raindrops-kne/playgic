import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  announce,
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  saveResult,
  seatName,
  session,
  showResult,
  type PlayMode,
} from '../shared/shell';
import { countBadge } from '../shared/pile';
import { applyTake, bestTake, festivalTake, NIM_START, stonesLeft } from './logic';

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
    const festival = readRuleset() === 'variant';
    const start = [...NIM_START];
    let piles: number[] = [...start];
    let seat = 0;
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const rows = el('div', 'nim-rows');
    root.replaceChildren(status, rows);

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `${names[seat]}の番　残り ${stonesLeft(piles)}${festival ? '　変則' : ''}`;
      rows.replaceChildren();
      piles.forEach((count, index) => {
        const row = el('div', 'nim-line');
        const badge = countBadge(count);
        badge.classList.add('is-inline');
        row.append(badge);
        for (let stone = 0; stone < count; stone += 1) {
          const node = button('', human() && !done ? 'nim-stone legal' : 'nim-stone', () => {
            if (!human()) return;
            void take(index, count - stone);
          });
          node.setAttribute('aria-label', `${count - stone}個取る`);
          node.disabled = done || !human();
          row.append(node);
        }
        if (count === 0) row.append(el('span', 'chip-label', '空'));
        rows.append(row);
      });
    };

    const oppose = async () => {
      if (!alive() || done || human()) return;
      const move = bestTake(piles, Math.random, festival);
      if (!move) return;
      await playAiBeat({
        alive,
        aim: () => rows.children.item(move.index),
        sound: 'click',
        tone: 'danger',
        act: () => take(move.index, move.count, false),
      });
      if (alive() && !done && !human()) void oppose();
    };

    const take = async (index: number, count: number, chain = true) => {
      if (!alive() || done) return;
      const resolved = festival ? festivalTake(piles, index, count) : null;
      const next = festival ? resolved?.piles ?? null : applyTake(piles, index, count);
      if (!next) return;
      piles = next;
      if (stonesLeft(piles) === 0) {
        done = true;
        const winner = seat === 0 ? 1 : 0;
        paint();
        const names = [seatName(mode, 0), seatName(mode, 1)];
        saveResult({ win: winner === 0 });
        showResult({ heading: `${names[winner]}の勝ち`, detail: '最後の石を取りました。', onAgain: restart });
        return;
      }
      if (festival && resolved?.again) {
        paint();
        if (chain && alive() && !human()) void oppose();
        return;
      }
      seat = seat === 0 ? 1 : 0;
      paint();
      if (chain && alive() && !human()) void oppose();
    };

    paint();
    refreshRecord();
    announce('最後の石を取った方が負けです');
    return () => {};
  }
}
