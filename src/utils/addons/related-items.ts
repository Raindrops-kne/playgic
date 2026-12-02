export interface RelatedItem {
  id: string;
  tags: readonly string[];
  category: string;
}

export function relatedItems<T extends RelatedItem>(current: T, items: readonly T[], limit = 2): T[] {
  const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : 0;
  if (safeLimit === 0) return [];
  const ranked = items
    .filter((other) => other.id !== current.id)
    .map((other) => {
      const shared = other.tags.filter((tag) => current.tags.includes(tag)).length;
      const sameCategory = other.category === current.category ? 0.25 : 0;
      return { other, score: shared + sameCategory };
    })
    .filter((row) => row.score > 0)
    .sort((left, right) => right.score - left.score || left.other.id.localeCompare(right.other.id, 'en'));
  const picked = ranked.slice(0, safeLimit).map((row) => row.other);
  if (picked.length >= safeLimit) return picked;
  for (const other of items) {
    if (other.id === current.id || picked.some((item) => item.id === other.id)) continue;
    if (other.category !== current.category) continue;
    picked.push(other);
    if (picked.length === safeLimit) break;
  }
  return picked;
}
