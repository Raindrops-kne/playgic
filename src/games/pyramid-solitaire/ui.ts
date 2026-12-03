import { cardButton } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { freshDeck, shuffle, type Card } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { nextPyramidClear, pyramidExposed, pyramidKing, pyramidPair } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const festival = readRuleset() === 'variant';
    const sum = 13;
    let deck = shuffle(freshDeck());
    let pyramid = deck.slice(0, 28);
    let stock = deck.slice(28);
    let waste: Card[] = [];
    let present = Array(28).fill(true);
    let picked: number | 'waste' | null = null;
    let removed = 0;
    let seconds = 0;
    let timer = 0;
    let started = false;
    const alive = () => life.alive(token);
    const status = el('p', 'status-line');
    const rows = el('div', 'nim-rows');
    const piles = el('div', 'card-row');
    root.replaceChildren(status, rows, piles);

    const tick = () => {
      if (started) return;
      started = true;
      timer = window.setInterval(() => {
        if (!alive()) return;
        seconds += 1;
        status.textContent = `${seconds}秒　${removed}枚${festival ? '　変則' : ''}`;
      }, 1000);
    };

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = `${seconds}秒　${removed}枚${mark}`;
      rows.replaceChildren();
      let cursor = 0;
      for (let row = 0; row < 7; row += 1) {
        const line = el('div', 'card-row');
        for (let col = 0; col <= row; col += 1) {
          const index = cursor + col;
          const card = pyramid[index];
          if (!present[index] || !card) {
            line.append(cardButton(null, { empty: true, compact: true, disabled: true, label: '空き' }));
            continue;
          }
          const open = pyramidExposed(present, index);
          line.append(cardButton(card, {
            compact: true,
            selected: picked === index,
            className: open && picked !== index ? 'legal' : '',
            disabled: !open,
            onClick: () => choose(index),
          }));
        }
        cursor += row + 1;
        rows.append(line);
      }
      piles.replaceChildren(
        button(stock.length ? `山 ${stock.length}` : '戻す', 'btn', draw),
        cardButton(waste[0] ?? null, {
          empty: !waste[0],
          selected: picked === 'waste',
          className: waste[0] && picked !== 'waste' ? 'legal' : '',
          disabled: !waste[0],
          label: waste[0] ? undefined : '捨札',
          onClick: () => choose('waste'),
        }),
      );
    };

    const clearCard = (index: number | 'waste') => {
      if (index === 'waste') waste.shift();
      else present[index] = false;
      removed += 1;
    };

    const burst = () => {
      if (!festival) return;
      for (let guard = 0; guard < 8; guard += 1) {
        const extra = nextPyramidClear(present, pyramid, waste);
        if (extra.length === 0) break;
        for (const item of extra) clearCard(item);
      }
    };

    const finish = (won: boolean) => {
      window.clearInterval(timer);
      saveResult({ win: won, score: removed, goal: 'high', time: won ? Math.max(seconds, 1) : undefined });
      showResult({ heading: won ? '全消し' : '行き止まり', detail: `${removed}枚${won ? `　${Math.max(seconds, 1)}秒` : ''}`, onAgain: restart });
    };

    const choose = (index: number | 'waste') => {
      tick();
      const card = index === 'waste' ? waste[0] : pyramid[index];
      if (!card) return;
      if (pyramidKing(card, sum) && (index === 'waste' || pyramidExposed(present, index))) {
        playSound('deal');
        flash(rows);
        clearCard(index);
        burst();
        picked = null;
        paint();
        if (removed === 28) finish(true);
        return;
      }
      if (picked === null) {
        picked = index;
        paint();
        return;
      }
      if (picked === index) {
        picked = null;
        paint();
        return;
      }
      const other = picked === 'waste' ? waste[0] : pyramid[picked];
      if (other && pyramidPair(card, other, sum)) {
        playSound('deal');
        flash(rows);
        clearCard(index);
        clearCard(picked);
        burst();
        picked = null;
        paint();
        if (removed === 28) finish(true);
        else if (!stock.length && !waste.length && !anyMove()) finish(false);
        return;
      }
      picked = index;
      paint();
    };

    const anyMove = (): boolean => {
      const open: Card[] = [];
      present.forEach((on, index) => {
        const card = pyramid[index];
        if (on && card && pyramidExposed(present, index)) open.push(card);
      });
      if (waste[0]) open.push(waste[0]);
      return open.some((card) => pyramidKing(card, sum) || open.some((other) => other !== card && pyramidPair(card, other, sum)));
    };

    const draw = () => {
      tick();
      if (!stock.length) {
        stock = waste.reverse();
        waste = [];
        paint();
        return;
      }
      playSound('deal');
      const card = stock.pop();
      if (card) waste.unshift(card);
      picked = null;
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(timer);
  }
}
