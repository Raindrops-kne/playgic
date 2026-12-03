import { flash, popScore } from '../../components/game-ui/fx';
import { playAiBeat } from '../shared/ai-turn';
import { renderDice } from '../shared/dice';
import { onRuleset, readRuleset } from '../shared/ruleset';
import {
  announce,
  button,
  currentMode,
  el,
  hideResult,
  onMode,
  refreshRecord,
  rollFace,
  saveResult,
  seatName,
  session,
  showResult,
  sleep,
  type PlayMode,
} from '../shared/shell';
import {
  LOWER,
  UPPER,
  Y_LABEL,
  aiHolds,
  aiPickCategory,
  scoreForRules,
  sheetFull,
  totalScore,
  upperBonus,
  upperTotal,
  type YCat,
  type YSheet,
} from './logic';

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[32, 32]],
  2: [[18, 18], [46, 46]],
  3: [[18, 18], [32, 32], [46, 46]],
  4: [[18, 18], [46, 18], [18, 46], [46, 46]],
  5: [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]],
  6: [[18, 16], [18, 32], [18, 48], [46, 16], [46, 32], [46, 48]],
};

const MARK: Record<YCat, number[]> = {
  ones: [1],
  twos: [2],
  threes: [3],
  fours: [4],
  fives: [5],
  sixes: [6],
  three: [6, 6, 6],
  four: [5, 5, 5, 5],
  full: [4, 4, 4, 2, 2],
  small: [1, 2, 3, 4],
  large: [1, 2, 3, 4, 5],
  yahtzee: [6, 6, 6, 6, 6],
  chance: [2, 3, 4, 5, 6],
};

const SHORT: Record<YCat, string> = {
  ones: '1の目',
  twos: '2の目',
  threes: '3の目',
  fours: '4の目',
  fives: '5の目',
  sixes: '6の目',
  three: '3カード',
  four: '4カード',
  full: 'フル',
  small: '小順',
  large: '大順',
  yahtzee: 'ヤッツィー',
  chance: 'チャンス',
};

type Phase = 'idle' | 'lock' | 'spin' | 'settle';

function svgEl(name: string): SVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

function catMark(category: YCat): SVGElement {
  const faces = MARK[category];
  const gap = category === 'full' ? 4 : 1;
  const size = 16;
  const width = faces.length * (size + 1) + (category === 'full' ? gap : 0);
  const svg = svgEl('svg');
  svg.setAttribute('viewBox', `0 0 ${width} 18`);
  svg.setAttribute('class', 'cat-mark');
  svg.setAttribute('aria-hidden', 'true');
  faces.forEach((face, index) => {
    const x = index * (size + 1) + (category === 'full' && index >= 3 ? gap : 0);
    const rect = svgEl('rect');
    rect.setAttribute('x', String(x + 0.5));
    rect.setAttribute('y', '1');
    rect.setAttribute('width', String(size - 1));
    rect.setAttribute('height', String(size - 1));
    rect.setAttribute('rx', '2.4');
    rect.setAttribute('fill', '#fff');
    rect.setAttribute('stroke', '#1c1917');
    rect.setAttribute('stroke-width', '1');
    svg.append(rect);
    for (const [cx, cy] of PIPS[face] ?? PIPS[1]) {
      const pip = svgEl('circle');
      pip.setAttribute('cx', String(x + 0.5 + (cx / 64) * (size - 1)));
      pip.setAttribute('cy', String(1 + (cy / 64) * (size - 1)));
      pip.setAttribute('r', '1.15');
      pip.setAttribute('fill', '#1c1917');
      svg.append(pip);
    }
  });
  return svg;
}

