import { STORAGE_PREFIX } from '../../data/site';
import type { ScoreType } from '../../data/games';
import { readStorage, writeStorage } from '../../utils/addons/storage';

export interface GameStats {
  plays: number;
  wins: number;
  best: number | null;
  time: number | null;
}

type Store = Record<string, GameStats>;

const KEY = 'stats';

export function blankStats(): GameStats {
  return { plays: 0, wins: 0, best: null, time: null };
}

function normalize(value: unknown): GameStats {
  if (!value || typeof value !== 'object') return blankStats();
  const row = value as Partial<GameStats>;
  return {
    plays: typeof row.plays === 'number' && row.plays > 0 ? Math.floor(row.plays) : 0,
    wins: typeof row.wins === 'number' && row.wins > 0 ? Math.floor(row.wins) : 0,
    best: typeof row.best === 'number' && Number.isFinite(row.best) ? row.best : null,
    time: typeof row.time === 'number' && Number.isFinite(row.time) ? row.time : null,
  };
}

export function allStats(): Store {
  const raw = readStorage(STORAGE_PREFIX, KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const store: Store = {};
    for (const [slug, value] of Object.entries(parsed)) store[slug] = normalize(value);
    return store;
  } catch {
    return {};
  }
}

export function statsFor(slug: string): GameStats {
  return allStats()[slug] ?? blankStats();
}

function persist(store: Store): void {
  writeStorage(STORAGE_PREFIX, KEY, JSON.stringify(store));
  document.dispatchEvent(new CustomEvent('playgic-stats'));
}

export function commit(
  slug: string,
  patch: { play?: boolean; win?: boolean; score?: number; goal?: 'high' | 'low'; time?: number },
): GameStats {
  const store = allStats();
  const current = store[slug] ?? blankStats();
  if (patch.play) current.plays += 1;
  if (patch.win) current.wins += 1;
  if (typeof patch.score === 'number' && Number.isFinite(patch.score) && patch.goal) {
    if (current.best === null) current.best = patch.score;
    else current.best = patch.goal === 'low' ? Math.min(current.best, patch.score) : Math.max(current.best, patch.score);
  }
  if (typeof patch.time === 'number' && Number.isFinite(patch.time)) {
    current.time = current.time === null ? patch.time : Math.min(current.time, patch.time);
  }
  store[slug] = current;
  persist(store);
  return current;
}

export function formatCard(stats: GameStats, scoreType: ScoreType, scoreLabel: string): string {
  if (scoreType === 'wins') return `勝利 ${stats.wins}`;
  if (stats.best === null) return `${scoreLabel} —`;
  return `${scoreLabel} ${stats.best}`;
}

export function formatRecord(stats: GameStats, scoreType: ScoreType, scoreLabel: string): string {
  const base = `プレイ ${stats.plays}　勝利 ${stats.wins}`;
  const score = scoreType === 'wins' ? '' : `　${formatCard(stats, scoreType, scoreLabel)}`;
  const time = stats.time === null ? '' : `　タイム ${stats.time}秒`;
  return `${base}${score}${time}`;
}
