import { cardButton } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { highLowDeck, highLowResult } from './logic';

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
    const deck = highLowDeck();
    let index = 0;
    let streak = 0;
    let done = false;
    const status = el('p', 'status-line');
    const stage = el('div', 'card-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, stage, actions);

    const paint = () => {
      const current = deck[index];
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `終了　${streak}連続${mark}` : `${streak}連続　残り ${deck.length - index - 1}枚${mark}`;
      stage.replaceChildren(current ? cardButton(current, { label: '場の札' }) : cardButton(null, { faceDown: true }));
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
      playSound('deal');
      index += 1;
      const result = highLowResult(current, next, kind, festival);
      if (result === 'miss') {
        stage.replaceChildren(cardButton(next, { reveal: true }));
        flash(stage, 'click');
        finish('外れ');
        return;
      }
      streak += result === 'surge' ? 2 : 1;
      flash(stage, 'deal');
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
