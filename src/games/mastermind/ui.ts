import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { festivalReveal, markGuess, MM_COLORS, MM_GUESSES, MM_SLOTS, randomCode } from './logic';

const NAMES = ['墨', '赤', '青', '緑', '金', '紫'];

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
    const slots = MM_SLOTS;
    const guesses = MM_GUESSES;
    const secret = randomCode(Math.random, false, slots);
    const history: Array<{ guess: number[]; hit: number; blow: number }> = [];
    let known = Array.from({ length: slots }, () => false);
    let draft = Array.from({ length: slots }, () => 0);
    let cursor = 0;
    let done = false;
    const status = el('p', 'status-line');
    const log = el('div', 'nim-rows');
    const draftRow = el('div', 'mm-row');
    const colors = el('div', 'row-actions');
    root.replaceChildren(status, log, draftRow, colors);

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `${history.length}/${guesses}${mark}`;
      log.replaceChildren();
      history.forEach((turn) => {
        const row = el('div', 'mm-row');
        turn.guess.forEach((color) => {
          const peg = el('span', `mm-peg c${color}`);
          peg.setAttribute('aria-label', NAMES[color] ?? '');
          row.append(peg);
        });
        const mark = el('span', 'mm-mark');
        const pins = el('span', 'seed-bed');
        pins.setAttribute('aria-hidden', 'true');
        for (let pin = 0; pin < turn.hit; pin += 1) pins.append(el('i', 'pin pin-hit'));
        for (let pin = 0; pin < turn.blow; pin += 1) pins.append(el('i', 'pin pin-blow'));
        mark.append(pins, el('span', 'mm-caption', `位置 ${turn.hit}　色 ${turn.blow}`));
        row.append(mark);
        log.append(row);
      });
      draftRow.replaceChildren();
      draft.forEach((color, index) => {
        const node = button('', `mm-peg c${color}${cursor === index ? ' legal' : ''}`, () => {
          cursor = index;
          paint();
        });
        node.setAttribute('aria-label', NAMES[color] ?? '');
        draftRow.append(node);
      });
      colors.replaceChildren();
      for (let color = 0; color < MM_COLORS; color += 1) {
        colors.append(button(NAMES[color] ?? '', `btn c${color}`, () => {
          playSound('click');
          if (!known[cursor]) draft[cursor] = color;
          let next = (cursor + 1) % slots;
          for (let step = 0; step < slots && known[next]; step += 1) next = (next + 1) % slots;
          cursor = next;
          paint();
        }));
      }
      const submit = button('判定', 'btn primary', guess);
      submit.disabled = done;
      colors.append(submit);
    };

    const guess = () => {
      if (done) return;
      known.forEach((locked, index) => {
        if (locked) draft[index] = secret[index] ?? 0;
      });
      const mark = markGuess(secret, draft);
      history.push({ guess: [...draft], ...mark });
      if (festival) {
        known = festivalReveal(secret, draft, known);
        known.forEach((locked, index) => {
          if (locked) draft[index] = secret[index] ?? 0;
        });
      }
      flash(log, mark.hit === slots ? 'win' : 'click');
      if (mark.hit === slots) {
        done = true;
        paint();
        saveResult({ win: true, score: history.length, goal: 'low' });
        showResult({ heading: '解読', detail: `${history.length}手`, onAgain: restart });
        return;
      }
      if (history.length >= guesses) {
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
