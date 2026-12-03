import { cardLabel, freshDeck, isRed, shuffle, type Card } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { golfTouches } from './logic';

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
    void life.alive(token);
    const deck = shuffle(freshDeck());
    const columns: Card[][] = Array.from({ length: 7 }, (_, index) => deck.slice(index * 5, index * 5 + 5));
    let stock = deck.slice(35);
    let waste: Card[] = [];
    let combo = 0;
    let best = 0;
    let done = false;
    const first = stock.pop();
    if (first) waste.push(first);
    const status = el('p', 'status-line');
    const table = el('div', 'solitaire');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, table, actions, el('p', 'legend', '捨札と1つ違いの場札だけを取り除きます。山札を引くとコンボは切れます。'));

    const paint = () => {
      status.textContent = done ? '終局' : `コンボ ${combo}　最大 ${best}　山 ${stock.length}`;
      table.replaceChildren();
      columns.forEach((column, index) => {
        const pile = el('div', 'pile');
        column.forEach((card, cardIndex) => {
          const top = cardIndex === column.length - 1;
          const playable = top && waste.at(-1) && golfTouches(waste.at(-1)!, card);
          const node = button(cardLabel(card), `pcard${isRed(card) ? ' red' : ''}${playable ? ' legal' : ''}`, () => {
            if (playable) take(index);
          });
          node.disabled = !playable;
          pile.append(node);
        });
        if (!column.length) pile.append(el('span', 'pcard', ''));
        table.append(pile);
      });
      actions.replaceChildren(
        button(waste.at(-1) ? cardLabel(waste.at(-1)!) : '捨札', `pcard${waste.at(-1) && isRed(waste.at(-1)!) ? ' red' : ''}`, () => undefined),
        button(stock.length ? `山 ${stock.length}` : '引き切り', 'btn', draw),
      );
    };

    const finish = () => {
      done = true;
      const cleared = columns.every((column) => column.length === 0);
      paint();
      saveResult({ win: cleared, score: best, goal: 'high' });
      showResult({ heading: cleared ? '場札を全部除いた' : '山札が尽きた', detail: `最大コンボ ${best}`, onAgain: restart });
    };

    const take = (index: number) => {
      const card = columns[index]?.pop();
      if (card) waste.push(card);
      combo += 1;
      best = Math.max(best, combo);
      paint();
      if (columns.every((column) => column.length === 0)) finish();
    };

    const draw = () => {
      if (done) return;
      combo = 0;
      const card = stock.pop();
      if (!card) {
        finish();
        return;
      }
      waste.push(card);
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
