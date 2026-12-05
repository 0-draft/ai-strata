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
import { parseDocument, stringify } from "yaml";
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
    ...(e.context_en && e.context_ja ? { context_en: e.context_en, context_ja: e.context_ja } : {}),
    ...(e.cve ? { cve: e.cve } : {}),
    source: e.source,
    evidence: e.evidence,
    tags: e.tags,
  };
  kept.push(entry);
}

// ---- support table cells and series points -----------------------------
// Appended through the YAML document API so the files keep their comments.

const onPage = (url: string, evidence: string) => {
  const c = byUrl.get(url);
  return c && normalise(c.page_text ?? "").includes(phrase(evidence ?? ""));
};

const matrixDoc = parseDocument(readFileSync("data/matrix.yaml", "utf8"));
const mx = matrixDoc.toJS() as any;
const clientIds = new Set((mx.clients ?? []).map((c: any) => c.id));
const capIds = new Set((mx.capabilities ?? []).map((c: any) => c.id));
const haveCell = new Set((mx.cells ?? []).map((c: any) => `${c.client}|${c.capability}`));
const cellsAdded: any[] = [];
for (const c of result.matrix_cells ?? []) {
  const key = `${c.client}|${c.capability}`;
  const why = !clientIds.has(c.client) || !capIds.has(c.capability) ? "unknown client or capability"
    : haveCell.has(key) ? "cell already exists"
    : !onPage(c.source, c.evidence) ? "evidence phrase not found in the page text" : "";
  if (why) { dropped.push(`matrix ${key}: ${why}`); continue; }
  haveCell.add(key);
  const cell: Record<string, unknown> = { client: c.client, capability: c.capability, since: c.since };
  if (c.date_precision) cell.date_precision = c.date_precision;
  cell.source = c.source;
  cell.evidence = c.evidence;
  (matrixDoc.get("cells") as any).add(matrixDoc.createNode(cell));
  cellsAdded.push(cell);
}
if (cellsAdded.length) writeFileSync("data/matrix.yaml", matrixDoc.toString({ lineWidth: 0 }));

const seriesDoc = parseDocument(readFileSync("data/series.yaml", "utf8"));
const seriesList = seriesDoc.contents as any;
const pointsAdded: any[] = [];
for (const pt of result.series_points ?? []) {
  const node = seriesList.items.find((n: any) => n.get("id") === pt.series);
  const points = node ? (node.get("points") as any).toJSON() : [];
  const why = !node ? "unknown series"
    : points.some((x: any) => x.date === pt.date) ? "a point for that date exists"
    : !onPage(pt.source, pt.evidence) ? "evidence phrase not found in the page text"
    : !normalise(pt.evidence).replace(/,/g, "").includes(String(pt.value)) ? "the value does not appear in the evidence" : "";
  if (why) { dropped.push(`series ${pt.series} ${pt.date}: ${why}`); continue; }
  const point: Record<string, unknown> = { date: pt.date };
  if (pt.date_precision) point.date_precision = pt.date_precision;
  Object.assign(point, { value: pt.value, source: pt.source, evidence: pt.evidence });
  (node.get("points") as any).add(seriesDoc.createNode(point));
  pointsAdded.push({ series: pt.series, ...point });
}
if (pointsAdded.length) writeFileSync("data/series.yaml", seriesDoc.toString({ lineWidth: 0 }));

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
  `## Support table cells (${cellsAdded.length})`,
  "",
  ...(cellsAdded.length ? cellsAdded.map((c) => `- [ ] ${c.client} / ${c.capability} since ${c.since} (<${c.source}>)`) : ["None."]),
  "",
  `## Series points (${pointsAdded.length})`,
  "",
  ...(pointsAdded.length ? pointsAdded.map((p) => `- [ ] ${p.series} ${p.date} = ${p.value} (<${p.source}>)`) : ["None."]),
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
writeFileSync(join(work, "count"), String(kept.length + cellsAdded.length + pointsAdded.length));
console.log(`kept ${kept.length} events, ${cellsAdded.length} cells, ${pointsAdded.length} points, dropped ${dropped.length}, skipped ${(result.skipped ?? []).length}`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
