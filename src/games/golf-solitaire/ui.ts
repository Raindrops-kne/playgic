import { cardButton } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { freshDeck, shuffle, type Card } from '../shared/cards';
import { stockClass } from '../shared/pile';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { golfTouches } from './logic';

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
    void life.alive(token);
    const wrap = readRuleset() === 'variant';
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
    root.replaceChildren(status, table, actions);

    const paint = () => {
      const mark = wrap ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `コンボ ${combo}　最大 ${best}　山 ${stock.length}${mark}`;
      table.replaceChildren();
      columns.forEach((column, index) => {
        const pile = el('div', 'pile');
        column.forEach((card, cardIndex) => {
          const top = cardIndex === column.length - 1;
          const playable = top && waste.at(-1) && golfTouches(waste.at(-1)!, card, wrap);
          pile.append(cardButton(card, {
            compact: true,
            className: playable ? 'legal' : '',
            disabled: !playable,
            onClick: () => {
              if (playable) take(index);
            },
          }));
        });
        if (!column.length) pile.append(cardButton(null, { empty: true, compact: true, disabled: true, label: '空' }));
        table.append(pile);
      });
      const shown = waste.at(-1);
      actions.replaceChildren(
        cardButton(shown ?? null, { empty: !shown, label: shown ? undefined : '捨札', disabled: true }),
        button(stock.length ? `山 ${stock.length}` : '引き切り', stockClass(stock.length), draw),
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
      playSound('deal');
      flash(table);
      combo += 1;
      if (wrap) {
        for (let guard = 0; guard < 8; guard += 1) {
          const top = waste.at(-1);
          if (!top) break;
          const nextIndex = columns.findIndex((column) => {
            const card = column.at(-1);
            return card ? golfTouches(top, card, true) : false;
          });
          if (nextIndex < 0) break;
          const extra = columns[nextIndex]?.pop();
          if (!extra) break;
          waste.push(extra);
          combo += 1;
        }
      }
      best = Math.max(best, combo);
      paint();
      if (columns.every((column) => column.length === 0)) finish();
    };

    const draw = () => {
      if (done) return;
      combo = 0;
      playSound('deal');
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
