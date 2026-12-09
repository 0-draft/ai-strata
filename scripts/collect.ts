// Weekly collector. Reads data/sources.yaml, keeps items from the last
// --days days (default 10) that no entry cites yet and data/seen.txt does not
// list, fetches each page's text, and writes the material Claude sorts:
//
//   <out>/candidates.json   one record per item, page text included
//
//   node scripts/collect.ts --out work [--days 10]

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { XMLParser } from "fast-xml-parser";
import { load } from "../src/lib/data.ts";
import { fetchText, htmlToText, pool } from "./lib/text.ts";

interface Source {
  id: string;
  track: string;
  kind: "atom" | "rss" | "datatracker" | "nvd" | "sitemap";
  url: string;
  match?: string;
  /** sitemap only: regex a page URL must match. */
  include?: string;
}

interface Item {
  feed: string;
  track: string;
  title: string;
  url: string;
  published: string;
  summary: string;
}

const args = process.argv.slice(2);
const opt = (n: string, d: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : d;
};
const out = opt("--out", "work");
const days = Number(opt("--days", "10"));
const since = new Date(Date.now() - days * 86400000);

const sources = parse(readFileSync("data/sources.yaml", "utf8")) as Source[];
const seen = new Set(readFileSync("data/seen.txt", "utf8").split("\n").map((l) => l.trim()).filter(Boolean));
const { data } = load();
for (const e of data.events) seen.add(e.source);

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@" });
const arr = <T,>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const txt = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "#text" in v ? String((v as any)["#text"]) : "");

async function read(src: Source): Promise<Item[]> {
  const base = { feed: src.id, track: src.track };
  let body = "";
  if (src.kind === "atom" || src.kind === "rss" || src.kind === "sitemap") {
    const res = await fetch(src.url, { headers: { "user-agent": "ai-timeline-bot/0.1 (+https://github.com/0-draft/ai-timeline)" }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    body = await res.text();
  }
  if (src.kind === "atom") {
    const feed = xml.parse(body).feed;
    return arr(feed?.entry).map((e: any) => ({
      ...base,
      title: htmlToText(txt(e.title)),
      url: arr(e.link).find((l: any) => !l["@rel"] || l["@rel"] === "alternate")?.["@href"] ?? "",
      published: txt(e.published) || txt(e.updated),
      summary: htmlToText(txt(e.content) || txt(e.summary)).slice(0, 1500),
    }));
  }
  if (src.kind === "rss") {
    const ch = xml.parse(body).rss?.channel;
    return arr(ch?.item).map((e: any) => ({
      ...base,
      title: htmlToText(txt(e.title)),
      url: txt(e.link).trim(),
      published: txt(e.pubDate),
      summary: htmlToText(txt(e["content:encoded"]) || txt(e.description)).slice(0, 1500),
    }));
  }
  if (src.kind === "sitemap") {
    // For sites without a feed. lastmod is the last edit, not the publication
    // date, so old pages that were touched come through too; the sort step
    // skips anything whose page shows an old date, and seen.txt keeps them out
    // afterwards.
    const inc = src.include ? new RegExp(src.include) : null;
    return arr(xml.parse(body).urlset?.url)
      .map((u: any) => ({ loc: txt(u.loc).trim(), lastmod: txt(u.lastmod).trim() }))
      .filter((u) => u.loc && (!inc || inc.test(u.loc)))
      .map((u) => ({ ...base, title: u.loc.replace(/^https?:\/\/[^/]+/, ""), url: u.loc, published: u.lastmod, summary: "" }));
  }
  if (src.kind === "datatracker") {
    // The API cannot order by time, so ask only for documents changed in the
    // window and follow the pages.
    const objects: any[] = [];
    let next: string | null = (() => {
      const u = new URL(src.url);
      u.searchParams.set("time__gte", since.toISOString().slice(0, 19));
      return u.href;
    })();
    for (let page = 0; next && page < 10; page++) {
      const r: Response = await fetch(next, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j: any = await r.json();
      objects.push(...arr(j.objects));
      next = j.meta?.next ? new URL(j.meta.next, src.url).href : null;
    }
    return objects.map((d: any) => ({
      ...base,
      title: `${d.name}: ${d.title}`,
      url: `https://datatracker.ietf.org/doc/${d.name}/`,
      published: d.time,
      summary: String(d.abstract ?? "").slice(0, 1500),
    }));
  }
  // nvd: only CVEs published in the window
  const u = new URL(src.url);
  u.searchParams.set("pubStartDate", since.toISOString().replace("Z", ""));
  u.searchParams.set("pubEndDate", new Date().toISOString().replace("Z", ""));
  const r2 = await fetch(u, { signal: AbortSignal.timeout(30000) });
  if (!r2.ok) throw new Error(`HTTP ${r2.status}`);
  const j = await r2.json();
  return arr(j.vulnerabilities).map((v: any) => ({
    ...base,
    title: v.cve.id,
    url: `https://nvd.nist.gov/vuln/detail/${v.cve.id}`,
    published: v.cve.published,
    summary: String(arr(v.cve.descriptions).find((d: any) => d.lang === "en")?.value ?? "").slice(0, 1500),
  }));
}

const failures: string[] = [];
const items: Item[] = [];
for (const src of sources) {
  try {
    const got = await read(src);
    const re = src.match ? new RegExp(src.match, "i") : null;
    const fresh = got.filter((i) => {
      const t = Date.parse(i.published);
      return i.url && Number.isFinite(t) && t >= since.getTime() && !seen.has(i.url) && (!re || src.kind === "sitemap" || re.test(`${i.title} ${i.summary}`));
    });
    console.log(`${src.id}: ${got.length} items, ${fresh.length} new`);
    items.push(...fresh);
  } catch (e) {
    failures.push(`${src.id}: ${(e as Error).message}`);
    console.log(`${src.id}: FAILED ${(e as Error).message}`);
  }
}

const uniq = [...new Map(items.map((i) => [i.url, i])).values()];
const withText = await pool(uniq, 5, async (i) => {
  const page = await fetchText(i.url);
  return { ...i, page_status: page.status, page_text: page.ok ? page.text.slice(0, 9000) : "" };
});

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "candidates.json"), JSON.stringify({ collected: new Date().toISOString(), failures, candidates: withText }, null, 2));
console.log(`${withText.length} candidate(s) -> ${join(out, "candidates.json")}`);
if (failures.length === sources.length) process.exit(1);
