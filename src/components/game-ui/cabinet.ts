import { mountAvatars, readTempo, resetAiStage, syncTurnFromStatus, writeTempo, type Tempo } from '../../games/shared/ai-turn';
import { readRuleset, writeRuleset, type Ruleset } from '../../games/shared/ruleset';
import { bindThemeToggles } from '../../games/shared/theme';
import { playSound, setSoundEnabled, soundEnabled } from './SoundManager';
import { refreshRecord, type PlayMode } from '../../games/shared/shell';

let frame = 0;
let resizeBound = false;
let statsBound = false;
let modeBound = false;

function scheduleFit(): void {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    dockActions();
    fitHud();
    fitStage();
  });
}

function barOverflows(bar: Element): boolean {
  const edge = bar.getBoundingClientRect().right - 0.5;
  for (const child of bar.children) {
    if ((child as HTMLElement).hidden) continue;
    if (child.getBoundingClientRect().right > edge) return true;
  }
  return false;
}

function hudOverflows(hud: HTMLElement): boolean {
  const hudBox = hud.getBoundingClientRect();
  for (const chip of hud.querySelectorAll<HTMLElement>('.hud-chip')) {
    if (chip.hidden) continue;
    const rect = chip.getBoundingClientRect();
    if (rect.right > hudBox.right + 0.5 || rect.bottom > hudBox.bottom + 0.5) return true;
    if (chip.scrollWidth > chip.clientWidth + 1) return true;
  }
  return false;
}

function chipRank(chip: HTMLElement): number {
  if (chip.dataset.aux === '1') return 2;
  if (chip.dataset.keep === '1') return 0;
  return 1;
}

function fitHud(): void {
  const bar = document.querySelector<HTMLElement>('.cabinet-bar');
  const hud = document.getElementById('game-hud');
  const title = bar?.querySelector<HTMLElement>('.cabinet-title');
  if (!bar || !hud) return;
  if (title) title.style.fontSize = '';
  const baseSize = title ? parseFloat(getComputedStyle(title).fontSize) || 0 : 0;
  const chips = [...hud.querySelectorAll<HTMLElement>('.hud-chip')];
  for (const chip of chips) chip.hidden = false;
  const narrow = window.matchMedia('(max-width: 640px)').matches;
  const queue = chips
    .map((chip, index) => ({ chip, index }))
    .sort((a, b) => chipRank(b.chip) - chipRank(a.chip) || b.index - a.index);
  for (const item of queue) {
    if (chipRank(item.chip) === 0) break;
    if (!barOverflows(bar) && !hudOverflows(hud)) break;
    item.chip.hidden = true;
  }
  if (narrow && title) {
    let size = parseFloat(getComputedStyle(title).fontSize) || 12;
    while (size - 0.5 >= 9.5 && (barOverflows(bar) || hudOverflows(hud))) {
      size -= 0.5;
      title.style.fontSize = `${size}px`;
    }
  }
  for (const item of queue) {
    if (chipRank(item.chip) !== 0) continue;
    if (!barOverflows(bar) && !hudOverflows(hud)) break;
    item.chip.hidden = true;
  }
  if (narrow && title && title.style.fontSize) {
    let size = parseFloat(title.style.fontSize);
    while (size + 0.5 <= baseSize + 0.05) {
      title.style.fontSize = `${size + 0.5}px`;
      if (barOverflows(bar) || hudOverflows(hud)) {
        title.style.fontSize = `${size}px`;
        break;
      }
      size += 0.5;
    }
    if (Math.abs(size - baseSize) < 0.2) title.style.fontSize = '';
  }
}

function dockActions(): void {
  const bar = document.getElementById('game-controls');
  const root = document.getElementById('game-root');
  const hud = document.getElementById('game-hud');
  if (!bar || !root) return;
  const actions = [...root.querySelectorAll<HTMLElement>('.row-actions')];
  if (actions.length) bar.replaceChildren(...actions);
  const status = root.querySelector('.status-line');
  if (hud && status) renderHud(status.textContent ?? '');
}

function numberIn(part: string): RegExpMatchArray | null {
  return part.match(/\d[\d,]*/);
}

