import assert from "node:assert/strict";
import { test } from "node:test";
import { diffSitemaps, normalizeLoc, sortChanges } from "../src/diff.ts";
import { parseSitemap } from "../src/xml.ts";

const OLD = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://abi-artifacts.test/v1/router.json</loc>
    <lastmod>2024-03-01</lastmod>
  </url>
  <url><loc>https://abi-artifacts.test/v1/vault.json</loc></url>
</urlset>`;

const NEW = `<?xml version="1.0" encoding="UTF-8"?>
<urlset>
  <url><loc>https://abi-artifacts.test/v1/router.json</loc></url>
  <url><loc>https://abi-artifacts.test/v1/factory.json</loc></url>
</urlset>`;

test("parses loc and lastmod from a urlset", () => {
  const entries = parseSitemap(OLD);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].loc, "https://abi-artifacts.test/v1/router.json");
  assert.equal(entries[0].lastmod, "2024-03-01");
  assert.equal(entries[1].lastmod, null);
});

test("decodes cdata and entities in loc values", () => {
  const xml = "<urlset><url><loc><![CDATA[https://abi-artifacts.test/a?x=1&y=2]]></loc></url></urlset>";
  assert.deepEqual(parseSitemap(xml), [
    { loc: "https://abi-artifacts.test/a?x=1&y=2", lastmod: null },
  ]);
});

test("reports added and removed urls", () => {
  const result = diffSitemaps(parseSitemap(OLD), parseSitemap(NEW));
  assert.deepEqual(
    result.added.map((change) => change.loc),
    ["https://abi-artifacts.test/v1/factory.json"],
  );
  assert.deepEqual(
    result.removed.map((change) => change.loc),
    ["https://abi-artifacts.test/v1/vault.json"],
  );
  assert.equal(result.unchanged, 1);
});

test("query strings fold together when asked", () => {
  const before = [{ loc: "https://abi-artifacts.test/a?build=1", lastmod: null }];
  const after = [{ loc: "https://abi-artifacts.test/a?build=2", lastmod: null }];
  const result = diffSitemaps(before, after, {
    ignoreQuery: true,
    stripTrailingSlash: false,
  });
  assert.equal(result.added.length, 0);
  assert.equal(result.removed.length, 0);
  assert.equal(result.unchanged, 1);
});

test("trailing slashes fold together", () => {
  const options = { ignoreQuery: false, stripTrailingSlash: true };
  assert.equal(
    normalizeLoc("https://abi-artifacts.test/docs/", options),
    "https://abi-artifacts.test/docs",
  );
  assert.equal(normalizeLoc("https://abi-artifacts.test/", options), "https://abi-artifacts.test");
});

test("sorting is lexicographic", () => {
  const sorted = sortChanges([
    { loc: "https://abi-artifacts.test/b", lastmod: null },
    { loc: "https://abi-artifacts.test/a", lastmod: null },
  ]);
  assert.deepEqual(sorted.map((change) => change.loc), [
    "https://abi-artifacts.test/a",
    "https://abi-artifacts.test/b",
  ]);
});

test("duplicate locs collapse and keep the newest lastmod", () => {
  const xml = "<urlset><url><loc>https://abi-artifacts.test/x</loc></url><url><loc>https://abi-artifacts.test/x</loc><lastmod>2024-05-05</lastmod></url></urlset>";
  const result = diffSitemaps([], parseSitemap(xml));
  assert.equal(result.added.length, 1);
  assert.equal(result.added[0].lastmod, "2024-05-05");
});
