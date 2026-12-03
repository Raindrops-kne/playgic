import { playSound } from '../../components/game-ui/SoundManager';
import { renderWinOverlay } from '../../components/game-ui/WinOverlay';
import { clearDuelMood, noteResult, readTempo } from './ai-turn';
import type { ScoreType } from '../../data/games';
import { commit, formatRecord, statsFor } from './stats';

export type PlayMode = 'ai' | 'local';

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const node = el('button', className, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

export function sleep(ms: number): Promise<void> {
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scale = readTempo() === 'fast' ? 0.55 : 1;
  return new Promise((resolve) => setTimeout(resolve, reduced ? 0 : Math.round(ms * scale)));
}

export function rollFace(rng: () => number = Math.random): number {
  return 1 + Math.floor(rng() * 6);
}

export function rootEl(): HTMLElement | null {
  return document.getElementById('game-root');
}

export function rootMeta(): { slug: string; scoreType: ScoreType; scoreLabel: string; title: string } {
  const root = rootEl();
  return {
    slug: root?.dataset.slug ?? '',
    scoreType: root?.dataset.scoreType === 'high' || root?.dataset.scoreType === 'low' ? root.dataset.scoreType : 'wins',
    scoreLabel: root?.dataset.scoreLabel ?? '記録',
    title: root?.dataset.title ?? '',
  };
}

export function currentMode(): PlayMode {
  return rootEl()?.dataset.mode === 'local' ? 'local' : 'ai';
}

export function onMode(listener: (mode: PlayMode) => void): void {
  document.addEventListener('playgic-mode', (event) => {
    const mode = (event as CustomEvent<PlayMode>).detail;
    listener(mode === 'local' ? 'local' : 'ai');
  });
}

export function session(): { start: () => number; alive: (token: number) => boolean } {
  let id = 0;
  return {
    start: () => {
      id += 1;
      return id;
    },
    alive: (token: number) => token === id,
  };
}

export function announce(text: string): void {
  const node = document.getElementById('game-live');
  if (node) node.textContent = text;
}

export function refreshRecord(): void {
  const meta = rootMeta();
  const node = document.getElementById('game-record');
  if (!node || !meta.slug) return;
  node.textContent = formatRecord(statsFor(meta.slug), meta.scoreType, meta.scoreLabel);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function hideResult(): void {
  const panel = document.getElementById('game-end');
  clearDuelMood();
  if (!panel) return;
  panel.hidden = true;
  panel.replaceChildren();
}

export function showResult(options: { heading: string; detail: string; onAgain: () => void; celebrate?: boolean }): void {
  const meta = rootMeta();
  const panel = document.getElementById('game-end');
  if (!panel) return;
  const celebrate = options.celebrate ?? !/(負け|バースト|ゲームオーバー|なくなり|引き分け|敗北)/.test(options.heading);
  noteResult(options.heading);
  panel.hidden = false;
  if (celebrate) playSound('win');
  renderWinOverlay(panel, {
    heading: options.heading,
    detail: options.detail,
    celebrate,
    onAgain: () => {
      playSound('click');
      hideResult();
      options.onAgain();
    },
    onCopy: (copy) => {
      const text = [`Playgic｜${meta.title}`, options.heading, options.detail, location.href].filter(Boolean).join('\n');
      void copyText(text).then((ok) => {
        copy.textContent = ok ? 'コピーしました' : 'コピーできませんでした';
      });
    },
  });
}

export function saveResult(patch: { win?: boolean; score?: number; goal?: 'high' | 'low'; time?: number }): void {
  const meta = rootMeta();
  if (!meta.slug) return;
  commit(meta.slug, { play: true, ...patch, goal: patch.goal ?? (meta.scoreType === 'wins' ? undefined : meta.scoreType) });
  refreshRecord();
}

export function seatName(mode: PlayMode, seat: number): string {
  if (mode === 'ai') return seat === 0 ? 'あなた' : 'AI';
  return seat === 0 ? '先手' : '後手';
}
