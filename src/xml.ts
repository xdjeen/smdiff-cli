// Flat tag scan for sitemap XML. No DOM and no dependencies: a urlset or a
// sitemapindex is shallow enough that two regular expressions cover it.

export interface SitemapEntry {
  loc: string;
  lastmod: string | null;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole: string, body: string) => {
    const lower = body.toLowerCase();
    if (lower.startsWith("#x")) {
      const code = Number.parseInt(body.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    if (lower.startsWith("#")) {
      const code = Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    const named = NAMED_ENTITIES[lower];
    return named === undefined ? whole : named;
  });
}

export function unwrapCdata(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("<![CDATA[") && trimmed.endsWith("]]>")) {
    return trimmed.slice(9, -3).trim();
  }
  return trimmed;
}

function childText(block: string, tag: string): string | null {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const match = pattern.exec(block);
  if (match === null) {
    return null;
  }
  const text = decodeEntities(unwrapCdata(match[1]));
  return text === "" ? null : text;
}

export function parseSitemap(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  const blockPattern = /<(url|sitemap)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match = blockPattern.exec(xml);
  while (match !== null) {
    const loc = childText(match[2], "loc");
    if (loc !== null) {
      entries.push({ loc, lastmod: childText(match[2], "lastmod") });
    }
    match = blockPattern.exec(xml);
  }
  return entries;
}

export function looksLikeSitemap(xml: string): boolean {
  return /<(urlset|sitemapindex)\b/i.test(xml);
}
