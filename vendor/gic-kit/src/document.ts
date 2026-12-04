export function formatDocumentTitle(title: string, siteName: string): string {
  return title.startsWith(siteName) ? title : `${title} | ${siteName}`;
}

export function websiteJsonLd(input: { name: string; description: string; url: string }): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: input.name,
    description: input.description,
    url: input.url,
  }).replaceAll('<', '\\u003c');
}
