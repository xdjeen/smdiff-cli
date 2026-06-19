import type { SitemapEntry } from "./xml.ts";

export interface DiffOptions {
  ignoreQuery: boolean;
  stripTrailingSlash: boolean;
}

export interface UrlChange {
  loc: string;
  lastmod: string | null;
}

export interface DiffResult {
  added: UrlChange[];
  removed: UrlChange[];
  unchanged: number;
}

export const DEFAULT_OPTIONS: DiffOptions = {
  ignoreQuery: false,
  stripTrailingSlash: false,
};

export function normalizeLoc(loc: string, options: DiffOptions = DEFAULT_OPTIONS): string {
  let value = loc.trim();
  if (options.stripTrailingSlash) {
    value = value.replace(/\/+$/, "");
  }
  if (options.ignoreQuery) {
    const cut = value.indexOf("?");
    if (cut !== -1) {
      value = value.slice(0, cut);
    }
  }
  return value;
}

export function indexEntries(
  entries: SitemapEntry[],
  options: DiffOptions = DEFAULT_OPTIONS,
): Map<string, UrlChange> {
  const index = new Map<string, UrlChange>();
  for (const entry of entries) {
    const key = normalizeLoc(entry.loc, options);
    if (key === "") {
      continue;
    }
    // A repeated loc collapses into one row and keeps the newest lastmod.
    const previous = index.get(key);
    const lastmod = entry.lastmod ?? previous?.lastmod ?? null;
    index.set(key, { loc: entry.loc.trim(), lastmod });
  }
  return index;
}

export function diffSitemaps(
  oldEntries: SitemapEntry[],
  newEntries: SitemapEntry[],
  options: DiffOptions = DEFAULT_OPTIONS,
): DiffResult {
  const before = indexEntries(oldEntries, options);
  const after = indexEntries(newEntries, options);
  const added: UrlChange[] = [];
  const removed: UrlChange[] = [];
  let unchanged = 0;
  for (const [key, change] of after) {
    if (before.has(key)) {
      unchanged += 1;
    } else {
      added.push(change);
    }
  }
  for (const [key, change] of before) {
    if (!after.has(key)) {
      removed.push(change);
    }
  }
  return { added, removed, unchanged };
}

export function sortChanges(changes: UrlChange[]): UrlChange[] {
  return [...changes].sort((left, right) => {
    if (left.loc < right.loc) return -1;
    if (left.loc > right.loc) return 1;
    return 0;
  });
}
