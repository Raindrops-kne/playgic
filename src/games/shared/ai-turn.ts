import { avatarSvg, type AvatarKind, type AvatarMood } from '../../components/game-ui/avatars';
import { playSound, type SoundName } from '../../components/game-ui/SoundManager';
import { STORAGE_PREFIX } from '../../data/site';
import { readStorage, writeStorage } from '../../utils/addons/storage';

export type Tempo = 'normal' | 'fast';
export type AiTone = 'good' | 'calm' | 'danger';

const TEMPO_KEY = 'tempo';

export function beatPlan(tempo: Tempo): { think: number; aim: number; react: number } {
  if (tempo === 'fast') return { think: 360, aim: 240, react: 340 };
  return { think: 780, aim: 500, react: 700 };
}

export function readTempo(): Tempo {
  return readStorage(STORAGE_PREFIX, TEMPO_KEY) === 'fast' ? 'fast' : 'normal';
}

export function writeTempo(tempo: Tempo): void {
  writeStorage(STORAGE_PREFIX, TEMPO_KEY, tempo);
}

let stageToken = 0;
let gate: Promise<void> = Promise.resolve();
let thinking = false;
let settled = false;

function reducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, reducedMotion() ? 0 : ms));
}

function cabinet(): HTMLElement | null {
  return document.querySelector('.cabinet');
}

function say(text: string): void {
  const live = document.getElementById('game-live');
  if (live) live.textContent = text;
}

function bubble(): HTMLElement | null {
  return document.getElementById('ai-bubble');
}

function hideBubble(): void {
  const node = bubble();
  if (!node) return;
  node.hidden = true;
  node.textContent = '';
  node.classList.remove('is-think');
}

function clearAim(): void {
  document.querySelectorAll('.is-aim').forEach((node) => node.classList.remove('is-aim'));
}

function showArrival(node: Element | null): void {
  if (!node || node instanceof SVGSVGElement) return;
  if (node.childElementCount > 6) {
    const card = node.querySelector('.playing-card:last-child');
    if (card) card.classList.add('is-land');
    return;
  }
  const piece = node.matches('.piece') ? node : node.querySelector(':scope > .piece');
  if (piece?.classList.contains('is-flip') || piece?.classList.contains('is-drop')) return;
  const host = piece ?? node;
  if (!piece && host.classList.contains('mu-spot')) return;
  host.classList.remove('is-land');
  if (host instanceof HTMLElement || host instanceof SVGElement) void host.getBoundingClientRect();
  host.classList.add('is-land');
}

export function paintSeat(slot: 'you' | 'ai', mood: AvatarMood, kind?: AvatarKind): void {
  const host = document.getElementById(slot === 'you' ? 'avatar-you' : 'avatar-ai');
  if (!host) return;
  const face = kind ?? ((host.dataset.kind as AvatarKind | undefined) || (slot === 'you' ? 'you' : 'ai'));
  host.dataset.kind = face;
  host.dataset.mood = mood;
  host.replaceChildren(avatarSvg(face, mood));
}

export function mountAvatars(opponent: 'ai' | 'rival'): void {
  paintSeat('you', 'idle', 'you');
  paintSeat('ai', 'idle', opponent);
  setActiveSeat('you');
  hideBubble();
  clearAim();
}

export function setActiveSeat(seat: 'you' | 'ai'): void {
  document.getElementById('seat-you')?.classList.toggle('is-active', seat === 'you');
  document.getElementById('seat-ai')?.classList.toggle('is-active', seat === 'ai');
}

export function syncTurnFromStatus(text: string): void {
  if (thinking || cabinet()?.classList.contains('is-ai-lock')) return;
  const rail = document.getElementById('match-rail');
  if (!rail || rail.classList.contains('is-hidden')) return;
  const head = text.split('　')[0] ?? '';
  if (/AI|後手|ディーラー/.test(head)) setActiveSeat('ai');
  else if (/あなた|先手|赤/.test(head)) setActiveSeat('you');
}

export function clearDuelMood(): void {
  settled = false;
  if (thinking) return;
  paintSeat('you', 'idle');
  paintSeat('ai', 'idle');
}

export function noteResult(heading: string): void {
  const rail = document.getElementById('match-rail');
  if (!rail || rail.classList.contains('is-hidden')) return;
  settled = true;
  if (/引き分け/.test(heading)) {
    paintSeat('you', 'surprised');
    paintSeat('ai', 'surprised');
    return;
  }
  if (/勝ち/.test(heading) && /AI|後手|ディーラー/.test(heading)) {
    paintSeat('ai', 'win');
    paintSeat('you', 'surprised');
    setActiveSeat('ai');
    return;
  }
  if (/勝ち/.test(heading)) {
    paintSeat('you', 'win');
    paintSeat('ai', 'surprised');
    setActiveSeat('you');
    return;
  }
  if (/負け|バースト|ゲームオーバー|なくなり/.test(heading)) {
    paintSeat('you', 'surprised');
    paintSeat('ai', 'win');
  }
}

export function resetAiStage(): void {
  stageToken += 1;
  thinking = false;
  settled = false;
  cabinet()?.classList.remove('is-ai-lock');
  clearAim();
  hideBubble();
}

export type AiBeat = {
  alive?: () => boolean;
  aim?: () => Element | null;
  tone?: AiTone;
  line?: string;
  sound?: SoundName;
  act?: () => void | Promise<void>;
};

async function runBeat(options: AiBeat, ticket: number): Promise<boolean> {
  const alive = () => ticket === stageToken && (options.alive ? options.alive() : true);
  const plan = beatPlan(readTempo());
  const tone = options.tone ?? 'calm';
  thinking = true;
  cabinet()?.classList.add('is-ai-lock');
  paintSeat('ai', 'thinking');
  setActiveSeat('ai');
  hideBubble();
  say('考えています');
  try {
    await wait(plan.think);
    if (!alive()) return false;
    clearAim();
    const target = options.aim?.() ?? null;
    if (target) target.classList.add('is-aim');
    await wait(plan.aim);
    if (!alive()) return false;
    await options.act?.();
    if (!alive()) return false;
    showArrival(options.aim?.() ?? null);
    playSound(options.sound ?? 'click');
    paintSeat('ai', tone === 'danger' ? 'surprised' : tone === 'good' ? 'win' : 'idle');
    await wait(plan.react);
    return alive();
  } finally {
    if (ticket === stageToken) {
      thinking = false;
      cabinet()?.classList.remove('is-ai-lock');
      clearAim();
      hideBubble();
      if (document.getElementById('game-live')?.textContent === '考えています') say('');
      if (!settled) paintSeat('ai', 'idle');
      const hud = document.getElementById('game-hud')?.getAttribute('title') ?? '';
      if (hud) syncTurnFromStatus(hud);
      else setActiveSeat('you');
    }
  }
}

export function playAiBeat(options: AiBeat): Promise<boolean> {
  const ticket = stageToken;
  const job = gate.then(() => runBeat(options, ticket));
  gate = job.then(
    () => undefined,
    () => undefined,
  );
  return job;
}
