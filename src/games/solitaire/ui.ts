import { cardButton } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { stockClass } from '../shared/pile';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  autoCollect,
  canDropOnFoundation,
  canDropOnTableau,
  dealSolitaire,
  drawStock,
  festivalFoundations,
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
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const festival = readRuleset() === 'variant';
    const drawCount = 1;
    let state = dealSolitaire();
    let selected: Selection = null;
    let seconds = 0;
    let started = false;
    let done = false;
    const status = el('p', 'status-line');
    const top = el('div', 'card-row');
    const table = el('div', 'solitaire');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, top, table, actions);

    const tick = window.setInterval(() => {
      if (!alive() || !started || done) return;
      seconds += 1;
      status.textContent = `${seconds}秒${festival ? '　変則' : ''}`;
    }, 1000);

    const selectedCard = (): PileCard | null => {
      if (selected?.kind === 'waste') return state.waste[state.waste.length - 1] ?? null;
      if (selected?.kind === 'run') return state.tableau[selected.column]?.[selected.index] ?? null;
      return null;
    };

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `完成　${seconds}秒${mark}` : `${seconds}秒${mark}`;
      top.replaceChildren();
      const stock = button(state.stock.length ? `山札 ${state.stock.length}` : '山札を戻す', stockClass(state.stock.length), () => {
        if (done) return;
        started = true;
        playSound('deal');
        state = drawStock(state, drawCount);
        if (festival) state = festivalFoundations(state);
        selected = null;
        paint();
      });
      stock.disabled = done || (state.stock.length === 0 && state.waste.length === 0);
      top.append(stock);
      const waste = state.waste[state.waste.length - 1];
      const wasteBtn = cardButton(waste ?? null, {
        empty: !waste,
        selected: selected?.kind === 'waste',
        className: waste && selected?.kind !== 'waste' ? 'legal' : '',
        disabled: !waste,
        label: waste ? undefined : '捨札',
        onClick: () => chooseWaste(),
      });
      top.append(wasteBtn);
      state.foundations.forEach((pile, suit) => {
        const topCard = pile[pile.length - 1];
        const moving = selectedCard();
        const legal = !!(moving && canDropOnFoundation(moving, pile));
        top.append(cardButton(topCard ?? null, {
          empty: !topCard,
          compact: true,
          className: legal ? 'legal' : '',
          label: topCard ? undefined : '組札',
          onClick: () => dropFoundation(suit),
        }));
      });
      table.replaceChildren();
      state.tableau.forEach((column, columnIndex) => {
        const pile = el('div', 'pile');
        if (column.length === 0) {
          const moving = selectedCard();
          const legal = !!(moving && canDropOnTableau(moving, column));
          pile.append(cardButton(null, {
            empty: true,
            compact: true,
            className: legal ? 'legal' : '',
            label: '空列',
            onClick: () => dropColumn(columnIndex),
          }));
        }
        column.forEach((card, index) => {
          const chosen = selected?.kind === 'run' && selected.column === columnIndex && index >= selected.index;
          const legal = card.up && movableRun(column, index) && !selected;
          pile.append(cardButton(card, {
            faceDown: !card.up,
            selected: chosen,
            compact: true,
            className: !chosen && legal ? 'legal' : '',
            disabled: !card.up || done,
            onClick: () => chooseRun(columnIndex, index),
          }));
        });
        table.append(pile);
      });
      actions.replaceChildren(button('自動回収', 'btn', () => {
        if (done) return;
        started = true;
        playSound('deal');
        flash(table);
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
      playSound('deal');
      state = festival ? festivalFoundations(next) : next;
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
      playSound('deal');
      flash(top);
      state = festival ? festivalFoundations(next) : next;
      selected = null;
      finishIfWon();
      paint();
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
