import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { averageMs, waitMs } from './logic';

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
    const samples: number[] = [];
    let phase: 'idle' | 'wait' | 'go' | 'done' = 'idle';
    let shownAt = 0;
    let timer = 0;
    const status = el('p', 'status-line');
    const pad = button('待機', 'sq reflex', () => tap());
    root.replaceChildren(status, pad, el('p', 'legend', '色が変わってから、すぐタップ。早く押すとフライングです。'));

    const paint = () => {
      status.textContent = phase === 'done' ? `平均 ${averageMs(samples)} ms` : `${samples.length} / 5`;
      pad.className = phase === 'go' ? 'sq reflex go' : 'sq reflex';
      pad.textContent = phase === 'go' ? '今' : phase === 'wait' ? '…' : phase === 'done' ? '完了' : 'スタート';
    };

    const arm = () => {
      phase = 'wait';
      paint();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!alive() || phase !== 'wait') return;
        phase = 'go';
        shownAt = performance.now();
        paint();
      }, waitMs());
    };

    const tap = () => {
      if (!alive() || phase === 'done') return;
      if (phase === 'idle') {
        arm();
        return;
      }
      if (phase === 'wait') {
        window.clearTimeout(timer);
        status.textContent = 'フライング';
        pad.textContent = 'フライング';
        timer = window.setTimeout(() => {
          if (alive()) arm();
        }, 700);
        return;
      }
      samples.push(Math.max(0, Math.round(performance.now() - shownAt)));
      if (samples.length >= 5) {
        phase = 'done';
        const average = averageMs(samples);
        paint();
        saveResult({ win: true, score: average, goal: 'low' });
        showResult({ heading: '5回の平均', detail: `${average} ms`, onAgain: restart });
        return;
      }
      arm();
    };

    paint();
    refreshRecord();
    return () => window.clearTimeout(timer);
  }
}
