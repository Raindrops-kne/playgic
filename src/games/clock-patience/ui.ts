import { cardLabel, isRed } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { clockStep, dealClock } from './logic';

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
    let piles = dealClock();
    let current = 0;
    let seen = 0;
    let auto = false;
    let done = false;
    let last = '';
    let pending = 0;
    const status = el('p', 'status-line');
    const face = el('div', 'board-grid t4');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, face, actions, el('p', 'legend', 'めくった数字の位置から次を引きます。Kは中央。52枚めくれば完成。'));
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    const paint = () => {
      status.textContent = done ? '終局' : `${seen}枚　${last}　${auto ? '自動' : '1枚ずつ'}`;
      face.replaceChildren();
      for (const index of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0]) {
        const pile = piles[index] ?? [];
        const label = index === 0 ? 'K' : String(index);
        const node = button(`${label} ${pile.length}`, `sq${current === index ? ' legal' : ''}`, () => step());
        node.disabled = done;
        face.append(node);
      }
      actions.replaceChildren(
        button(auto ? '1枚ずつ' : '自動', 'btn', () => {
          auto = !auto;
          paint();
        }),
        button('めくる', 'btn primary', () => step()),
      );
      void order;
    };

    const finish = (won: boolean) => {
      done = true;
      paint();
      saveResult({ win: won });
      showResult({ heading: won ? '時計が埋まった' : 'Kが尽きた', detail: `${seen}枚`, onAgain: restart });
    };

    const step = () => {
      if (done) return;
      const next = clockStep(piles, current);
      if (!next) {
        finish(seen === 52);
        return;
      }
      piles = next.piles;
      current = next.current;
      seen += 1;
      last = cardLabel(next.card);
      if (seen === 52) {
        finish(true);
        return;
      }
      paint();
      if (auto) pending = window.setTimeout(step, 120);
    };

    paint();
    refreshRecord();
    void isRed;
    return () => window.clearTimeout(pending);
  }
}
