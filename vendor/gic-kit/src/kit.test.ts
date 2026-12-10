import { describe, expect, it } from 'vitest';
import { formatDocumentTitle, websiteJsonLd } from './document';
import { formatRangeValue } from './range';
import { SISTER_FOOTER_LINK, SISTER_SITES, isCurrentSister } from './sisters';
import { resolveSisterListStyle } from './sister-list';

describe('sisters', () => {
  it('3サイトの公開URLと、今開いているサイトの判定を持つ', () => {
    expect(SISTER_SITES.map((site) => site.id)).toEqual(['knowgic', 'bodic', 'playgic']);
    expect(SISTER_SITES.map((site) => site.href)).toEqual([
      'https://knowgic.pages.dev',
      'https://diet-tools.pages.dev',
      'https://playgic.pages.dev',
    ]);
    expect(isCurrentSister(SISTER_SITES[2], 'playgic')).toBe(true);
    expect(isCurrentSister(SISTER_SITES[0], 'playgic')).toBe(false);
    expect(SISTER_FOOTER_LINK).toEqual({ href: '/sister-links', label: '姉妹リンク' });
  });

  it('一覧の見た目はサイトごとのクラスを返し、上書きできる', () => {
    expect(resolveSisterListStyle('knowgic').titleClass).toContain('font-serif');
    expect(resolveSisterListStyle('bodic', { titleClass: 'custom' }).titleClass).toBe('custom');
    expect(resolveSisterListStyle(undefined, { articleClass: 'only' }).articleClass).toBe('only');
  });
});

describe('document', () => {
  it('サイト名で始まらないタイトルだけに区切りを足す', () => {
    expect(formatDocumentTitle('Playgic', 'Playgic')).toBe('Playgic');
    expect(formatDocumentTitle('姉妹リンク', 'Playgic')).toBe('姉妹リンク | Playgic');
    expect(formatDocumentTitle('Knowgic｜豆知識', 'Knowgic')).toBe('Knowgic｜豆知識');
  });

  it('WebSite の JSON-LD から < を逃す', () => {
    const json = websiteJsonLd({ name: 'A<B', description: '説明', url: 'https://playgic.pages.dev/' });
    expect(json).toContain('\\u003c');
    expect(json).not.toContain('<');
  });
});

describe('range', () => {
  it('ステップの小数桁に合わせて数値欄の文字にする', () => {
    expect(formatRangeValue(1.5, '1')).toBe('2');
    expect(formatRangeValue(1.25, '0.1')).toBe('1.3');
    expect(formatRangeValue(1.5, '0.01')).toBe('1.5');
  });
});
