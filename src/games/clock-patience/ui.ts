import { cardButton } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { countBadge } from '../shared/pile';
import { button, el, hideResult, paced, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import type { Card } from '../shared/cards';
import { clockNeighbor, clockStep, dealClock } from './logic';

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
    const festival = readRuleset() === 'variant';
    const perPile = 4;
    const goal = 13 * perPile;
    let piles = dealClock(Math.random, perPile);
    let current = 0;
    let seen = 0;
    let auto = false;
    let done = false;
    let last: Card | null = null;
    let pending = 0;
    const status = el('p', 'status-line');
    const shown = el('div', 'card-row');
    const face = el('div', 'board-grid t4');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, shown, face, actions);

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `${seen} / ${goal}枚${auto ? '　自動' : ''}${mark}`;
      shown.replaceChildren(last ? cardButton(last, { label: 'めくった札' }) : cardButton(null, { faceDown: true, label: '未めくり' }));
      face.replaceChildren();
      for (const index of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0]) {
        const pile = piles[index] ?? [];
        const node = el('div', `sq${current === index ? ' legal' : ''}`);
        node.append(cardButton(null, {
          faceDown: pile.length > 0,
          empty: pile.length === 0,
          compact: true,
          disabled: done,
          label: index === 0 ? '中央' : `${index}時`,
          onClick: () => step(),
        }));
        node.append(countBadge(pile.length));
        face.append(node);
      }
      actions.replaceChildren(
        button(auto ? '1枚ずつ' : '自動', 'btn', () => {
          auto = !auto;
          paint();
        }),
        button('めくる', 'btn primary', () => step()),
      );
    };

    const finish = (won: boolean) => {
      done = true;
      paint();
      if (won) playSound('win');
      saveResult({ win: won });
      showResult({ heading: won ? '時計が埋まった' : 'Kが尽きた', detail: `${seen}枚`, onAgain: restart });
    };

    const step = () => {
      if (done) return;
      const from = current;
      const next = clockStep(piles, current);
      if (!next) {
        finish(seen === goal);
        return;
      }
      playSound('deal');
      piles = next.piles;
      current = next.current;
      seen += 1;
      if (festival) {
        const bonus = clockNeighbor(piles, from);
        piles = bonus.piles;
        if (bonus.card) seen += 1;
      }
      last = next.card;
      if (seen === goal) {
        finish(true);
        return;
      }
      paint();
      if (auto) pending = window.setTimeout(step, paced(780));
    };

    paint();
    refreshRecord();
    return () => window.clearTimeout(pending);
  }
}
