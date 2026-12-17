import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSitemap } from "../src/xml.ts";

const INDEX = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://abi-artifacts.test/v1/sitemap.xml</loc>
    <lastmod>2024-06-02</lastmod>
  </sitemap>
  <sitemap><loc>https://abi-artifacts.test/v2/sitemap.xml</loc></sitemap>
</sitemapindex>`;

test("sitemapindex children are read like urlset entries", () => {
  const entries = parseSitemap(INDEX);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].loc, "https://abi-artifacts.test/v1/sitemap.xml");
  assert.equal(entries[0].lastmod, "2024-06-02");
  assert.equal(entries[1].lastmod, null);
});
