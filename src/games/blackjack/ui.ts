import { playingCard } from '../../components/game-ui/PlayingCard';
import { playSound } from '../../components/game-ui/SoundManager';
import { playAiBeat } from '../../games/shared/ai-turn';
import { handTotal, type Card } from '../shared/cards';
import { button, el, hideResult, refreshRecord, saveResult, session, showResult } from '../shared/shell';
import { chipTray } from '../shared/pile';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { dealBlackjack, dealerPlays, hitCard, isNatural, settleChips, STARTING_CHIPS } from './logic';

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
    const festival = readRuleset() === 'variant';
    const alive = () => life.alive(token);
    let chips = STARTING_CHIPS;
    let bet = 100;
    let phase: 'bet' | 'play' | 'done' = 'bet';
    let deck: Card[] = [];
    let player: Card[] = [];
    let dealer: Card[] = [];
    let hole = true;
    let revealHole = false;
    const status = el('p', 'status-line');
    const dealerRow = el('div', 'card-row');
    const playerRow = el('div', 'card-row');
    const bank = el('div', 'chip-bank');
    const actions = el('div', 'row-actions');
    root.replaceChildren(status, el('p', 'kicker', 'ディーラー'), dealerRow, el('p', 'kicker', 'あなた'), playerRow, bank, actions);

    const paint = () => {
      const playerTotal = player.length ? handTotal(player) : 0;
      const dealerShown = hole ? dealer.slice(0, 1) : dealer;
      const dealerTotal = dealerShown.length ? handTotal(dealerShown) : 0;
      const mark = festival ? '　変則' : '';
      status.textContent = phase === 'bet' ? `チップ ${chips}　賭け ${bet}${mark}` : `チップ ${chips}　賭け ${bet}　あなた ${playerTotal}　ディーラー ${hole ? '?' : dealerTotal}${mark}`;
      bank.replaceChildren(
        chipTray('所持', Math.max(0, Math.round(chips / 50)), 'casino-chip', 8, chips),
        chipTray('賭け', Math.max(0, Math.round(bet / 50)), 'casino-chip', 8, bet),
      );
      dealerRow.replaceChildren(
        ...(dealer.length
          ? dealer.map((card, index) =>
              playingCard(card, { faceDown: hole && index === 1, reveal: revealHole && index === 1 }),
            )
          : [playingCard(null, { faceDown: true })]),
      );
      playerRow.replaceChildren(...(player.length ? player.map((card) => playingCard(card)) : [playingCard(null, { faceDown: true })]));
      revealHole = false;
      actions.replaceChildren();
      if (phase === 'bet') {
        const down = button('−50', 'btn', () => {
          bet = Math.max(50, bet - 50);
          paint();
        });
        const up = button('+50', 'btn', () => {
          bet = Math.min(chips, bet + 50);
          paint();
        });
        const deal = button('配る', 'btn primary', () => {
          playSound('deal');
          startHand();
        });
        deal.disabled = chips < bet;
        actions.append(down, up, deal);
      } else if (phase === 'play') {
        actions.append(
          button('ヒット', 'btn primary', () => {
            playSound('deal');
            hit();
          }),
        );
        actions.append(button('スタンド', 'btn', () => stand()));
        const double = button('ダブル', 'btn', () => doubleDown());
        double.disabled = player.length !== 2 || chips < bet * 2;
        actions.append(double);
      } else actions.append(button('次の手', 'btn primary', () => {
        phase = chips >= 50 ? 'bet' : 'done';
        if (chips < 50) {
          showResult({ heading: 'チップがなくなりました', detail: `${chips}枚`, onAgain: restart });
          return;
        }
        bet = Math.min(bet, chips);
        player = [];
        dealer = [];
        paint();
      }));
    };

    const finishHand = (nextChips: number, detail: string, won: boolean) => {
      chips = nextChips;
      hole = false;
      revealHole = true;
      phase = 'done';
      paint();
      saveResult({ win: won, score: chips, goal: 'high' });
      if (chips < 50) showResult({ heading: 'チップがなくなりました', detail: `${chips}枚`, onAgain: restart });
      else status.textContent = `${detail}　チップ ${chips}`;
    };

    const startHand = () => {
      if (!alive() || chips < bet) return;
      const dealt = dealBlackjack();
      deck = dealt.deck;
      player = dealt.player;
      dealer = dealt.dealer;
      hole = true;
      phase = 'play';
      if (isNatural(player) || isNatural(dealer)) {
        const next = settleChips(player, dealer, bet, chips, festival);
        finishHand(next, next > chips ? 'ブラックジャック' : next === chips ? '引き分け' : 'ディーラーのブラックジャック', next > chips);
        return;
      }
      paint();
    };

    const hit = () => {
      if (!alive() || phase !== 'play') return;
      const drawn = hitCard(deck, player);
      if (!drawn) return;
      deck = drawn.deck;
      player = drawn.hand;
      if (handTotal(player) > 21) {
        hole = false;
        finishHand(settleChips(player, dealer, bet, chips, festival), 'バースト', false);
        return;
      }
      paint();
    };

    const stand = () => {
      if (!alive() || phase !== 'play') return;
      const played = dealerPlays(deck, dealer, false);
      const next = settleChips(player, played.dealer, bet, chips, festival);
      const won = next > chips;
      void playAiBeat({
        alive,
        sound: 'deal',
        tone: won ? 'danger' : next === chips ? 'calm' : 'good',
        aim: () => dealerRow,
        act: () => {
          deck = played.deck;
          dealer = played.dealer;
          finishHand(next, won ? 'あなたの勝ち' : next === chips ? '引き分け' : 'ディーラーの勝ち', won);
        },
      });
    };

    const doubleDown = () => {
      if (player.length !== 2 || chips < bet * 2) return;
      bet *= 2;
      const drawn = hitCard(deck, player);
      if (!drawn) return;
      deck = drawn.deck;
      player = drawn.hand;
      if (handTotal(player) > 21) {
        hole = false;
        finishHand(settleChips(player, dealer, bet, chips, festival), 'バースト', false);
        bet = Math.max(50, Math.floor(bet / 2));
        return;
      }
      stand();
      bet = Math.max(50, Math.floor(bet / 2));
    };

    paint();
    refreshRecord();
    return () => {};
  }
}
