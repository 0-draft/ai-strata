import { strata, isoWeek, TRACKS, type StrataEvent, type Cell, type SeriesPoint } from "./data.ts";

export interface Week {
  week: string;
  events: StrataEvent[];
  cells: Cell[];
  points: { series: string; point: SeriesPoint }[];
}

/** Every ISO week that has anything recorded, newest first. */
export function weeks(): Week[] {
  const { events, matrix, series } = strata();
  const map = new Map<string, Week>();
  const get = (w: string) => {
    if (!map.has(w)) map.set(w, { week: w, events: [], cells: [], points: [] });
    return map.get(w)!;
  };
  for (const e of events) get(isoWeek(e.date)).events.push(e);
  for (const c of matrix.cells) get(isoWeek(c.since)).cells.push(c);
  for (const s of series) for (const p of s.points) get(isoWeek(p.date)).points.push({ series: s.id, point: p });
  for (const w of map.values()) w.events.sort((a, b) => TRACKS.indexOf(a.track) - TRACKS.indexOf(b.track) || a.date.localeCompare(b.date));
  return [...map.values()].sort((a, b) => b.week.localeCompare(a.week));
}
