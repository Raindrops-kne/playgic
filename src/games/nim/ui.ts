import {
  announce,
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  saveResult,
  seatName,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import { applyTake, bestTake, NIM_START, stonesLeft } from './logic';

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  let stop = () => {};
  const restart = () => {
    stop();
    hideResult();
    stop = play(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    let piles: number[] = [...NIM_START];
    let seat = 0;
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const rows = el('div', 'nim-rows');
    root.replaceChildren(status, rows, el('p', 'legend', '金色の石から先を、その山から取ります。最後の1個を取ると負けです。'));

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = done ? '終局' : `${names[seat]}の番　残り ${stonesLeft(piles)}`;
      rows.replaceChildren();
      piles.forEach((count, index) => {
        const row = el('div', 'row-actions');
        for (let stone = 0; stone < count; stone += 1) {
          const node = button('●', 'btn legal', () => {
            if (!human()) return;
            void take(index, count - stone);
          });
          node.disabled = done || !human();
          row.append(node);
        }
        if (count === 0) row.append(el('span', 'clue', '空'));
        rows.append(row);
      });
    };

    const take = async (index: number, count: number) => {
      if (!alive() || done) return;
      const next = applyTake(piles, index, count);
      if (!next) return;
      piles = next;
      if (stonesLeft(piles) === 0) {
        done = true;
        const winner = seat === 0 ? 1 : 0;
        paint();
        const names = [seatName(mode, 0), seatName(mode, 1)];
        saveResult({ win: winner === 0 });
        showResult({ heading: `${names[winner]}の勝ち`, detail: '最後の石を取りました。', onAgain: restart });
        return;
      }
      seat = seat === 0 ? 1 : 0;
      paint();
      if (alive() && !human()) {
        await sleep(360);
        const move = bestTake(piles);
        if (move) await take(move.index, move.count);
      }
    };

    paint();
    refreshRecord();
    announce('最後の石を取った方が負けです');
    return () => {};
  }
}
