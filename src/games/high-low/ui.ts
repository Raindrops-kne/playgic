import { cardLabel, isRed, rankLabel } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { guessHolds, highLowDeck, highLowValue } from './logic';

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
    const deck = highLowDeck();
    let index = 0;
    let streak = 0;
    let done = false;
    const status = el('p', 'status-line');
    const card = el('p', 'pcard big');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, card, actions, el('p', 'legend', '次のカードが大きいか小さいか。同じ数字は外れです。Aは一番大きい。'));

    const paint = () => {
      const current = deck[index];
      status.textContent = done ? `終了　${streak}連続` : `${streak}連続　残り ${deck.length - index - 1}枚`;
      if (!current) return;
      card.textContent = cardLabel(current);
      card.className = isRed(current) ? 'pcard big red' : 'pcard big';
      actions.replaceChildren();
      const high = button('High', 'btn primary', () => guess('high'));
      const low = button('Low', 'btn', () => guess('low'));
      high.disabled = done;
      low.disabled = done;
      actions.append(high, low);
    };

    const finish = (heading: string) => {
      done = true;
      paint();
      saveResult({ win: streak > 0, score: streak, goal: 'high' });
      showResult({ heading, detail: `${streak}連続`, onAgain: restart });
    };

    const guess = (kind: 'high' | 'low') => {
      if (!alive() || done) return;
      const current = deck[index];
      const next = deck[index + 1];
      if (!current || !next) {
        finish('山札が尽きました');
        return;
      }
      index += 1;
      if (!guessHolds(current, next, kind)) {
        card.textContent = `${cardLabel(next)}（${rankLabel(highLowValue(next) === 14 ? 1 : next.rank)}）`;
        finish('外れ');
        return;
      }
      streak += 1;
      if (index >= deck.length - 1) {
        paint();
        finish('最後まで当たり');
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