export function mount(root: HTMLElement): void {
  const life = session();
  let mode: PlayMode = currentMode();
  const restart = () => {
    hideResult();
    void game(life.start());
  };
  onMode((next) => {
    mode = next;
    restart();
  });
  onRuleset(() => restart());
  restart();

  async function game(token: number): Promise<void> {
    const ruleset = readRuleset();
    const festival = ruleset === 'variant';
    const maxRolls = festival ? 4 : 3;
    const bonusLine = 63;
    const sheets: [YSheet, YSheet] = [{}, {}];
    let seat = 0;
    let dice = [1, 1, 1, 1, 1];
    let holds = [false, false, false, false, false];
    let rolls = maxRolls;
    let shownRoll = 0;
    let rolled = false;
    let tumbling = false;
    let phase: Phase = 'idle';
    let busy = false;
    const alive = () => life.alive(token);
    const human = (value: number) => mode === 'local' || value === 0;
    const status = el('p', 'status-line');
    const board = el('div', 'yz');
    const stage = el('div', 'yz-stage');
    const diceRow = el('div', 'dice-row');
    const actions = el('div', 'row-actions');
    const columns = el('div', 'yz-sheets');
    stage.append(diceRow);
    board.append(stage, columns);
    root.replaceChildren(status, board, actions);

    const finish = () => {
      const mine = totalScore(sheets[0], bonusLine);
      const theirs = totalScore(sheets[1], bonusLine);
      const names = [seatName(mode, 0), seatName(mode, 1)];
      const heading = mine === theirs ? '引き分け' : mine > theirs ? `${names[0]}の勝ち` : `${names[1]}の勝ち`;
      saveResult({ win: mine > theirs, score: mine, goal: 'high' });
      showResult({ heading, detail: `${names[0]} ${mine}点、${names[1]} ${theirs}点`, onAgain: restart });
    };

    const assign = (category: YCat) => {
      const scored = scoreForRules(category, dice, festival);
      const owner = seat;
      const before = upperBonus(sheets[seat], bonusLine);
      sheets[seat] = { ...sheets[seat], [category]: scored };
      const gained = upperBonus(sheets[seat], bonusLine) > before;
      const done = sheetFull(sheets[0]) && sheetFull(sheets[1]);
      if (!done) seat = seat === 0 ? 1 : 0;
      dice = [1, 1, 1, 1, 1];
      holds = [false, false, false, false, false];
      rolls = maxRolls;
      shownRoll = 0;
      rolled = false;
      phase = 'idle';
      tumbling = false;
      paint();
      const sheet = columns.children.item(owner);
      popScore(sheet?.querySelector('.yz-total') ?? sheet, scored > 0 ? `+${scored}` : '0');
      if (scored >= 40 || gained) flash(columns, 'deal');
      if (done) {
        finish();
        return;
      }
      if (alive() && !human(seat)) void runAi();
    };

    const meter = () => {
      const node = el('div', `roll-meter tension-${rolls === 0 ? 0 : rolls === 1 ? 1 : 2}`);
      node.setAttribute('aria-label', rolls === 0 ? '残り0回。役を選ぶ' : `残り ${rolls} 回`);
      const lamps = el('span', 'roll-lamps');
      for (let index = 1; index <= maxRolls; index += 1) {
        const lamp = el('i', 'lamp');
        if (index <= shownRoll) lamp.classList.add('on');
        if (index === shownRoll && phase === 'spin') lamp.classList.add('live');
        lamps.append(lamp);
      }
      node.append(lamps, el('strong', 'roll-label', rolls === 0 ? '役を選ぶ' : `あと${rolls}回`));
      return node;
    };

    const rollCommand = (pick: boolean) => {
      const tone = rolls === 0 ? 0 : rolls === 1 ? 1 : 2;
      const node = el('button', `btn primary roll-cmd tension-${tone}`);
      node.type = 'button';
      const verb = el('span', 'roll-verb', pick ? '役を選ぶ' : rolled ? '残りの目を振る' : 'サイコロを振る');
      const badge = el('b', 'roll-left', rolls === 0 ? '0回' : `あと${rolls}回`);
      node.append(verb, badge);
      node.addEventListener('click', () => {
        if (pick) {
          columns.querySelectorAll('.cat.is-open').forEach((cat) => cat.classList.add('is-pick'));
          announce('役を選んでください');
          return;
        }
        void rollHuman();
      });
      return node;
    };

    const holdGroups = () => {
      const faces = [1, 2, 3, 4, 5, 6].filter((face) => dice.filter((value) => value === face).length >= 2);
      for (const face of faces) {
        const locked = dice.every((value, index) => value !== face || holds[index]);
        actions.append(
          button(locked ? `${face}の固定を外す` : `${face}をまとめて固定`, 'btn hold-same', () => {
            if (phase !== 'idle' || !rolled || rolls === 0 || !human(seat) || busy) return;
            holds = dice.map((value, index) => (value === face ? !locked : holds[index]));
            paint();
          }),
        );
      }
    };

    const paint = () => {
      if (!alive()) return;
      const names = [seatName(mode, 0), seatName(mode, 1)];
      status.textContent = `${names[seat]}の番　${names[0]} ${totalScore(sheets[0], bonusLine)}　${names[1]} ${totalScore(sheets[1], bonusLine)}　残り${rolls}回${ruleset === 'variant' ? '　変則' : ''}`;
      stage.className = `yz-stage tension-${rolls === 0 ? 0 : rolls === 1 ? 1 : 2}`;
      stage.replaceChildren(meter(), diceRow);
      renderDice(diceRow, dice, {
        holds,
        rolling: tumbling,
        interactive: phase === 'idle' && rolled && rolls > 0 && human(seat) && !busy,
        onToggle: (index) => {
          if (phase !== 'idle' || !rolled || rolls === 0 || !human(seat) || busy) return;
          holds[index] = !holds[index];
          paint();
        },
      });
      if (!rolled) diceRow.querySelectorAll('.die').forEach((die) => die.classList.add('pending'));
      tumbling = false;
      actions.replaceChildren();
      const canRoll = human(seat) && phase === 'idle' && !busy && rolls > 0 && !(rolled && holds.every(Boolean));
      const mustPick = human(seat) && phase === 'idle' && !busy && rolled && (rolls === 0 || holds.every(Boolean));
      if (canRoll) actions.append(rollCommand(false));
      else if (mustPick) actions.append(rollCommand(true));
      if (human(seat) && phase === 'idle' && !busy && rolled && rolls > 0) holdGroups();
      columns.replaceChildren();
      for (const owner of [0, 1] as const) {
        const sheet = el('section', owner === seat ? 'yz-sheet is-turn' : 'yz-sheet');
        const head = el('header', 'yz-head');
        head.append(el('span', 'yz-name', names[owner]), el('strong', 'yz-total', String(totalScore(sheets[owner], bonusLine))));
        const upper = el('div', 'cat-grid upper');
        const lower = el('div', 'cat-grid lower');
        for (const category of UPPER) upper.append(catButton(owner, category));
        for (const category of LOWER) lower.append(catButton(owner, category));
        const upperPoints = upperTotal(sheets[owner]);
        const bonus = upperBonus(sheets[owner], bonusLine);
        const bonusRow = el('div', bonus > 0 ? 'yz-bonus is-got' : 'yz-bonus');
        const meta = el('div', 'yz-bonus-meta');
        meta.append(el('span', '', '上段ボーナス'), el('b', '', `${upperPoints} / ${bonusLine}`));
        const flag = el('em', bonus > 0 ? 'yz-flag is-on' : 'yz-flag', bonus > 0 ? '+35' : '+35');
        meta.append(flag);
        const track = el('div', 'yz-bonus-track');
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', String(bonusLine));
        track.setAttribute('aria-valuenow', String(Math.min(bonusLine, upperPoints)));
        track.setAttribute('aria-label', `上段 ${upperPoints} / ${bonusLine}`);
        const fill = el('span');
        fill.style.width = `${Math.min(100, (upperPoints / bonusLine) * 100)}%`;
        track.append(fill);
        bonusRow.append(meta, track);
        sheet.append(head, upper, bonusRow, lower);
        columns.append(sheet);
      }
    };

    const catButton = (owner: number, category: YCat) => {
      const filled = sheets[owner][category];
      const ready = phase === 'idle' && rolled && owner === seat && filled === undefined && !busy;
      const preview = ready ? scoreForRules(category, dice, festival) : null;
      const row = button('', 'cat', () => {
        if (preview === null || !human(seat) || busy || phase !== 'idle') return;
        assign(category);
      });
      row.dataset.cat = category;
      row.disabled = preview === null;
      const score = filled === undefined ? preview : filled;
      row.classList.add(filled !== undefined ? 'is-filled' : preview === null ? 'is-wait' : 'is-open');
      if (preview === 0) row.classList.add('is-scratch');
      if (ready && (rolls === 0 || holds.every(Boolean))) row.classList.add('is-pick');
      if (filled === 0) row.classList.add('is-zero');
      const scoreText = score === null || score === undefined ? '—' : String(score);
      row.setAttribute('aria-label', `${Y_LABEL[category]} ${scoreText}`);
      const name = el('span', 'cat-name', SHORT[category]);
      const badge = el('span', 'cat-score', scoreText);
      row.append(catMark(category), name, badge);
      return row;
    };

    async function playRoll(nextDice: number[], nextHolds: boolean[], rollNo: number, readPause: boolean): Promise<void> {
      dice = nextDice;
      holds = nextHolds;
      rolled = true;
      shownRoll = rollNo;
      rolls = Math.max(0, maxRolls - rollNo);
      phase = 'spin';
      tumbling = true;
      paint();
      await sleep(600);
      if (!alive()) return;
      phase = 'settle';
      tumbling = false;
      paint();
      diceRow.querySelectorAll('.die:not(.held):not(.pending)').forEach((die) => die.classList.add('is-land'));
      if (readPause) await sleep(600);
    }

    async function showLocks(nextHolds: boolean[]): Promise<void> {
      holds = nextHolds;
      phase = 'lock';
      tumbling = false;
      paint();
      await sleep(450);
    }

    async function rollHuman(): Promise<void> {
      if (busy || phase !== 'idle' || !human(seat) || rolls <= 0) return;
      if (rolled && holds.every(Boolean)) return;
      busy = true;
      const nextHolds = rolled ? holds.slice() : [false, false, false, false, false];
      if (rolled && nextHolds.some(Boolean)) {
        await showLocks(nextHolds);
        if (!alive()) return;
      }
      const nextDice = dice.map((value, index) => (!rolled || !nextHolds[index] ? rollFace() : value));
      await playRoll(nextDice, nextHolds, shownRoll + 1, false);
      if (!alive()) return;
      phase = 'idle';
      busy = false;
      announce(`${seatName(mode, seat)}の出目 ${dice.join('、')}`);
      paint();
      diceRow.querySelectorAll('.die:not(.held):not(.pending)').forEach((die) => die.classList.add('is-land'));
    }

    async function animateAiRolls(): Promise<void> {
      await playRoll(dice.map(() => rollFace()), [false, false, false, false, false], 1, true);
      if (!alive()) return;
      while (rolls > 0 && alive()) {
        const nextHolds = aiHolds(dice, sheets[seat]);
        await showLocks(nextHolds);
        if (!alive()) return;
        if (nextHolds.every(Boolean)) break;
        const nextDice = dice.map((value, index) => (nextHolds[index] ? value : rollFace()));
        await playRoll(nextDice, nextHolds, shownRoll + 1, true);
      }
    }

    async function runAi(): Promise<void> {
      await playAiBeat({
        alive,
        sound: 'dice',
        tone: 'calm',
        aim: () => root.querySelector('.roll-meter'),
        act: async () => {
          await animateAiRolls();
          if (!alive()) return;
          assign(aiPickCategory(dice, sheets[seat]));
        },
      });
    }

    paint();
    refreshRecord();
  }
}
