import { button, el, hideResult, refreshRecord, saveResult, session, showResult, sleep } from '../shared/shell';
import { makeDigits, showMs } from './logic';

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
    let length = 3;
    let best = 0;
    let secret = '';
    let entry = '';
    let phase: 'show' | 'input' | 'done' = 'show';
    const status = el('p', 'status-line');
    const figure = el('p', 'pcard big', '');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, figure, actions, el('p', 'legend', '表示が消えたら、同じ数字を入れます。'));

    const paint = () => {
      status.textContent = phase === 'done' ? `到達 ${best}桁` : `${length}桁　最高 ${best}`;
      figure.textContent = phase === 'show' ? secret : phase === 'input' ? entry || '？' : String(best);
      actions.replaceChildren();
      if (phase !== 'input') return;
      for (let digit = 0; digit <= 9; digit += 1) actions.append(button(String(digit), 'btn', () => type(String(digit))));
      actions.append(button('消す', 'btn', () => {
        entry = entry.slice(0, -1);
        paint();
      }));
      actions.append(button('決定', 'btn primary', submit));
    };

    const round = async () => {
      secret = makeDigits(length);
      entry = '';
      phase = 'show';
      paint();
      await sleep(showMs(length));
      if (!alive() || phase === 'done') return;
      phase = 'input';
      paint();
    };

    const type = (digit: string) => {
      if (phase !== 'input' || entry.length >= length) return;
      entry += digit;
      paint();
    };

    const submit = () => {
      if (phase !== 'input') return;
      if (entry === secret) {
        best = length;
        length += 1;
        void round();
        return;
      }
      phase = 'done';
      paint();
      saveResult({ win: best >= 3, score: best, goal: 'high' });
      showResult({ heading: 'ここまで', detail: `${best}桁`, onAgain: restart });
    };

    void round();
    refreshRecord();
    return () => {};
  }
}
