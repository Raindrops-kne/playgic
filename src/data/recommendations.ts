export interface RecommendationLink {
  label: string;
  url: string;
}

export interface RecommendationItem {
  id: string;
  groups: readonly string[];
  name: string;
  description: string;
  links: readonly RecommendationLink[];
}

/** URL が空の商品はボタンもセクションも出さない。公開前に https のアフィリエイト URL を入れる。 */
export const recommendationItems: readonly RecommendationItem[] = [
  {
    id: 'sample',
    groups: ['home'],
    name: 'サンプル商品',
    description: '有効な URL を入れると、この商品のボタンだけが表示されます。',
    links: [
      { label: '楽天市場で見る', url: '' },
      { label: 'Amazonで見る', url: '' },
    ],
  },
];

export function isAffiliateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function visibleRecommendations(groupId?: string): RecommendationItem[] {
  return recommendationItems
    .filter((item) => !groupId || item.groups.includes(groupId))
    .map((item) => ({
      ...item,
      links: item.links.filter((link) => isAffiliateUrl(link.url)),
    }))
    .filter((item) => item.links.length > 0);
}
