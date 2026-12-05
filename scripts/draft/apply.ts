// Takes Claude's sorted result and writes it into data/. No model runs here.
//
//   node scripts/draft/apply.ts --work work
//
// Reads <work>/candidates.json and <work>/result.json. An entry is kept only
// if its source is one of this week's candidates and its evidence phrase is in
// that candidate's page text. Every candidate URL goes to data/seen.txt so a
// skipped item is not offered again. Writes <work>/pr.md for the pull request.

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stringify } from "yaml";
import { load, isoWeek } from "../../src/lib/data.ts";
import { normalise, phrase } from "../lib/text.ts";

const i = process.argv.indexOf("--work");
const work = i >= 0 ? process.argv[i + 1] : "work";
const { candidates } = JSON.parse(readFileSync(join(work, "candidates.json"), "utf8"));
const result = JSON.parse(readFileSync(join(work, "result.json"), "utf8"));
const byUrl = new Map<string, any>(candidates.map((c: any) => [c.url, c]));

const kept: any[] = [];
const dropped: string[] = [];
for (const e of result.events ?? []) {
  const c = byUrl.get(e.source);
  if (!c) {
    dropped.push(`${e.title_en}: source is not one of this week's candidates`);
    continue;
  }
  if (!normalise(c.page_text ?? "").includes(phrase(e.evidence ?? ""))) {
    dropped.push(`${e.title_en}: evidence phrase not found in the page text`);
    continue;
  }
  const entry: Record<string, unknown> = {
    date: e.date,
    ...(e.date_precision ? { date_precision: e.date_precision } : {}),
    track: e.track,
    kind: e.kind,
    subject: e.subject,
    title_en: e.title_en,
    title_ja: e.title_ja,
    summary_en: e.summary_en,
    summary_ja: e.summary_ja,
    ...(e.cve ? { cve: e.cve } : {}),
    source: e.source,
    evidence: e.evidence,
    tags: e.tags,
  };
  kept.push(entry);
}

for (const e of kept) {
  appendFileSync(join("data/events", `${e.track}.yaml`), "\n" + stringify([e], { lineWidth: 0 }));
}
appendFileSync("data/seen.txt", candidates.map((c: any) => c.url).join("\n") + (candidates.length ? "\n" : ""));

const { problems } = load();
const week = isoWeek(new Date().toISOString().slice(0, 10));
const body = [
  `Entries drafted from ${candidates.length} feed item(s) collected for ${week}. Claude sorted them; nothing here is merged without a person reading it.`,
  "",
  "Before merging, open each source and check the title, the date and both summaries against it.",
  "",
  `## Added (${kept.length})`,
  "",
  ...kept.map((e) => `- [ ] ${e.date} ${e.track}: ${e.title_en} (<${e.source}>)`),
  "",
  `## Dropped by the script (${dropped.length})`,
  "",
  ...(dropped.length ? dropped.map((d) => `- ${d}`) : ["None."]),
  "",
  `## Skipped by Claude (${(result.skipped ?? []).length})`,
  "",
  "<details><summary>List</summary>",
  "",
  ...(result.skipped ?? []).map((s: any) => `- <${s.url}>: ${s.reason}`),
  "",
  "</details>",
  ...(problems.length ? ["", "## Validation problems", "", ...problems.map((p) => `- ${p}`)] : []),
].join("\n");
writeFileSync(join(work, "pr.md"), body + "\n");
writeFileSync(join(work, "count"), String(kept.length));
console.log(`kept ${kept.length}, dropped ${dropped.length}, skipped ${(result.skipped ?? []).length}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
