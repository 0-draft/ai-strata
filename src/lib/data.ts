// Loads and checks everything under data/. The site imports it at build time
// and scripts/validate.ts runs it on its own, so a bad entry fails both the
// same way. Plain TypeScript only (no enums, no parameter properties): Node
// runs this file directly with type stripping.

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { sourceKind, SOURCE_KINDS, type SourceKind } from "./source.ts";

// Paths are relative to the repo root: npm scripts, Astro and CI all run there
// (the bundled prerender chunk has no stable import.meta.url to walk up from).
const ROOT = process.cwd();
const DATA = join(ROOT, "data");

export const TRACKS = ["agent-auth", "products", "usage", "security"] as const;
export type Track = (typeof TRACKS)[number];

export const KINDS: Record<Track, readonly string[]> = {
  "agent-auth": ["spec", "release", "product", "draft", "governance", "report"],
  products: ["model", "agent", "platform", "protocol", "pricing"],
  usage: ["report", "milestone"],
  security: ["incident", "cve", "research", "defense", "standard"],
};

export type Precision = "day" | "month";

export interface StrataEvent {
  id: string;
  date: string;
  precision: Precision;
  track: Track;
  kind: string;
  subject: string;
  title: { en: string; ja: string };
  summary: { en: string; ja: string };
  /** Why it mattered or how it connects, grounded in the source or other entries. Optional. */
  context?: { en: string; ja: string };
  source: string;
  /** What kind of page the source is: from its host, or `source_kind` in the YAML. */
  sourceKind: SourceKind;
  evidence: string | null;
  cve?: string;
  tags: string[];
}

export interface SeriesPoint {
  date: string;
  precision: "day" | "month" | "year";
  value: number;
  source: string;
  evidence: string;
  note?: string;
}

export interface Series {
  id: string;
  title: { en: string; ja: string };
  unit: string;
  sourceName: string;
  note: { en: string; ja: string };
  points: SeriesPoint[];
}

export interface Capability {
  id: string;
  label: { en: string; ja: string };
  note: { en: string; ja: string };
}

export interface Client {
  id: string;
  name: string;
  vendor: string;
}

export interface Cell {
  client: string;
  capability: string;
  since: string;
  /** observed: support was confirmed as of `since`; the first release is earlier and unknown. */
  precision: "day" | "month" | "observed";
  source: string;
  evidence: string;
}

export interface Note {
  quarter: string; // 2025-Q2
  en: string;
  ja: string;
}

