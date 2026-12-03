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
    fitStage();
  });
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

function briefPart(part: string): string {
  const num = numberIn(part);
  if (num && num.index !== undefined) {
    const label = `${part.slice(0, num.index)}${part.slice(num.index + num[0].length)}`.replace(/\s/g, '');
    const head = label.length <= 2 ? label : label.slice(0, 1);
    return `${head}${num[0]}`;
  }
  return part.length <= 4 ? part : part.slice(0, 4);
}

function renderHud(text: string): void {
  const hud = document.getElementById('game-hud');
  if (!hud) return;
  hud.title = text;
  hud.replaceChildren();
  const narrow = window.matchMedia('(max-width: 480px)').matches;
  const parts = text.split('　').map((part) => part.trim()).filter(Boolean);
  for (const part of parts) {
    const chip = document.createElement('span');
    chip.className = 'hud-chip';
    if (part.endsWith('の番')) {
      chip.classList.add(/AI|後手|ディーラー/.test(part) ? 'is-ai' : 'is-you');
      chip.setAttribute('aria-label', part);
      hud.append(chip);
      continue;
    }
    chip.title = part;
    chip.setAttribute('aria-label', part);
    if (narrow) {
      chip.textContent = briefPart(part);
      hud.append(chip);
      continue;
    }
    const num = numberIn(part);
    if (num && num.index !== undefined) {
      const label = `${part.slice(0, num.index)}${part.slice(num.index + num[0].length)}`.trim();
      if (label) {
        const name = document.createElement('span');
        name.textContent = label;
        chip.append(name);
      }
      const badge = document.createElement('b');
      badge.textContent = num[0];
      chip.append(badge);
    } else chip.textContent = part;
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
  for (const item of document.querySelectorAll<HTMLButtonElement>('[data-set-tempo]')) {
    item.classList.toggle('is-on', item.dataset.setTempo === tempo);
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
