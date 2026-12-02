import { announce, button, el, hideResult, refreshRecord, rootMeta, saveResult, session, showResult } from '../shared/shell';
import { commit } from '../shared/stats';
import { appendRemaining, cleared, firstPair, isPair } from './logic';

const COLS = 7;

export function mount(root: HTMLElement): void {
  const life = session();
  const restart = () => {
    hideResult();
    play(life.start());
  };
  restart();

  function play(token: number): void {
    let values: Array<number | null> = Array.from({ length: COLS * 6 }, () => 1 + Math.floor(Math.random() * 9));
    let selected: number | null = null;
    let pairs = 0;
    let adds = 0;
    let noted = false;
    const alive = () => life.alive(token);
    const status = el('p', 'status-line');
    const grid = el('div', 'num-grid');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, grid, el('p', 'legend', '同じ数字、または足して10。金色がいま消せる相手です。'), actions);

    const score = (done = false) => pairs * 20 - adds * 10 + (done ? 100 : 0);

    const note = (done = false) => {
      const { slug } = rootMeta();
      commit(slug, { play: !noted, score: score(done), goal: 'high', win: done });
      noted = true;
      refreshRecord();
    };

    const paint = (hint: [number, number] | null = null) => {
      if (!alive()) return;
      const partners = new Set<number>();
      if (selected !== null) {
        values.forEach((value, index) => {
          if (value !== null && selected !== null && isPair(values, COLS, selected, index)) partners.add(index);
        });
      }
      status.textContent = `${score()}点　消したペア ${pairs}　行追加 ${adds}`;
      grid.replaceChildren();
      values.forEach((value, index) => {
        const cell = button(value === null ? '' : String(value), 'num', () => choose(index));
        if (value === null) cell.classList.add('gone');
        if (index === selected) cell.classList.add('is-on');
        if (partners.has(index) || (hint && (hint[0] === index || hint[1] === index))) cell.classList.add('legal');
        cell.disabled = value === null;
        grid.append(cell);
      });
      const stuck = firstPair(values, COLS) === null && !cleared(values);
      actions.replaceChildren(
        button('ヒント', 'btn', () => {
          const pair = firstPair(values, COLS);
          if (pair) paint(pair);
          else announce('いま消せるペアはありません');
        }),
        button('行を追加', stuck ? 'btn primary' : 'btn', () => {
          values = appendRemaining(values, COLS);
          adds += 1;
          selected = null;
          if (pairs > 0) note(false);
          paint();
        }),
      );
    };

    const choose = (index: number) => {
      if (values[index] === null) return;
      if (selected === null) {
        selected = index;
        paint();
        return;
      }
      if (selected === index) {
        selected = null;
        paint();
        return;
      }
      if (!isPair(values, COLS, selected, index)) {
        selected = index;
        paint();
        return;
      }
      values[selected] = null;
      values[index] = null;
      selected = null;
      pairs += 1;
      if (cleared(values)) {
        note(true);
        paint();
        showResult({ heading: '全消し', detail: `${score(true)}点。ペア ${pairs}、行追加 ${adds}。`, onAgain: restart });
        return;
      }
      note(false);
      paint();
    };

    paint();
    refreshRecord();
  }
}