export interface Strata {
  events: StrataEvent[];
  series: Series[];
  matrix: { capabilities: Capability[]; clients: Client[]; cells: Cell[] };
  notes: Note[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

class Problems {
  list: string[] = [];
  add(where: string, msg: string) {
    this.list.push(`${where}: ${msg}`);
  }
}

function read(path: string): unknown {
  return parse(readFileSync(path, "utf8"));
}

function str(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function url(v: unknown): v is string {
  if (!str(v)) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function realDate(v: unknown): v is string {
  if (!str(v) || !DATE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48)
    .replace(/-$/, "");
}

function loadEvents(p: Problems, today: string): StrataEvent[] {
  const dir = join(DATA, "events");
  const out: StrataEvent[] = [];
  const seenId = new Set<string>();
  const seenKey = new Set<string>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort()) {
    const raw = read(join(dir, file));
    if (!Array.isArray(raw)) {
      p.add(file, "must be a YAML list");
      continue;
    }
    raw.forEach((e: any, i: number) => {
      const at = `${file}#${i + 1}`;
      if (!e || typeof e !== "object") return p.add(at, "not a mapping");
      if (!realDate(e.date)) return p.add(at, `bad date ${e.date}`);
      if (e.date > today) p.add(at, `date ${e.date} is in the future`);
      if (!TRACKS.includes(e.track)) return p.add(at, `unknown track ${e.track}`);
      if (`${e.track}.yaml` !== file) p.add(at, `track ${e.track} filed in ${file}`);
      if (!KINDS[e.track as Track].includes(e.kind)) p.add(at, `kind ${e.kind} not allowed for ${e.track}`);
      for (const k of ["subject", "title_en", "title_ja", "summary_en", "summary_ja"]) {
        if (!str(e[k])) p.add(at, `missing ${k}`);
      }
      if (!url(e.source)) p.add(at, `bad source ${e.source}`);
      if (e.evidence !== null && !str(e.evidence)) p.add(at, "evidence must be a quoted phrase or null");
      if (e.evidence === null && e.unverified !== true) p.add(at, "evidence: null needs unverified: true");
      if (e.date_precision !== undefined && e.date_precision !== "month") p.add(at, "date_precision is only 'month'");
      if (e.date_precision === "month" && !e.date.endsWith("-01")) p.add(at, "month precision dates use day 01");
      if (e.tags !== undefined && !Array.isArray(e.tags)) p.add(at, "tags must be a list");
      // Tags become topic URLs, so they must be plain path segments.
      if (Array.isArray(e.tags)) {
        for (const tg of e.tags) if (typeof tg !== "string" || !/^[a-z0-9][a-z0-9.+-]*$/.test(tg)) p.add(at, `bad tag ${tg}`);
        if (new Set(e.tags).size !== e.tags.length) p.add(at, "repeated tag");
      }
      if (e.source_kind !== undefined && !SOURCE_KINDS.includes(e.source_kind)) p.add(at, `source_kind must be one of ${SOURCE_KINDS.join(", ")}`);
      if ((e.context_en === undefined) !== (e.context_ja === undefined)) p.add(at, "context_en and context_ja go together");
      if (e.context_en !== undefined && (!str(e.context_en) || !str(e.context_ja))) p.add(at, "context must be text");
      if (str(e.context_en) && e.context_en.split(/\s+/).length > 50) p.add(at, "context_en is over 50 words");
      if (str(e.context_ja) && [...e.context_ja].length > 200) p.add(at, "context_ja is over 200 characters");

      const key = `${e.track}|${e.source}|${e.title_en}`;
      if (seenKey.has(key)) p.add(at, "duplicate entry");
      seenKey.add(key);

      let id = `${e.date}-${slug(String(e.title_en ?? ""))}`;
      for (let n = 2; seenId.has(id); n++) id = `${e.date}-${slug(String(e.title_en))}-${n}`;
      seenId.add(id);

      out.push({
        id,
        date: e.date,
        precision: e.date_precision === "month" ? "month" : "day",
        track: e.track,
        kind: e.kind,
        subject: e.subject,
        title: { en: e.title_en, ja: e.title_ja },
        summary: { en: e.summary_en, ja: e.summary_ja },
        context: str(e.context_en) ? { en: e.context_en, ja: e.context_ja } : undefined,
        source: e.source,
        sourceKind: e.source_kind ?? (url(e.source) ? sourceKind(e.source) : "company"),
        evidence: e.evidence ?? null,
        cve: e.cve,
        tags: e.tags ?? [],
      });
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.track.localeCompare(b.track));
}

function loadSeries(p: Problems, today: string): Series[] {
  const path = join(DATA, "series.yaml");
  if (!existsSync(path)) return [];
  const raw = read(path) as any;
  if (!Array.isArray(raw)) {
    p.add("series.yaml", "must be a YAML list");
    return [];
  }
  return raw.map((s: any, i: number) => {
    const at = `series.yaml#${s?.id ?? i + 1}`;
    for (const k of ["id", "title_en", "title_ja", "unit", "source_name", "note_en", "note_ja"]) if (!str(s?.[k])) p.add(at, `missing ${k}`);
    const points: SeriesPoint[] = (s?.points ?? []).map((pt: any, j: number) => {
      const pat = `${at}.points[${j}]`;
      if (!realDate(pt?.date)) p.add(pat, `bad date ${pt?.date}`);
      else if (pt.date > today) p.add(pat, "date in the future");
      if (typeof pt?.value !== "number" || !Number.isFinite(pt.value)) p.add(pat, "value must be a number");
      if (!url(pt?.source)) p.add(pat, "bad source");
      if (!str(pt?.evidence)) p.add(pat, "missing evidence");
      const precision = pt?.date_precision ?? "day";
      if (!["day", "month", "year"].includes(precision)) p.add(pat, `bad date_precision ${precision}`);
      if (precision === "year" && !String(pt?.date).endsWith("-01-01")) p.add(pat, "year precision dates use YYYY-01-01");
      return { date: pt?.date, precision, value: pt?.value, source: pt?.source, evidence: pt?.evidence, note: pt?.note };
    });
    if (points.length < 3) p.add(at, "a series needs at least 3 points");
    points.sort((a, b) => a.date.localeCompare(b.date));
    return {
      id: s?.id,
      title: { en: s?.title_en, ja: s?.title_ja },
      unit: s?.unit,
      sourceName: s?.source_name,
      note: { en: s?.note_en, ja: s?.note_ja },
      points,
    };
  });
}

function loadMatrix(p: Problems, today: string): Strata["matrix"] {
  const path = join(DATA, "matrix.yaml");
  if (!existsSync(path)) return { capabilities: [], clients: [], cells: [] };
  const raw = read(path) as any;
  const capabilities: Capability[] = (raw?.capabilities ?? []).map((c: any, i: number) => {
    const at = `matrix.yaml capabilities[${i}]`;
    for (const k of ["id", "label_en", "label_ja", "note_en", "note_ja"]) if (!str(c?.[k])) p.add(at, `missing ${k}`);
    return { id: c?.id, label: { en: c?.label_en, ja: c?.label_ja }, note: { en: c?.note_en, ja: c?.note_ja } };
  });
  const clients: Client[] = (raw?.clients ?? []).map((c: any, i: number) => {
    const at = `matrix.yaml clients[${i}]`;
    for (const k of ["id", "name", "vendor"]) if (!str(c?.[k])) p.add(at, `missing ${k}`);
    return { id: c?.id, name: c?.name, vendor: c?.vendor };
  });
  const capIds = new Set(capabilities.map((c) => c.id));
  const clientIds = new Set(clients.map((c) => c.id));
  const seen = new Set<string>();
  const cells: Cell[] = (raw?.cells ?? []).map((c: any, i: number) => {
    const at = `matrix.yaml cells[${i}] ${c?.client}/${c?.capability}`;
    if (!clientIds.has(c?.client)) p.add(at, "unknown client");
    if (!capIds.has(c?.capability)) p.add(at, "unknown capability");
    if (!realDate(c?.since)) p.add(at, `bad since ${c?.since}`);
    else if (c.since > today) p.add(at, "since is in the future");
    if (!url(c?.source)) p.add(at, "bad source");
    if (!str(c?.evidence)) p.add(at, "missing evidence");
    if (c?.date_precision !== undefined && !["day", "month", "observed"].includes(c.date_precision)) p.add(at, `bad date_precision ${c.date_precision}`);
    if (c?.date_source !== undefined && !url(c.date_source)) p.add(at, "bad date_source");
    const key = `${c?.client}|${c?.capability}`;
    if (seen.has(key)) p.add(at, "duplicate cell");
    seen.add(key);
    return {
      client: c?.client,
      capability: c?.capability,
      since: c?.since,
      precision: c?.date_precision ?? "day",
      source: c?.source,
      evidence: c?.evidence,
    };
  });
  return { capabilities, clients, cells };
}

function loadNotes(p: Problems): Note[] {
  const path = join(DATA, "notes.yaml");
  if (!existsSync(path)) return [];
  const raw = read(path) as any;
  return (raw ?? []).map((n: any, i: number) => {
    const at = `notes.yaml#${i + 1}`;
    if (!/^\d{4}-Q[1-4]$/.test(n?.quarter ?? "")) p.add(at, `bad quarter ${n?.quarter}`);
    if (!str(n?.en) || !str(n?.ja)) p.add(at, "needs en and ja");
    return { quarter: n?.quarter, en: n?.en, ja: n?.ja };
  });
}

export function load(today = new Date().toISOString().slice(0, 10)): { data: Strata; problems: string[] } {
  const p = new Problems();
  const data: Strata = {
    events: loadEvents(p, today),
    series: loadSeries(p, today),
    matrix: loadMatrix(p, today),
    notes: loadNotes(p),
  };
  return { data, problems: p.list };
}

let cached: Strata | undefined;

/** For the site: throws on any problem so a bad entry never reaches Pages. */
export function strata(): Strata {
  if (cached) return cached;
  const { data, problems } = load();
  if (problems.length) throw new Error(`data/ has ${problems.length} problem(s):\n${problems.join("\n")}`);
  cached = data;
  return data;
}

// ---- time helpers -------------------------------------------------------

export function quarterOf(date: string): string {
  const [y, m] = date.split("-").map(Number);
  return `${y}-Q${Math.floor((m - 1) / 3) + 1}`;
}

/** ISO 8601 week, e.g. 2025-W07. */
export function isoWeek(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const year = d.getUTCFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil(((d.getTime() - start.getTime()) / 86400000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** Monday and Sunday of an ISO week. */
export function weekRange(week: string): [string, string] {
  const [y, w] = week.split("-W").map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1) + (w - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return [monday.toISOString().slice(0, 10), sunday.toISOString().slice(0, 10)];
}

export function quartersBetween(first: string, last: string): string[] {
  const [fy, fq] = first.split("-Q").map(Number);
  const [ly, lq] = last.split("-Q").map(Number);
  const out: string[] = [];
  for (let y = fy, q = fq; y < ly || (y === ly && q <= lq); q === 4 ? (y++, (q = 1)) : q++) out.push(`${y}-Q${q}`);
  return out;
}
