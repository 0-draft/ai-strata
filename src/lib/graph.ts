// Links between entries that the data already implies: shared tags and the
// same subject. Nothing here adds a claim; it only puts entries next to each
// other that a reader would otherwise have to find with the search box.

import { strata, quarterOf, type StrataEvent } from "./data.ts";

/** A tag needs this many entries to get its own topic page. */
export const TOPIC_MIN = 3;

export interface Topic {
  tag: string;
  events: StrataEvent[]; // oldest first
  first: string;
  last: string;
}

let topicCache: Topic[] | undefined;

/** Tags with enough entries for a page, most used first. */
export function topics(): Topic[] {
  if (topicCache) return topicCache;
  const by = new Map<string, StrataEvent[]>();
  for (const e of strata().events) {
    for (const t of e.tags) {
      if (!by.has(t)) by.set(t, []);
      by.get(t)!.push(e);
    }
  }
  topicCache = [...by.entries()]
    .filter(([, list]) => list.length >= TOPIC_MIN)
    .map(([tag, list]) => ({ tag, events: list, first: list[0].date, last: list[list.length - 1].date }))
    .sort((a, b) => b.events.length - a.events.length || a.tag.localeCompare(b.tag));
  return topicCache;
}

export function topicSet(): Set<string> {
  return new Set(topics().map((t) => t.tag));
}

function days(a: string, b: string): number {
  return Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
}

let relatedCache: Map<string, StrataEvent[]> | undefined;

/**
 * Up to `limit` entries that share at least two tags with `e`, or the same
 * subject and one tag. Closer in time breaks ties, so a follow-up outranks
 * something that merely shares vocabulary.
 */
export function related(e: StrataEvent, limit = 5): StrataEvent[] {
  if (!relatedCache) relatedCache = new Map();
  const hit = relatedCache.get(e.id);
  if (hit) return pick(hit, limit);
  const tags = new Set(e.tags);
  const scored: { ev: StrataEvent; score: number }[] = [];
  for (const o of strata().events) {
    if (o.id === e.id) continue;
    const shared = o.tags.filter((t) => tags.has(t)).length;
    const sameSubject = o.subject === e.subject ? 1 : 0;
    const score = shared + sameSubject;
    if (score >= 2) scored.push({ ev: o, score });
  }
  scored.sort((a, b) => b.score - a.score || days(a.ev.date, e.date) - days(b.ev.date, e.date));
  const ranked = scored.map((s) => s.ev);
  relatedCache.set(e.id, ranked);
  return pick(ranked, limit);
}

/** The best `limit` of a ranked list, shown oldest first. */
function pick(ranked: StrataEvent[], limit: number): StrataEvent[] {
  return ranked.slice(0, limit).sort((a, b) => a.date.localeCompare(b.date));
}

/** Entries per quarter for one list, for the small density strips. */
export function perQuarter(list: StrataEvent[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of list) m.set(quarterOf(e.date), (m.get(quarterOf(e.date)) ?? 0) + 1);
  return m;
}
