import { button, el, hideResult, refreshRecord, saveResult, session, showResult, sleep } from '../shared/shell';
import { nextSequence } from './logic';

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
    let sequence: number[] = [];
    let progress = 0;
    let phase: 'watch' | 'play' | 'done' = 'watch';
    let lit = -1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t3');
    root.replaceChildren(status, grid, el('p', 'legend', '光った順に、同じマスをタップします。'));

    const paint = () => {
      status.textContent = phase === 'done' ? `到達 ${Math.max(sequence.length - 1, 0)}` : phase === 'watch' ? '見て' : `ラウンド ${sequence.length}`;
      grid.replaceChildren();
      for (let index = 0; index < 9; index += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = index === lit ? 'sq on-light' : 'sq';
        cell.disabled = phase !== 'play';
        if (phase === 'play') cell.classList.add('legal');
        cell.addEventListener('click', () => choose(index));
        grid.append(cell);
      }
    };

    const show = async () => {
      phase = 'watch';
      progress = 0;
      sequence = nextSequence(sequence);
      paint();
      for (const cell of sequence) {
        await sleep(220);
        if (!alive()) return;
        lit = cell;
        paint();
        await sleep(420);
        if (!alive()) return;
        lit = -1;
        paint();
      }
      phase = 'play';
      paint();
    };

    const choose = (index: number) => {
      if (!alive() || phase !== 'play') return;
      lit = index;
      paint();
      if (sequence[progress] !== index) {
        phase = 'done';
        const reached = Math.max(sequence.length - 1, 0);
        paint();
        saveResult({ win: reached > 0, score: reached, goal: 'high' });
        showResult({ heading: 'ここまで', detail: `${reached}ラウンド`, onAgain: restart });
        return;
      }
      progress += 1;
      window.setTimeout(() => {
        if (!alive() || phase !== 'play') return;
        lit = -1;
        paint();
      }, 120);
      if (progress >= sequence.length) void show();
    };

    void show();
    refreshRecord();
    return () => {};
  }
}
