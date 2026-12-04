import { playSound } from '../../components/game-ui/SoundManager';
import { onRuleset, readRuleset } from '../shared/ruleset';
import { announce, el, hideResult, refreshRecord, rootMeta, session, showResult, sleep } from '../shared/shell';
import { commit } from '../shared/stats';
import { appendRemaining, burstCells, cleared, firstPair, isPair } from './logic';

const COLS = 9;
const ROWS = 5;
const HINTS = 3;
const ADDS = 6;

type Snap = {
  values: Array<number | null>;
  pairs: number;
  adds: number;
  combo: number;
  extras: number;
  hints: number;
  addsLeft: number;
};

function svgIcon(paths: string[]): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '26');
  svg.setAttribute('height', '26');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
  }
  return svg;
}

function hintIcon(): SVGSVGElement {
  return svgIcon(['M9 18h6', 'M10 21h4', 'M8.2 14.2a4.2 4.2 0 1 1 7.6 0c0 1.5-.9 2.3-1.6 3H9.8c-.7-.7-1.6-1.5-1.6-3z']);
}

function undoIcon(): SVGSVGElement {
  return svgIcon(['M8 8H4v4', 'M5 11a7 7 0 1 0 2-5']);
}

function pairsLeft(values: ReadonlyArray<number | null>): number {
  let filled = 0;
  for (const value of values) if (value !== null) filled += 1;
  return Math.ceil(filled / 2);
}

function digitFace(value: number): HTMLElement {
  return el('b', 'num-digit', String(value));
}

