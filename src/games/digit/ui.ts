import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult, sleep } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { digitMatches, makeDigits, showMs } from './logic';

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
    const reverse = readRuleset() === 'variant';
    let length = 3;
    let best = 0;
    let secret = '';
    let entry = '';
    let phase: 'show' | 'input' | 'done' = 'show';
    const status = el('p', 'status-line');
    const row = el('div', 'digit-row');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, row, actions);

    const paint = () => {
      const mark = reverse ? '　変則' : '';
      status.textContent = phase === 'done' ? `到達 ${best}桁${mark}` : `${length}桁　最高 ${best}${mark}`;
      row.replaceChildren();
      const shown = phase === 'show' ? secret : phase === 'done' ? String(best) : entry;
      const tiles = phase === 'input' ? Math.max(length, 1) : Math.max(shown.length, 1);
      for (let index = 0; index < tiles; index += 1) {
        const tile = el('span', 'digit-tile');
        const char = shown[index];
        if (phase === 'input' && !char) tile.classList.add('is-down');
        else tile.textContent = char ?? '';
        row.append(tile);
      }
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
      if (!alive()) return;
      phase = 'input';
      playSound('deal');
      paint();
    };

    const type = (digit: string) => {
      if (phase !== 'input' || entry.length >= length) return;
      entry += digit;
      playSound('click');
      paint();
    };

    const submit = () => {
      if (phase !== 'input') return;
      if (digitMatches(secret, entry, reverse)) {
        best = length;
        length += reverse ? 2 : 1;
        flash(row, 'deal');
        void round();
        return;
      }
      phase = 'done';
      paint();
      playSound('click');
      saveResult({ win: best >= 3, score: best, goal: 'high' });
      showResult({ heading: 'ここまで', detail: `${best}桁`, onAgain: restart });
    };

    void round();
    refreshRecord();
    return () => {};
  }
}
