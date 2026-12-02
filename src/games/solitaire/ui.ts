import { cardLabel, isRed } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import {
  autoCollect,
  canDropOnFoundation,
  canDropOnTableau,
  dealSolitaire,
  drawStock,
  moveTableau,
  moveTableauToFoundation,
  moveWasteToFoundation,
  moveWasteToTableau,
  movableRun,
  solitaireWon,
  type PileCard,
  type Solitaire,
} from './logic';

type Selection = { kind: 'waste' } | { kind: 'run'; column: number; index: number } | null;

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
    let state = dealSolitaire();
    let selected: Selection = null;
    let seconds = 0;
    let started = false;
    let done = false;
    const status = el('p', 'status-line');
    const top = el('div', 'card-row');
    const table = el('div', 'solitaire');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, top, table, actions, el('p', 'legend', '金色の札を選び、置ける列か組札をタップします。'));

    const tick = window.setInterval(() => {
      if (!alive() || !started || done) return;
      seconds += 1;
      status.textContent = `${seconds}秒`;
    }, 1000);

    const selectedCard = (): PileCard | null => {
      if (selected?.kind === 'waste') return state.waste[state.waste.length - 1] ?? null;
      if (selected?.kind === 'run') return state.tableau[selected.column]?.[selected.index] ?? null;
      return null;
    };

    const paint = () => {
      status.textContent = done ? `完成　${seconds}秒` : `${seconds}秒`;
      top.replaceChildren();
      const stock = button(state.stock.length ? `山札 ${state.stock.length}` : '山札を戻す', 'btn', () => {
        if (done) return;
        started = true;
        state = drawStock(state);
        selected = null;
        paint();
      });
      stock.disabled = done || (state.stock.length === 0 && state.waste.length === 0);
      top.append(stock);
      const waste = state.waste[state.waste.length - 1];
      const wasteBtn = button(waste ? cardLabel(waste) : '捨札', waste && isRed(waste) ? 'pcard red' : 'pcard', () => chooseWaste());
      if (!waste) wasteBtn.disabled = true;
      if (selected?.kind === 'waste') wasteBtn.classList.add('is-on');
      else if (waste) wasteBtn.classList.add('legal');
      top.append(wasteBtn);
      state.foundations.forEach((pile, suit) => {
        const topCard = pile[pile.length - 1];
        const node = button(topCard ? cardLabel(topCard) : '組', topCard && isRed(topCard) ? 'pcard red' : 'pcard', () => dropFoundation(suit));
        const moving = selectedCard();
        if (moving && canDropOnFoundation(moving, pile)) node.classList.add('legal');
        top.append(node);
      });
      table.replaceChildren();
      state.tableau.forEach((column, columnIndex) => {
        const pile = el('div', 'pile');
        if (column.length === 0) {
          const empty = button('K', 'pcard', () => dropColumn(columnIndex));
          const moving = selectedCard();
          if (moving && canDropOnTableau(moving, column)) empty.classList.add('legal');
          pile.append(empty);
        }
        column.forEach((card, index) => {
          const node = button(card.up ? cardLabel(card) : '', card.up ? (isRed(card) ? 'pcard red' : 'pcard') : 'pcard down', () => chooseRun(columnIndex, index));
          node.disabled = !card.up || done;
          const chosen = selected?.kind === 'run' && selected.column === columnIndex && index >= selected.index;
          if (chosen) node.classList.add('is-on');
          else if (card.up && movableRun(column, index) && !selected) node.classList.add('legal');
          pile.append(node);
        });
        table.append(pile);
      });
      actions.replaceChildren(button('自動回収', 'btn', () => {
        if (done) return;
        started = true;
        state = autoCollect(state);
        selected = null;
        finishIfWon();
        paint();
      }));
    };

    const finishIfWon = () => {
      if (!solitaireWon(state)) return;
      done = true;
      saveResult({ win: true, score: Math.max(seconds, 1), goal: 'low' });
      showResult({ heading: '完成', detail: `${seconds}秒`, onAgain: restart });
    };

    const chooseWaste = () => {
      const moving = selectedCard();
      if (selected && moving && state.waste.length > 0) {
        selected = selected.kind === 'waste' ? null : { kind: 'waste' };
        paint();
        return;
      }
      selected = { kind: 'waste' };
      paint();
    };

    const chooseRun = (column: number, index: number) => {
      const moving = selectedCard();
      const target = state.tableau[column] ?? [];
      if (moving && canDropOnTableau(moving, target) && !(selected?.kind === 'run' && selected.column === column)) {
        dropColumn(column);
        return;
      }
      if (!movableRun(state.tableau[column] ?? [], index)) return;
      started = true;
      selected = selected?.kind === 'run' && selected.column === column && selected.index === index ? null : { kind: 'run', column, index };
      paint();
    };

    const dropColumn = (column: number) => {
      if (!alive() || done) return;
      started = true;
      let next: Solitaire | null = null;
      if (selected?.kind === 'waste') next = moveWasteToTableau(state, column);
      if (selected?.kind === 'run') next = moveTableau(state, selected.column, selected.index, column);
      if (!next) return;
      state = next;
      selected = null;
      finishIfWon();
      paint();
    };

    const dropFoundation = (suit: number) => {
      if (!alive() || done) return;
      const moving = selectedCard();
      if (!moving || moving.suit !== suit) return;
      started = true;
      let next: Solitaire | null = null;
      if (selected?.kind === 'waste') next = moveWasteToFoundation(state);
      if (selected?.kind === 'run' && selected.index === (state.tableau[selected.column]?.length ?? 0) - 1) {
        next = moveTableauToFoundation(state, selected.column);
      }
      if (!next) return;
      state = next;
      selected = null;
      finishIfWon();
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