export function mount(root: HTMLElement): void {
  const life = session();
  const restart = () => {
    hideResult();
    play(life.start());
  };
  onRuleset(() => restart());
  restart();

  function play(token: number): void {
    const festival = readRuleset() === 'variant';
    const stage = 1;
    let values: Array<number | null> = Array.from({ length: COLS * ROWS }, () => 1 + Math.floor(Math.random() * 9));
    const past: Snap[] = [];
    let selected: number | null = null;
    let lastClear = 0;
    let pairs = 0;
    let adds = 0;
    let combo = 0;
    let extras = 0;
    let hints = HINTS;
    let addsLeft = ADDS;
    let noted = false;
    let busy = false;
    let motion = 0;
    const alive = () => life.alive(token);
    let shake = new Set<number>();
    let clearing = new Set<number>();
    let arriving = new Set<number>();
    let hintPair: [number, number] | null = null;
    const status = el('p', 'status-line');
    const sheet = el('div', 'nm-sheet');
    const badge = el('p', 'nm-status');
    const grid = el('div', 'num-grid');
    const actions = el('div', 'row-actions nm-actions');
    sheet.append(badge, grid);
    root.replaceChildren(status, sheet, actions);

    const multiplier = () => (festival ? Math.min(Math.max(combo, 1), 6) : 1);
    const score = (done = false) => (pairs * 20 + extras * 15 + (done ? 100 : 0)) * multiplier();
    const stuck = () => firstPair(values, COLS, false) === null && !cleared(values);

    const note = (done = false) => {
      const { slug } = rootMeta();
      commit(slug, { play: !noted, score: score(done), goal: 'high', win: done });
      noted = true;
      refreshRecord();
    };

    const snap = (): Snap => ({
      values: values.slice(),
      pairs,
      adds,
      combo,
      extras,
      hints,
      addsLeft,
    });

    const restore = (prev: Snap) => {
      values = prev.values;
      pairs = prev.pairs;
      adds = prev.adds;
      combo = prev.combo;
      extras = prev.extras;
      hints = prev.hints;
      addsLeft = prev.addsLeft;
      selected = null;
      shake = new Set();
      clearing = new Set();
      arriving = new Set();
      hintPair = null;
    };

    const endStuck = () => {
      if (!stuck() || addsLeft > 0 || busy) return;
      note(false);
      showResult({
        heading: '手詰まり',
        detail: `${score(false)}点。ペア ${pairs}、行追加 ${adds}。`,
        celebrate: false,
        onAgain: restart,
      });
    };

    const paint = () => {
      if (!alive()) return;
      const left = pairsLeft(values);
      const bits = [`ステージ ${stage}`, `残りペア ${left}`, `得点 ${score()}`];
      if (festival) bits.push(`倍率 ${multiplier()}`, '変則');
      status.textContent = bits.join('　');
      badge.replaceChildren();
      const stageLabel = el('span', 'nm-status-label', 'ステージ');
      const stageNum = el('b', '', String(stage));
      const sep = el('span', 'nm-status-sep', '｜');
      const pairLabel = el('span', 'nm-status-label', '残りペア:');
      const pairNum = el('b', '', String(left));
      badge.append(stageLabel, stageNum, sep, pairLabel, pairNum);
      grid.replaceChildren();
      values.forEach((value, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'num';
        cell.addEventListener('click', () => choose(index));
        const shown = value === null ? null : value;
        cell.setAttribute('aria-label', shown === null ? '空き' : String(shown));
        if (shown === null) {
          cell.classList.add('is-empty');
          cell.disabled = true;
        } else cell.append(digitFace(shown));
        if (index === selected) {
          cell.classList.add('is-on');
          cell.setAttribute('aria-pressed', 'true');
        }
        if (shake.has(index)) cell.classList.add('is-shake');
        if (clearing.has(index)) cell.classList.add('is-clear');
        if (arriving.has(index)) cell.classList.add('is-in');
        if (hintPair && (hintPair[0] === index || hintPair[1] === index)) cell.classList.add('is-hint');
        grid.append(cell);
      });

      const undo = command('1手戻す', 'nm-cmd', undoIcon(), null, past.length === 0 || busy, () => {
        const prev = past.pop();
        if (!prev || busy) return;
        motion += 1;
        playSound('click');
        restore(prev);
        paint();
      });
      const hint = command(
        'ヒント',
        'nm-cmd',
        hintIcon(),
        hints,
        hints <= 0 || busy,
        () => {
          if (hints <= 0 || busy) return;
          const pair = firstPair(values, COLS, false);
          if (!pair) {
            playSound('place');
            announce('いま消せるペアはありません');
            return;
          }
          motion += 1;
          hints -= 1;
          selected = null;
          shake = new Set();
          hintPair = pair;
          playSound('score');
          announce('消せるペアを示しました');
          paint();
        },
        `ヒント 残り${hints}回`,
      );
      const add = command(
        '行を追加',
        stuck() && addsLeft > 0 && !busy ? 'nm-cmd is-add is-hot' : 'nm-cmd is-add',
        el('span', 'nm-plus', '+'),
        addsLeft,
        addsLeft <= 0 || busy || cleared(values),
        () => {
          if (addsLeft <= 0 || busy) return;
          motion += 1;
          playSound('deal');
          past.push(snap());
          combo = 0;
          const before = values.length;
          values = appendRemaining(values, COLS);
          arriving = new Set();
          for (let index = before; index < values.length; index += 1) {
            if (values[index] !== null) arriving.add(index);
          }
          adds += 1;
          addsLeft -= 1;
          selected = null;
          shake = new Set();
          hintPair = null;
          if (pairs > 0) note(false);
          paint();
          const marked = arriving;
          void sleep(520).then(() => {
            if (arriving === marked) arriving = new Set();
          });
          endStuck();
        },
        `行を追加 残り${addsLeft}回`,
      );
      actions.replaceChildren(hint, add, undo);
      fitSheet();
    };

    const fitSheet = () => {
      const host = sheet.parentElement;
      if (!host) return;
      const rows = Math.max(1, Math.ceil(values.length / COLS));
      const hostStyle = getComputedStyle(host);
      const sheetStyle = getComputedStyle(sheet);
      const gridStyle = getComputedStyle(grid);
      const gap = Number.parseFloat(gridStyle.columnGap) || 4;
      const hostPadX = (Number.parseFloat(hostStyle.paddingLeft) || 0) + (Number.parseFloat(hostStyle.paddingRight) || 0);
      const hostPadY = (Number.parseFloat(hostStyle.paddingTop) || 0) + (Number.parseFloat(hostStyle.paddingBottom) || 0);
      const sheetPadX = (Number.parseFloat(sheetStyle.paddingLeft) || 0) + (Number.parseFloat(sheetStyle.paddingRight) || 0);
      const sheetPadY = (Number.parseFloat(sheetStyle.paddingTop) || 0) + (Number.parseFloat(sheetStyle.paddingBottom) || 0);
      const innerW = Math.max(0, host.clientWidth - hostPadX - sheetPadX);
      const innerH = Math.max(0, host.clientHeight - hostPadY - sheetPadY - badge.offsetHeight - gap);
      const cell = Math.min((innerW - gap * (COLS - 1)) / COLS, (innerH - gap * (rows - 1)) / rows);
      if (!Number.isFinite(cell) || cell <= 0) return;
      const width = Math.floor(cell * COLS + gap * (COLS - 1) + sheetPadX);
      const limit = Math.max(0, host.clientWidth - hostPadX);
      sheet.style.boxSizing = 'border-box';
      sheet.style.maxWidth = '100%';
      sheet.style.width = `${Math.min(width, limit)}px`;
    };

    const onResize = () => {
      if (alive()) fitSheet();
    };
    const host = root as HTMLElement & { nmResize?: () => void };
    if (host.nmResize) window.removeEventListener('resize', host.nmResize);
    host.nmResize = onResize;
    window.addEventListener('resize', onResize);

    const choose = (index: number) => {
      if (busy || values[index] === null) return;
      hintPair = null;
      if (selected === null) {
        selected = index;
        shake = new Set();
        playSound('click');
        paint();
        return;
      }
      if (selected === index) {
        selected = null;
        shake = new Set();
        playSound('click');
        paint();
        return;
      }
      const from = selected;
      if (!isPair(values, COLS, from, index, false)) {
        const token = ++motion;
        shake = new Set([from, index]);
        playSound('place');
        announce('その2つは消えません');
        paint();
        void sleep(480).then(() => {
          if (token !== motion || !alive()) return;
          shake = new Set();
          paint();
        });
        return;
      }
      past.push(snap());
      const burst = festival ? burstCells(values, COLS, from, index) : [];
      const clearedAt = [from, index, ...burst];
      selected = null;
      shake = new Set();
      clearing = new Set(clearedAt);
      busy = true;
      pairs += 1;
      extras += burst.length;
      if (festival) combo += 1;
      const now = Date.now();
      playSound(now - lastClear < 900 ? 'score' : 'capture');
      lastClear = now;
      const token = ++motion;
      paint();
      void sleep(520).then(() => {
        if (token !== motion || !alive()) return;
        for (const at of clearedAt) values[at] = null;
        clearing = new Set();
        busy = false;
        if (cleared(values)) {
          note(true);
          paint();
          showResult({
            heading: '全消し',
            detail: `${score(true)}点。ペア ${pairs}、行追加 ${adds}。`,
            onAgain: restart,
          });
          return;
        }
        note(false);
        paint();
        endStuck();
      });
    };

    paint();
    refreshRecord();
  }
}

function command(
  label: string,
  className: string,
  icon: Node,
  count: number | null,
  disabled: boolean,
  onClick: () => void,
  aria?: string,
): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.disabled = disabled;
  node.setAttribute('aria-label', aria ?? label);
  const glyph = el('span', 'nm-ico');
  glyph.append(icon);
  node.append(glyph);
  if (count !== null) {
    const badge = el('span', 'nm-count', String(count));
    badge.setAttribute('aria-hidden', 'true');
    node.append(badge);
  }
  node.append(el('span', 'nm-label', label));
  node.addEventListener('click', onClick);
  return node;
}