function appendPlain(chip: HTMLElement, text: string): void {
  const value = text.trim();
  if (!value) return;
  const name = document.createElement('span');
  name.textContent = value;
  chip.append(name);
}

function fillChip(chip: HTMLElement, part: string): void {
  const ratio = part.match(/(\d+)\s*\/\s*(\d+)/);
  if (ratio && ratio.index !== undefined) {
    appendPlain(chip, part.slice(0, ratio.index));
    const badge = document.createElement('b');
    badge.textContent = `${ratio[1]}/${ratio[2]}`;
    chip.append(badge);
    appendPlain(chip, part.slice(ratio.index + ratio[0].length));
    if (!chip.childNodes.length) chip.textContent = part;
    return;
  }
  const num = numberIn(part);
  if (num && num.index !== undefined) {
    appendPlain(chip, part.slice(0, num.index));
    const badge = document.createElement('b');
    badge.textContent = num[0];
    chip.append(badge);
    appendPlain(chip, part.slice(num.index + num[0].length));
    return;
  }
  chip.textContent = part;
}

function markChip(chip: HTMLElement, part: string, turnLabel: string): void {
  if (part === '変則' || part === '自動') {
    chip.dataset.aux = '1';
    return;
  }
  const seatScore = /^(あなた|AI|先手|後手|ディーラー)/.test(part) && !part.endsWith('の番');
  if (seatScore && turnLabel && part.startsWith(turnLabel)) return;
  if (
    chip.classList.contains('is-you')
    || chip.classList.contains('is-ai')
    || seatScore
    || /^(ステージ|残り|出目|地雷|初級|中級)/.test(part)
  ) {
    chip.dataset.keep = '1';
  }
}

function renderHud(text: string): void {
  const hud = document.getElementById('game-hud');
  if (!hud) return;
  hud.title = text;
  hud.replaceChildren();
  const parts = text.split('　').map((part) => part.trim()).filter(Boolean);
  const turn = parts.find((part) => part.endsWith('の番'));
  const turnLabel = turn ? turn.slice(0, -2) : '';
  for (const part of parts) {
    const chip = document.createElement('span');
    chip.className = 'hud-chip';
    chip.title = part;
    chip.setAttribute('aria-label', part);
    if (part.endsWith('の番')) {
      chip.classList.add(/AI|後手|ディーラー/.test(part) ? 'is-ai' : 'is-you');
      chip.textContent = part.slice(0, -2);
    } else fillChip(chip, part);
    markChip(chip, part, turnLabel);
    hud.append(chip);
  }
  syncTurnFromStatus(text);
}

function fitStage(): void {
  const stage = document.getElementById('table-felt') ?? document.getElementById('game-stage');
  const root = document.getElementById('game-root');
  if (!stage || !root) return;
  root.style.transform = 'none';
  root.style.transformOrigin = 'center center';
  const needW = Math.max(root.scrollWidth, 1);
  const needH = Math.max(root.scrollHeight, 1);
  const scale = Math.min(1, stage.clientWidth / needW, stage.clientHeight / needH);
  if (scale < 0.995) {
    root.style.transform = `scale(${scale})`;
    root.style.transformOrigin = 'center center';
  }
}

function bindModes(root: HTMLElement): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-set-mode]')) {
    if (button.dataset.bound === '1') continue;
    button.dataset.bound = '1';
    button.addEventListener('click', () => {
      const mode: PlayMode = button.dataset.setMode === 'local' ? 'local' : 'ai';
      root.dataset.mode = mode;
      playSound('click');
      document.dispatchEvent(new CustomEvent('playgic-mode', { detail: mode }));
      for (const item of document.querySelectorAll<HTMLButtonElement>('[data-set-mode]')) {
        item.classList.toggle('is-on', item === button);
      }
    });
  }
}

function paintSound(button: HTMLButtonElement): void {
  const on = soundEnabled();
  button.classList.toggle('is-muted', !on);
  button.setAttribute('aria-pressed', on ? 'true' : 'false');
  button.setAttribute('aria-label', on ? 'サウンドを切る' : 'サウンドを入れる');
}

