import { cardButton } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { type Card } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { builtRun, canFoundation, canTableau, dealFreecell, foundationSafe, freecellRoom, freecellWon } from './logic';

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
    const alive = () => life.alive(token);
    const festival = readRuleset() === 'variant';
    const freeCells = 4;
    let state = dealFreecell(Math.random, freeCells);
    let selected: { column: number; index: number } | { free: number } | null = null;
    let seconds = 0;
    let timer = 0;
    let started = false;
    const status = el('p', 'status-line');
    const freeRow = el('div', 'card-row');
    const foundRow = el('div', 'card-row');
    const table = el('div', 'solitaire cols-8');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, freeRow, foundRow, table, actions);

    const emptyColumns = () => state.columns.filter((column) => column.length === 0).length;
    const freeLeft = () => state.free.filter((card) => card === null).length;

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = `${seconds}秒${mark}`;
      freeRow.replaceChildren();
      state.free.forEach((card, index) => {
        const on = selected && 'free' in selected && selected.free === index;
        freeRow.append(cardButton(card, {
          empty: !card,
          selected: !!on,
          className: card ? 'legal' : '',
          label: card ? undefined : '空き',
          onClick: () => clickFree(index),
        }));
      });
      foundRow.replaceChildren();
      state.foundations.forEach((card) => {
        foundRow.append(cardButton(card, { empty: !card, label: card ? undefined : '組札' }));
      });
      table.replaceChildren();
      state.columns.forEach((column, columnIndex) => {
        const pile = el('div', 'pile');
        if (!column.length) {
          pile.append(cardButton(null, {
            empty: true,
            compact: true,
            className: selected ? 'legal' : '',
            label: '空列',
            onClick: () => dropColumn(columnIndex),
          }));
        }
        column.forEach((card, index) => {
          const on = selected && 'column' in selected && selected.column === columnIndex && selected.index === index;
          const legal = builtRun(column, index);
          pile.append(cardButton(card, {
            selected: !!on,
            compact: true,
            className: !on && legal ? 'legal' : '',
            onClick: () => clickColumn(columnIndex, index),
          }));
        });
        table.append(pile);
      });
      actions.replaceChildren(button('自動回収', 'btn', () => sweep()), button('最初から', 'btn', restart));
    };

    const tick = () => {
      if (!started) {
        started = true;
        timer = window.setInterval(() => {
          if (!alive()) return;
          seconds += 1;
          status.textContent = `${seconds}秒${festival ? '　変則' : ''}`;
        }, 1000);
      }
    };

    const win = () => {
      if (!freecellWon(state)) return;
      window.clearInterval(timer);
      saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
      showResult({ heading: '完成', detail: `${Math.max(seconds, 1)}秒`, onAgain: restart });
    };

    const clickFree = (index: number) => {
      const card = state.free[index];
      if (!card) {
        if (selected && 'column' in selected) moveToFree(selected.column);
        return;
      }
      if (tryFoundation(card, () => {
        state.free[index] = null;
      })) return;
      selected = { free: index };
      paint();
    };

    const clickColumn = (column: number, index: number) => {
      const pile = state.columns[column] ?? [];
      const card = pile[index];
      if (selected) {
        if ('column' in selected && selected.column === column && selected.index === index) {
          selected = null;
          paint();
          return;
        }
        dropColumn(column);
        return;
      }
      if (!card || !builtRun(pile, index)) return;
      if (index === pile.length - 1 && tryFoundation(card, () => {
        pile.pop();
      })) return;
      selected = { column, index };
      paint();
    };

    const tryFoundation = (card: Card, take: () => void): boolean => {
      if (!canFoundation(card, state.foundations[card.suit] ?? null)) return false;
      tick();
      playSound('deal');
      take();
      state.foundations[card.suit] = card;
      if (festival) {
        let guard = 0;
        let chained = true;
        while (chained && guard < 6) {
          chained = false;
          guard += 1;
          state.free.forEach((free, index) => {
            if (!free || free.rank !== card.rank || !canFoundation(free, state.foundations[free.suit] ?? null)) return;
            state.foundations[free.suit] = free;
            state.free[index] = null;
            chained = true;
          });
          state.columns.forEach((column) => {
            const top = column.at(-1);
            if (!top || top.rank !== card.rank || !canFoundation(top, state.foundations[top.suit] ?? null)) return;
            state.foundations[top.suit] = top;
            column.pop();
            chained = true;
          });
        }
      }
      selected = null;
      paint();
      win();
      return true;
    };

    const moveToFree = (column: number) => {
      const pile = state.columns[column];
      const slot = state.free.findIndex((card) => card === null);
      if (!pile || slot < 0 || pile.length === 0) return;
      tick();
      state.free[slot] = pile.pop() ?? null;
      selected = null;
      paint();
    };

    const dropColumn = (column: number) => {
      if (!selected) return;
      const moving = selectedCards();
      if (!moving.length) return;
      const target = state.columns[column]?.at(-1) ?? null;
      if (!canTableau(moving[0]!, target)) return;
      const ontoEmpty = target === null;
      if (moving.length > freecellRoom(freeLeft(), emptyColumns(), ontoEmpty)) return;
      tick();
      takeSelected();
      state.columns[column]?.push(...moving);
      selected = null;
      paint();
    };

    const selectedCards = (): Card[] => {
      if (!selected) return [];
      if ('free' in selected) {
        const card = state.free[selected.free];
        return card ? [card] : [];
      }
      return state.columns[selected.column]?.slice(selected.index) ?? [];
    };

    const takeSelected = () => {
      if (!selected) return;
      if ('free' in selected) state.free[selected.free] = null;
      else state.columns[selected.column]?.splice(selected.index);
    };

    const sweep = () => {
      let moved = true;
      while (moved && alive()) {
        moved = false;
        state.free.forEach((card, index) => {
          if (card && foundationSafe(state, card)) {
            state.foundations[card.suit] = card;
            state.free[index] = null;
            moved = true;
          }
        });
        state.columns.forEach((column) => {
          const card = column.at(-1);
          if (card && foundationSafe(state, card)) {
            state.foundations[card.suit] = card;
            column.pop();
            moved = true;
          }
        });
      }
      if (moved) tick();
      selected = null;
      paint();
      win();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(timer);
  }
}
