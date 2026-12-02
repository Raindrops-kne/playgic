import { describe, expect, it } from 'vitest';
import { relatedItems, type RelatedItem } from '../addons/related-items';

const catalog: RelatedItem[] = [
  { id: 'seed', tags: ['sea', 'map'], category: 'place' },
  { id: 'both', tags: ['sea', 'map'], category: 'place' },
  { id: 'one', tags: ['sea'], category: 'science' },
  { id: 'same', tags: ['stone'], category: 'place' },
  { id: 'none', tags: ['ink'], category: 'food' },
];

describe('relatedItems', () => {
  it('共通タグを優先し、足りなければ同じカテゴリで埋める', () => {
    const seed = catalog[0];
    if (!seed) throw new Error('seed missing');
    expect(relatedItems(seed, catalog, 2).map((item) => item.id)).toEqual(['both', 'one']);
    expect(relatedItems(seed, catalog, 3).map((item) => item.id)).toEqual(['both', 'one', 'same']);
  });

  it('自分自身は選ばない', () => {
    const seed = catalog[0];
    if (!seed) throw new Error('seed missing');
    expect(relatedItems(seed, catalog, 4).some((item) => item.id === 'seed')).toBe(false);
  });
});
