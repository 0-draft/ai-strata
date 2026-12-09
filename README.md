# AI timeline

A dated record of AI products, how people use them, their security incidents, and how agents authenticate and get authorized. Each entry has a source and a phrase quoted from it. New entries are added every week.

**Site: <https://0-draft.github.io/ai-timeline/>** ([日本語](https://0-draft.github.io/ai-timeline/ja/)). README: [日本語](README.ja.md)

## What the site shows

- **Column**: every entry, by quarter and by track. Newest at the top, and a band gets thicker when more happened that quarter. Click an entry to see its summary and quote.
- **Client support**: which AI clients can use remote MCP servers, OAuth, DCR, CIMD and so on, and since when. Drag the date slider to watch support spread.
- **Numbers**: published figures over time (ChatGPT weekly users, developer survey results, MCP SDK downloads and others), each point linked to its page.
- **Weekly**: one page per week with everything recorded that week.
- **Entry pages**: one page per entry with its summary, why it matters, the quote and what kind of page it came from, related entries, and what happened elsewhere the same days.
- **Topics**: every tag used on three or more entries, with its entries across all tracks and a per-quarter histogram.
- **Feeds and data**: an Atom feed per language (`/feed.xml`, `/ja/feed.xml`) and every entry as `/data/events.json` and `/data/events.csv`.

## Tracks

| Track      | What goes in                                                                      |
| ---------- | --------------------------------------------------------------------------------- |
| agent-auth | MCP authorization, A2A, IETF and OpenID work on agents, vendor agent identity     |
| products   | Model and product launches that changed what an assistant or agent can do         |
| usage      | Published surveys and usage reports                                               |
| security   | Incidents, CVEs, research and defenses in AI products and agent tooling           |

## How it stays current

```text
Monday   collect.ts      feeds in data/sources.yaml -> candidates
         Claude          sorts them into events, support-table cells and series points
         apply.ts        drops anything whose quote is not on the page
                         -> draft pull request, PR checks and Claude review
                         -> a person reads the sources and merges
Sunday   verify.ts       re-checks every quote; opens an issue if one is gone
push     deploy-pages    builds the site to GitHub Pages
```

Dependabot keeps npm packages and pinned actions current. What still needs a person each week and each quarter is in [docs/upkeep.md](docs/upkeep.md).

The weekly job needs a `CLAUDE_CODE_OAUTH_TOKEN` secret (`claude setup-token`) and "Allow GitHub Actions to create and approve pull requests" turned on in the repository settings.

## Local

```bash
npm ci
npm run validate          # schema check of data/
npm run build             # validate + static build into dist/
npm run preview           # serve dist/ at /ai-timeline/
node scripts/verify.ts    # fetch every source and check its quote
```

## Adding an entry

Append to `data/events/<track>.yaml`:

```yaml
- date: 2025-06-18
  track: agent-auth
  kind: spec
  subject: mcp-spec
  title_en: MCP spec 2025-06-18 makes MCP servers OAuth resource servers
  title_ja: MCP 仕様 2025-06-18 で MCP サーバーが OAuth のリソースサーバーになる
  summary_en: One or two sentences on what changed.
  summary_ja: 同じ内容を日本語で。
  source: https://modelcontextprotocol.io/specification/2025-06-18/changelog
  evidence: "5 to 20 words copied exactly from the source page"
  tags: [oauth, rfc9728]
  context_en: Optional. Why it mattered or how it connects, in at most two sentences.
  context_ja: 任意。同じ内容を日本語で。
```

`context_en`/`context_ja` may only say what the source page or other entries in `data/` show: what changed from before, what a later entry records as following, or a detail from the source that explains its weight. No forecasts.

`npm run validate` lists the allowed `kind` values per track. A pull request runs `verify.ts --diff` on the quotes it adds.

## Layout

```text
data/events/       one YAML file per track
data/series.yaml   numeric series for /numbers/
data/matrix.yaml   client support table for /matrix/
data/notes.yaml    margin notes on the column, one per quarter at most
data/sources.yaml  feeds the weekly collector reads
scripts/           validate, verify, collect, and the weekly draft step
scripts/mark.mjs   redraws the wordmark and favicon from Source Serif 4 (not part of the build)
src/               the Astro site
```

## License

[MIT](LICENSE)
