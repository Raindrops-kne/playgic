import { onRuleset, readRuleset } from '../shared/ruleset';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { dealTen, evaluateTen, expressionNumbers, usesExactNumbers } from './logic';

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
    let round = dealTen(Math.random, false);
    let tokens: string[] = [];
    let score = 0;
    let left = 60;
    let ended = false;
    const status = el('p', 'status-line');
    const expression = el('p', 'status-line');
    const numbers = el('div', 'row-actions');
    const ops = el('div', 'row-actions');
    root.replaceChildren(status, expression, numbers, ops);

    const tick = window.setInterval(() => {
      if (!alive() || ended) return;
      left -= 1;
      status.textContent = `残り ${left}秒　${score}問`;
      if (left <= 0) finish();
    }, 1000);

    const usedCounts = () => {
      const counts = new Map<number, number>();
      for (const value of expressionNumbers(tokens.join(''))) counts.set(value, (counts.get(value) ?? 0) + 1);
      return counts;
    };

    const paint = () => {
      status.textContent = ended ? `終了　${score}問` : `残り ${left}秒　${score}問${festival ? '　変則' : ''}`;
      expression.textContent = tokens.join(' ') || '式';
      const counts = usedCounts();
      const seen = new Map<number, number>();
      numbers.replaceChildren();
      for (const value of round.numbers) {
        const seenCount = seen.get(value) ?? 0;
        seen.set(value, seenCount + 1);
        const spent = counts.get(value) ?? 0;
        const node = button(String(value), 'btn read-num', () => push(String(value)));
        node.disabled = ended || spent > seenCount;
        if (!node.disabled) node.classList.add('legal');
        numbers.append(node);
      }
      ops.replaceChildren();
      for (const label of ['+', '−', '×', '÷', '(', ')']) {
        ops.append(button(label, 'btn', () => push(label === '−' ? '-' : label)));
      }
      ops.append(button('消す', 'btn', () => {
        tokens.pop();
        paint();
      }));
      ops.append(button('10？', 'btn primary', check));
      ops.append(button('スキップ', 'btn', () => {
        round = dealTen(Math.random, false);
        tokens = [];
        paint();
      }));
    };

    const push = (token: string) => {
      if (!alive() || ended) return;
      tokens.push(token);
      paint();
    };

    const check = () => {
      if (!alive() || ended) return;
      const source = tokens.join('');
      const value = evaluateTen(source);
      if (value === null || Math.abs(value - 10) > 1e-6 || !usesExactNumbers(source, round.numbers)) {
        expression.textContent = '10になりません';
        return;
      }
      score += festival && /[×÷]/.test(source) ? 2 : 1;
      round = dealTen(Math.random, false);
      tokens = [];
      paint();
    };

    const finish = () => {
      if (ended) return;
      ended = true;
      paint();
      saveResult({ win: score > 0, score, goal: 'high' });
      showResult({ heading: '時間切れ', detail: `${score}問`, onAgain: restart });
    };

    paint();
    refreshRecord();
    return () => window.clearInterval(tick);
  }
}
