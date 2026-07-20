# smdiff-cli

Point it at two sitemap files, get the URLs that appeared and the ones that vanished.

```sh
node --experimental-strip-types src/cli.ts old.xml new.xml
```

## Quick start

```sh
git clone https://github.com/xdjeen/smdiff-cli
cd smdiff-cli
node --experimental-strip-types src/cli.ts fixtures/old.xml fixtures/new.xml
```

Plain text is the default: a `+` row per added URL, a `-` row per removed one, then a tally.

## Flags

| flag | default | what it does |
| --- | --- | --- |
| `--json` | off | print `{added, removed, unchanged}` as JSON instead of text |
| `--ignore-query` | off | compare URLs with the query string dropped |
| `--strip-trailing-slash` | off | treat `/docs/` and `/docs` as the same page |
| `--sort` | off | sort each list lexicographically before printing |
| `--quiet` | off | drop the tally line |
| `--help` | - | print usage |

## Exit codes

| code | meaning |
| --- | --- |
| 0 | no URL changed |
| 1 | at least one URL was added or removed |
| 2 | bad arguments or an unreadable sitemap |

Code 1 is what makes this usable as a check inside a build step.

## Sample

`old.xml`:

```xml
<urlset>
  <url><loc>https://abi-artifacts.test/v1/router.json</loc></url>
  <url><loc>https://abi-artifacts.test/v1/vault.json</loc></url>
</urlset>
```

`new.xml` swaps `vault.json` for `factory.json`. Running:

```sh
node --experimental-strip-types src/cli.ts old.xml new.xml
```

gives:

```
+ https://abi-artifacts.test/v1/factory.json
- https://abi-artifacts.test/v1/vault.json
2 urls changed
```

## Notes

- `sitemapindex` files work too; their `<loc>` entries are compared like any other URL.
- A `<lastmod>` on an added or removed entry is carried into the `--json` output.
- When a URL shows up twice in one file, the last occurrence wins.

## Tests

```sh
npm test
```

No dependencies, Node 22 built-ins only.
