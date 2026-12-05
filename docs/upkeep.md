# Upkeep

What runs by itself, and what a person (or Claude Code in this repo) has to do.

## Automatic

| When            | Workflow             | What it does                                                                                   |
| --------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| Monday 06:00    | `weekly-entries.yml` | Collects feed items, Claude sorts them into events, support-table cells and series points, opens a draft PR, then dispatches the PR checks and the Claude review on it |
| Monday 09:00    | Dependabot           | Grouped PRs for npm packages and pinned actions                                                |
| Every PR        | `pr-checks.yml`      | Schema, type check, build, and `verify.ts --diff` on the quotes the PR adds                    |
| Every PR        | `claude-review.yml`  | Reads each changed entry against its source and the rules in `CLAUDE.md`; posts findings       |
| Sunday 04:40    | `verify-quotes.yml`  | Re-checks every quote; opens or updates the "Quotes no longer on their pages" issue            |
| Push to main    | `deploy-pages.yml`   | Builds and deploys the site; also weekly so the current quarter moves on                       |

## Each week

1. Open the "Entries for YYYY-Www" PR. Read the Claude review comments first.
2. Open every source. Check the date (publication, not last edit), the title, both summaries and both context lines. Fix wording on the branch.
3. Mark it ready and merge. The site deploys on merge.

If nothing in the PR is worth keeping, delete the entries on the branch and still merge the `data/seen.txt` change. Closing the PR without merging sends the same feed items back next week.

## When an issue opens from verify-quotes

For each quote listed, open the page. If the wording moved, copy the new phrase. If the page is gone, find the same statement on an archived or replacement page and change `source` too. If the claim itself no longer holds, leave the entry (it records what was said then) and say so in the summary.

## Each quarter

- Add a note for the quarter that just ended in `data/notes.yaml`, in English and Japanese. It may only say what the entries in that band show.
- Look at blank cells in `data/matrix.yaml` (the support table). Client release notes are the source; a cell with only a current docs page gets `date_precision: observed`.
- Check whether a new client or capability belongs in the table, and whether a series has a new annual value (Stack Overflow survey in summer, Pew, McKinsey/AI Index in spring).
- Look at `data/sources.yaml`: a feed that returned nothing for three months may have moved; a place that supplied two one-off entries deserves a feed.

## Checks before pushing

```bash
npm ci && npm run validate && npm run check && npx astro build
node scripts/verify.ts --diff origin/main
```
