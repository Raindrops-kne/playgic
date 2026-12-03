import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { markGuess, MM_COLORS, MM_GUESSES, MM_SLOTS, randomCode } from './logic';

const NAMES = ['墨', '赤', '青', '緑', '金', '紫'];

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
    const secret = randomCode();
    const history: Array<{ guess: number[]; hit: number; blow: number }> = [];
    let draft = [0, 0, 0, 0];
    let cursor = 0;
    let done = false;
    const status = el('p', 'status-line');
    const log = el('div', 'nim-rows');
    const draftRow = el('div', 'row-actions');
    const colors = el('div', 'row-actions');
    root.replaceChildren(status, log, draftRow, colors, el('p', 'legend', '4色を当てる。黒ピンは位置も一致、白ピンは色だけ一致。'));

    const paint = () => {
      status.textContent = done ? '終局' : `${history.length}/${MM_GUESSES}`;
      log.replaceChildren();
      history.forEach((turn) => {
        const row = el('div', 'row-actions');
        turn.guess.forEach((color) => row.append(el('span', `sq c${color}`, NAMES[color] ?? '')));
        row.append(el('span', 'status-line', `位置 ${turn.hit}　色 ${turn.blow}`));
        log.append(row);
      });
      draftRow.replaceChildren();
      draft.forEach((color, index) => {
        const node = button(NAMES[color] ?? '', `sq c${color}${cursor === index ? ' legal' : ''}`, () => {
          cursor = index;
          paint();
        });
        draftRow.append(node);
      });
      colors.replaceChildren();
      for (let color = 0; color < MM_COLORS; color += 1) {
        colors.append(button(NAMES[color] ?? '', `btn c${color}`, () => {
          draft[cursor] = color;
          cursor = (cursor + 1) % MM_SLOTS;
          paint();
        }));
      }
      const submit = button('判定', 'btn primary', guess);
      submit.disabled = done;
      colors.append(submit);
    };

    const guess = () => {
      if (done) return;
      const mark = markGuess(secret, draft);
      history.push({ guess: [...draft], ...mark });
      if (mark.hit === MM_SLOTS) {
        done = true;
        paint();
        saveResult({ win: true, score: history.length, goal: 'low' });
        showResult({ heading: '解読', detail: `${history.length}手`, onAgain: restart });
        return;
      }
      if (history.length >= MM_GUESSES) {
        done = true;
        paint();
        saveResult({ win: false });
        showResult({ heading: '解読できず', detail: secret.map((color) => NAMES[color]).join(' '), onAgain: restart });
        return;
      }
      paint();
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
