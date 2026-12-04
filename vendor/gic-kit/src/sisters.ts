export interface TextLink {
  href: string;
  label: string;
}

export interface SisterSite {
  id: string;
  name: string;
  note: string;
  href: string;
}

export const SISTER_SITES: readonly SisterSite[] = [
  {
    id: 'knowgic',
    name: 'Knowgic',
    note: '出典つきの豆知識図鑑',
    href: 'https://knowgic.pages.dev',
  },
  {
    id: 'bodic',
    name: 'Bodic',
    note: '登録不要のカラダ計算機',
    href: 'https://diet-tools.pages.dev',
  },
  {
    id: 'playgic',
    name: 'Playgic',
    note: 'ブラウザで遊ぶ世界のゲーム',
    href: 'https://playgic.pages.dev',
  },
];

export const SISTER_LINKS_DESCRIPTION =
  'Knowgic、Bodic、Playgic は目的の違うサイトです。必要なときだけ開けます。';

export const SISTER_PAGE_PATH = '/sister-links';

export const SISTER_HERE_LABEL = 'このサイト';

export const SISTER_FOOTER_LINK = {
  href: SISTER_PAGE_PATH,
  label: '姉妹リンク',
} as const satisfies TextLink;

export function isCurrentSister(site: SisterSite, here: string): boolean {
  return site.id === here;
}
