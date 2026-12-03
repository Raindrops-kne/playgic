import { playSound } from '../../components/game-ui/SoundManager';
import { ripple } from '../../components/game-ui/fx';
import { el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { averageMs, festivalAverage, waitMs } from './logic';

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
    const trials = 5;
    const samples: number[] = [];
    let phase: 'idle' | 'wait' | 'go' | 'done' = 'idle';
    let shownAt = 0;
    let timer = 0;
    const status = el('p', 'status-line');
    const pad = document.createElement('button');
    pad.type = 'button';
    pad.className = 'reflex-pad';
    pad.addEventListener('click', () => tap());
    root.replaceChildren(status, pad);

    const paint = () => {
      const mark = festival ? '　変則' : '';
      status.textContent = phase === 'done' ? `平均 ${averageMs(samples)} ms${mark}` : `${samples.length} / ${trials}${mark}`;
      pad.className = phase === 'go' ? 'reflex-pad go' : 'reflex-pad';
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
        playSound('click');
        paint();
      }, waitMs());
    };

    const tap = () => {
      if (!alive() || phase === 'done') return;
      ripple(pad);
      if (phase === 'idle') {
        arm();
        return;
      }
      if (phase === 'wait') {
        window.clearTimeout(timer);
        status.textContent = 'フライング';
        pad.textContent = 'フライング';
        playSound('click');
        timer = window.setTimeout(() => {
          if (alive()) arm();
        }, 700);
        return;
      }
      samples.push(Math.max(0, Math.round(performance.now() - shownAt)));
      playSound('deal');
      if (samples.length >= trials) {
        phase = 'done';
        const average = festival ? festivalAverage(samples) : averageMs(samples);
        paint();
        playSound('win');
        saveResult({ win: true, score: average, goal: 'low' });
        showResult({ heading: `${trials}回の平均`, detail: `${average} ms`, onAgain: restart });
        return;
      }
      arm();
    };

    paint();
    refreshRecord();
    return () => window.clearTimeout(timer);
  }
}
