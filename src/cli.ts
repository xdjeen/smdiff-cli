#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { diffSitemaps, sortChanges } from "./diff.ts";
import type { DiffResult } from "./diff.ts";
import { looksLikeSitemap, parseSitemap } from "./xml.ts";

const USAGE = [
  "usage: smdiff [options] <old.xml> <new.xml>",
  "",
  "options:",
  "  --json                  emit JSON instead of text",
  "  --ignore-query          drop ?query from every URL before comparing",
  "  --strip-trailing-slash  treat /docs/ and /docs as the same page",
  "  --sort                  sort both lists before printing",
  "  --quiet                 skip the trailing tally line",
  "  --help                  show this text",
].join("\n");

function fail(message: string): never {
  process.stderr.write(`smdiff: ${message}\n`);
  process.exit(2);
}

function parseCli(argv: string[]) {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        json: { type: "boolean" },
        quiet: { type: "boolean" },
        sort: { type: "boolean" },
        help: { type: "boolean" },
        "ignore-query": { type: "boolean" },
        "strip-trailing-slash": { type: "boolean" },
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    fail(reason);
  }
}

async function loadSitemap(path: string): Promise<string> {
  let xml = "";
  try {
    xml = await readFile(path, "utf8");
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    fail(`cannot read ${path}: ${reason}`);
  }
  if (!looksLikeSitemap(xml)) {
    fail(`${path} has no <urlset> or <sitemapindex> element`);
  }
  return xml;
}

function renderText(result: DiffResult, quiet: boolean): string {
  const rows = [
    ...result.added.map((change) => `+ ${change.loc}`),
    ...result.removed.map((change) => `- ${change.loc}`),
  ];
  if (!quiet) {
    const total = result.added.length + result.removed.length;
    rows.push(`${total} url${total === 1 ? "" : "s"} changed`);
  }
  if (rows.length === 0) {
    return "";
  }
  return `${rows.join("\n")}\n`;
}

function renderJson(result: DiffResult): string {
  const payload = {
    added: result.added,
    removed: result.removed,
    unchanged: result.unchanged,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseCli(argv);
  if (values.help === true) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (positionals.length !== 2) {
    fail("expected exactly two sitemap paths, e.g. smdiff old.xml new.xml");
  }
  const options = {
    ignoreQuery: values["ignore-query"] === true,
    stripTrailingSlash: values["strip-trailing-slash"] === true,
  };
  const before = parseSitemap(await loadSitemap(positionals[0]));
  const after = parseSitemap(await loadSitemap(positionals[1]));
  const result = diffSitemaps(before, after, options);
  if (values.sort === true) {
    result.added = sortChanges(result.added);
    result.removed = sortChanges(result.removed);
  }
  if (values.json === true) {
    process.stdout.write(renderJson(result));
  } else {
    process.stdout.write(renderText(result, values.quiet === true));
  }
  return result.added.length + result.removed.length === 0 ? 0 : 1;
}

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
