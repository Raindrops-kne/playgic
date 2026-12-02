import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Entry {
  slug: string;
  category: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  sourceTitle: string;
  sourceUrl: string;
}

function loadEntries(): Entry[] {
  const directory = resolve('src/data/entries');
  return readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .flatMap((name) => JSON.parse(readFileSync(resolve(directory, name), 'utf8')) as Entry[]);
}

describe('sample entries', () => {
  const entries = loadEntries();

  it('見本は3件で、slug と出典URLが重複しない', () => {
    expect(entries).toHaveLength(3);
    const slugs = entries.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const urls = entries.map((entry) => entry.sourceUrl);
    expect(new Set(urls).size).toBe(urls.length);
    for (const entry of entries) {
      expect(entry.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.title.length).toBeLessThanOrEqual(80);
      expect(entry.body.length).toBeGreaterThanOrEqual(40);
      expect(entry.tags.length).toBeGreaterThan(0);
      expect(entry.sourceUrl).toMatch(/^https:\/\/\S+$/);
      expect(entry.category === 'reference' || entry.category === 'notes').toBe(true);
    }
  });
});
