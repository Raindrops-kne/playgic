import { cardLabel, isRed, type Card } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { builtRun, canFoundation, canTableau, dealFreecell, foundationSafe, freecellRoom, freecellWon } from './logic';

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
    const alive = () => life.alive(token);
    let state = dealFreecell();
    let selected: { column: number; index: number } | { free: number } | null = null;
    let seconds = 0;
    let timer = 0;
    let started = false;
    const status = el('p', 'status-line');
    const freeRow = el('div', 'card-row');
    const foundRow = el('div', 'card-row');
    const table = el('div', 'solitaire');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, freeRow, foundRow, table, actions, el('p', 'legend', '空きマスと赤黒の降順を使い、組札をAからKへ。金色が動かせます。'));

    const emptyColumns = () => state.columns.filter((column) => column.length === 0).length;
    const freeLeft = () => state.free.filter((card) => card === null).length;

    const paint = () => {
      status.textContent = `${seconds}秒`;
      freeRow.replaceChildren();
      state.free.forEach((card, index) => {
        const on = selected && 'free' in selected && selected.free === index;
        const node = button(card ? cardLabel(card) : '空', `pcard${card && isRed(card) ? ' red' : ''}${on ? ' is-on' : ''}${card ? ' legal' : ''}`, () => clickFree(index));
        freeRow.append(node);
      });
      foundRow.replaceChildren();
      state.foundations.forEach((card) => {
        foundRow.append(button(card ? cardLabel(card) : '組', `pcard${card && isRed(card) ? ' red' : ''}`, () => undefined));
      });
      table.replaceChildren();
      state.columns.forEach((column, columnIndex) => {
        const pile = el('div', 'pile');
        if (!column.length) {
          const empty = button('空', 'pcard', () => dropColumn(columnIndex));
          empty.classList.toggle('legal', selected !== null);
          pile.append(empty);
        }
        column.forEach((card, index) => {
          const on = selected && 'column' in selected && selected.column === columnIndex && selected.index === index;
          const node = button(cardLabel(card), `pcard${isRed(card) ? ' red' : ''}${on ? ' is-on' : ''}${builtRun(column, index) ? ' legal' : ''}`, () => clickColumn(columnIndex, index));
          pile.append(node);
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
          status.textContent = `${seconds}秒`;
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
      take();
      state.foundations[card.suit] = card;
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
