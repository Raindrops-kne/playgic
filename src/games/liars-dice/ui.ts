import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../shared/ai-turn';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { renderDice } from '../shared/dice';
import {
  announce, button, currentMode, el, hideResult, onMode, refreshRecord, rollFace, saveResult, seatName, session, showResult, type PlayMode,
} from '../shared/shell';
import { countBadge } from '../shared/pile';
import { bidLegal, bidStands, suggestBid, type Bid } from './logic';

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
  onRuleset(() => restart());
  restart();

  function play(token: number): () => void {
    const alive = () => life.alive(token);
    const wild = readRuleset() === 'variant';
    let dice = [5, 5];
    let hands = [Array.from({ length: 5 }, () => rollFace()), Array.from({ length: 5 }, () => rollFace())];
    let seat = 0;
    let bid: Bid | null = null;
    let draft: Bid = { count: 1, face: 2 };
    let done = false;
    const human = () => mode === 'local' || seat === 0;
    const status = el('p', 'status-line');
    const mine = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const hidden = el('div', 'dice-row');
    root.replaceChildren(status, hidden, mine, actions);

    const finish = (loser: 0 | 1, detail: string) => {
      dice[loser] -= 1;
      if (dice[loser] <= 0) {
        done = true;
        const winner = loser === 0 ? 1 : 0;
        paint();
        saveResult({ win: winner === 0 });
        showResult({ heading: `${seatName(mode, winner)}の勝ち`, detail, onAgain: restart });
        return;
      }
      hands = [Array.from({ length: dice[0] }, () => rollFace()), Array.from({ length: dice[1] }, () => rollFace())];
      bid = null;
      draft = { count: 1, face: 2 };
      seat = loser === 0 ? 1 : 0;
      paint();
      if (alive() && !human()) void ai();
    };

    const paint = () => {
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const claim = bid ? `${bid.count}個の${bid.face}` : '宣言なし';
      const mark = wild ? '　変則' : '';
      status.textContent = done ? `終局${mark}` : `${names[seat]}の番　${claim}　ダイス ${dice[0]}-${dice[1]}${mark}`;
      hidden.replaceChildren(countBadge(`相手 ${dice[1]}`));
      renderDice(mine, hands[0] ?? []);
      actions.replaceChildren();
      if (done || !human()) return;
      for (const face of [1, 2, 3, 4, 5, 6]) {
        const node = button(String(face), face === draft.face ? 'btn primary' : 'btn', () => {
          draft = { ...draft, face };
          paint();
        });
        actions.append(node);
      }
      actions.append(button('−', 'btn', () => {
        draft = { ...draft, count: Math.max(1, draft.count - 1) };
        paint();
      }));
      actions.append(el('span', 'status-line', `${draft.count}個`));
      actions.append(button('＋', 'btn', () => {
        draft = { ...draft, count: Math.min(dice[0] + dice[1], draft.count + 1) };
        paint();
      }));
      const total = dice[0] + dice[1];
      actions.append(button('宣言', 'btn primary', () => {
        if (!bidLegal(bid, draft, total)) return;
        playSound('dice');
        bid = { ...draft };
        seat = seat === 0 ? 1 : 0;
        paint();
        if (alive() && !human()) void ai();
      }));
      const doubt = button('ダウト', 'btn', () => call());
      doubt.disabled = !bid;
      actions.append(doubt);
    };

    const call = () => {
      if (!bid || done) return;
      const stands = bidStands(hands, bid, wild);
      const bidder = seat === 0 ? 1 : 0;
      const loser = (stands ? seat : bidder) as 0 | 1;
      announce(stands ? '宣言どおりでした' : 'ブラフでした');
      finish(loser, stands ? `${bid.count}個以上の${bid.face}がありました` : `${bid.face}は足りませんでした`);
    };

    const ai = async () => {
      if (!alive() || done || human()) return;
      const idea = suggestBid(hands[1] ?? [], dice[0], bid, dice[0] + dice[1], wild);
      await playAiBeat({
        alive,
        sound: 'dice',
        tone: idea === 'doubt' ? 'danger' : 'calm',
        aim: () => root.querySelector('.dice-row'),
        act: () => {
          if (idea === 'doubt') {
            call();
            return;
          }
          bid = idea;
          seat = 0;
          paint();
        },
      });
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
