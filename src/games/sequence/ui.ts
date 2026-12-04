import { pieceVisual } from '../../components/game-ui/PieceVisual';
import { playSound } from '../../components/game-ui/SoundManager';
import { flash } from '../../components/game-ui/fx';
import { el, hideResult, paced, refreshRecord, saveResult, session, showResult, sleep } from '../shared/shell';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { nextSequence } from './logic';

const TONES = ['dark', 'light', 'gold'] as const;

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
    let sequence: number[] = [];
    let progress = 0;
    let phase: 'watch' | 'play' | 'done' = 'watch';
    let lit = -1;
    const status = el('p', 'status-line');
    const grid = el('div', 'board-grid t3');
    root.replaceChildren(status, grid);

    const paint = () => {
      const mark = reverse ? '　変則' : '';
      status.textContent = phase === 'done'
        ? `到達 ${Math.max(sequence.length - 1, 0)}${mark}`
        : phase === 'watch'
          ? `見て${mark}`
          : `ラウンド ${sequence.length}${mark}`;
      grid.replaceChildren();
      for (let index = 0; index < 9; index += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = index === lit ? 'sq on-light' : 'sq';
        cell.append(pieceVisual(TONES[index % 3] ?? 'gold', { glow: index === lit }));
        cell.disabled = phase !== 'play';
        if (phase === 'play') cell.classList.add('legal');
        cell.addEventListener('click', () => choose(index));
        grid.append(cell);
      }
    };

    const expectedAt = (step: number) => (reverse ? sequence[sequence.length - 1 - step] : sequence[step]);

    const show = async () => {
      phase = 'watch';
      progress = 0;
      sequence = nextSequence(sequence, Math.random, reverse ? 2 : 1);
      paint();
      for (const cell of sequence) {
        await sleep(380);
        if (!alive()) return;
        lit = cell;
        playSound('click');
        paint();
        await sleep(720);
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
      playSound('click');
      paint();
      if (expectedAt(progress) !== index) {
        phase = 'done';
        const reached = Math.max(sequence.length - 1, 0);
        paint();
        saveResult({ win: reached > 0, score: reached, goal: 'high' });
        showResult({ heading: 'ここまで', detail: `${reached}ラウンド`, onAgain: restart });
        return;
      }
      progress += 1;
      flash(grid.children.item(index), 'deal');
      window.setTimeout(() => {
        if (!alive() || phase !== 'play') return;
        lit = -1;
        paint();
      }, paced(420));
      if (progress >= sequence.length) void show();
    };

    void show();
    refreshRecord();
    return () => {};
  }
}