function paintTempo(tempo: Tempo): void {
  document.documentElement.dataset.tempo = tempo;
  for (const item of document.querySelectorAll<HTMLButtonElement>('[data-set-tempo]')) {
    const on = item.dataset.setTempo === tempo;
    item.classList.toggle('is-on', on);
    item.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}

function bindTempo(): void {
  paintTempo(readTempo());
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-set-tempo]')) {
    if (button.dataset.bound === '1') continue;
    button.dataset.bound = '1';
    button.addEventListener('click', () => {
      const tempo: Tempo = button.dataset.setTempo === 'fast' ? 'fast' : 'normal';
      writeTempo(tempo);
      paintTempo(tempo);
      playSound('click');
    });
  }
}

function bindSound(): void {
  const button = document.querySelector<HTMLButtonElement>('#sound-toggle');
  if (!button || button.dataset.bound === '1') return;
  button.dataset.bound = '1';
  paintSound(button);
  button.addEventListener('click', () => {
    const next = !soundEnabled();
    if (next) {
      setSoundEnabled(true);
      playSound('click');
    } else {
      playSound('click');
      setSoundEnabled(false);
    }
    paintSound(button);
  });
}

function showGuide(tab: 'rules' | 'how' | 'about'): void {
  const dialog = document.querySelector<HTMLDialogElement>('#guide-dialog');
  const panels = ['rules', 'how', 'about'] as const;
  if (!dialog || panels.some((name) => !document.getElementById(`panel-${name}`) || !document.getElementById(`tab-${name}`))) return;
  for (const name of panels) {
    const on = name === tab;
    document.getElementById(`panel-${name}`)?.toggleAttribute('hidden', !on);
    const button = document.getElementById(`tab-${name}`);
    button?.setAttribute('aria-selected', on ? 'true' : 'false');
    button?.classList.toggle('is-on', on);
  }
  if (!dialog.open) dialog.showModal();
}

function bindGuide(): void {
  const open = document.querySelector<HTMLButtonElement>('#rules-open');
  const dialog = document.querySelector<HTMLDialogElement>('#guide-dialog');
  if (!open || !dialog || open.dataset.bound === '1') return;
  open.dataset.bound = '1';
  open.addEventListener('click', () => {
    playSound('click');
    showGuide('rules');
  });
  document.getElementById('tab-rules')?.addEventListener('click', () => showGuide('rules'));
  document.getElementById('tab-how')?.addEventListener('click', () => showGuide('how'));
  document.getElementById('tab-about')?.addEventListener('click', () => showGuide('about'));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function paintRuleset(ruleset: Ruleset): void {
  for (const item of document.querySelectorAll<HTMLButtonElement>('[data-set-rules]')) {
    item.classList.toggle('is-on', item.dataset.setRules === ruleset);
  }
}

function bindRuleset(): void {
  paintRuleset(readRuleset());
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-set-rules]')) {
    if (button.dataset.bound === '1') continue;
    button.dataset.bound = '1';
    button.addEventListener('click', () => {
      const ruleset: Ruleset = button.dataset.setRules === 'variant' ? 'variant' : 'classic';
      writeRuleset(ruleset);
      paintRuleset(ruleset);
      playSound('click');
    });
  }
}

export function bindCabinet(): void {
  const root = document.getElementById('game-root');
  if (!root || root.dataset.cabinet === '1') return;
  root.dataset.cabinet = '1';
  resetAiStage();
  const duel = document.getElementById('match-rail');
  if (duel && !duel.classList.contains('is-hidden')) mountAvatars(root.dataset.mode === 'local' ? 'rival' : 'ai');
  refreshRecord();
  bindModes(root);
  bindTempo();
  bindRuleset();
  bindThemeToggles();
  bindSound();
  bindGuide();
  if (!modeBound) {
    modeBound = true;
    document.addEventListener('playgic-mode', (event) => {
      const rail = document.getElementById('match-rail');
      if (!rail || rail.classList.contains('is-hidden')) return;
      const mode = (event as CustomEvent<PlayMode>).detail;
      mountAvatars(mode === 'local' ? 'rival' : 'ai');
    });
  }
  if (!statsBound) {
    statsBound = true;
    document.addEventListener('playgic-stats', () => refreshRecord());
  }
  if (!resizeBound) {
    resizeBound = true;
    window.addEventListener('resize', () => scheduleFit());
  }
  const observer = new MutationObserver(() => scheduleFit());
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  scheduleFit();
}
