import { cardLabel, freshDeck, isRed, shuffle, type Card } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { pyramidExposed, pyramidKing, pyramidPair } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  restart();

  function play(token: number): () => void {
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
    root.replaceChildren(status, rows, piles, el('p', 'legend', '見えているカードで13を作る。Kはそのまま消せます。'));

    const tick = () => {
      if (started) return;
      started = true;
      timer = window.setInterval(() => {
        if (!alive()) return;
        seconds += 1;
        status.textContent = `${seconds}秒　${removed}枚`;
      }, 1000);
    };

    const paint = () => {
      status.textContent = `${seconds}秒　${removed}枚`;
      rows.replaceChildren();
      let cursor = 0;
      for (let row = 0; row < 7; row += 1) {
        const line = el('div', 'card-row');
        for (let col = 0; col <= row; col += 1) {
          const index = cursor + col;
          const card = pyramid[index];
          if (!present[index] || !card) {
            line.append(el('span', 'pcard'));
            continue;
          }
          const open = pyramidExposed(present, index);
          const node = button(cardLabel(card), `pcard${isRed(card) ? ' red' : ''}${open ? ' legal' : ''}${picked === index ? ' is-on' : ''}`, () => choose(index));
          node.disabled = !open;
          line.append(node);
        }
        cursor += row + 1;
        rows.append(line);
      }
      piles.replaceChildren(
        button(stock.length ? `山 ${stock.length}` : '戻す', 'btn', draw),
        button(waste[0] ? cardLabel(waste[0]) : '捨札', `pcard${waste[0] && isRed(waste[0]) ? ' red' : ''}${picked === 'waste' ? ' is-on' : ''}${waste[0] ? ' legal' : ''}`, () => choose('waste')),
      );
    };

    const clearCard = (index: number | 'waste') => {
      if (index === 'waste') waste.shift();
      else present[index] = false;
      removed += 1;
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
      if (pyramidKing(card) && (index === 'waste' || pyramidExposed(present, index))) {
        clearCard(index);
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
      if (other && pyramidPair(card, other)) {
        clearCard(index);
        clearCard(picked);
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
      return open.some((card) => card.rank === 13 || open.some((other) => other !== card && card.rank + other.rank === 13));
    };

    const draw = () => {
      tick();
      if (!stock.length) {
        stock = waste.reverse();
        waste = [];
        paint();
        return;
      }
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
