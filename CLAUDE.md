# CLAUDE.md

Guidance for Claude Code in this repo. What the site shows and how it updates is in [README.md](README.md); what needs doing each week and each quarter is in [docs/upkeep.md](docs/upkeep.md); the data schema is enforced by `src/lib/data.ts`.

## Checks

Before calling a change done, run what `.github/workflows/pr-checks.yml` runs, and check each exit code directly (never `| tail` a check you gate on):

```bash
npm ci && npm run validate && npm run check && npx astro build
node scripts/verify.ts --diff origin/main   # quotes you added; needs network
```

`verify.ts` fetches vendor sites the sandbox allowlist does not cover. Run it outside the sandbox, and write its `--report` inside the repo (`work/` is gitignored), not `$TMPDIR`: the unsandboxed shell has a different `$TMPDIR`.

Lint only the Markdown files you changed: `npx --yes markdownlint-cli2 --config ~/.markdownlint-cli2.jsonc <files>`.

## Rules

- **Every entry is evidenced.** A new event, series point or matrix cell needs a primary source URL and a 5 to 20 word phrase copied from that page, and must pass `verify.ts`. If the page refuses scripts (403, PDF), check the phrase in a browser or with `pdftotext` and say so in the PR.
- **One event per happening.** If something belongs to two tracks, file it once, in the track it matters most to. Duplicates make a band look thicker than it was.
- **Vendor claims are attributed.** "Meta calls it the first frontier-level open model", not "the first frontier-level open model".
- **English and Japanese stay in step.** `title_en`/`title_ja` and `summary_en`/`summary_ja` carry the same facts. The same goes for `README.md` and `README.ja.md`, and for notes in `data/notes.yaml`.
- **Notes are checkable.** A margin note in `data/notes.yaml` may only say what the entries in its quarter show.
- **Model-drafted PRs are reviewed, not trusted.** The weekly entries PR opens as a draft; open each source before merging.
- **A push to `main` deploys Pages.** Push only after the build passes.
