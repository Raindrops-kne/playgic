import { describe, expect, it } from 'vitest';
import { GAMES } from '../data/games';

describe('収録ゲーム', () => {
  it('32本のメタデータが揃い、それぞれ画面をマウントできる', async () => {
    expect(new Set(GAMES.map((game) => game.slug)).size).toBe(32);
    for (const game of GAMES) {
      const mod = (await import(`./${game.slug}/ui.ts`)) as { mount?: unknown };
      expect(typeof mod.mount, game.slug).toBe('function');
    }
  });
});
