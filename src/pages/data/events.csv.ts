// Every entry as CSV, one row per entry, English and Japanese side by side.
import type { APIRoute } from "astro";
import { strata } from "../../lib/data.ts";

const cell = (v: unknown) => {
  let s = Array.isArray(v) ? v.join(" ") : String(v ?? "");
  // A leading = + - @ makes a spreadsheet read the cell as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET: APIRoute = () => {
  const head = ["id", "date", "precision", "track", "kind", "subject", "title_en", "title_ja", "summary_en", "summary_ja", "context_en", "context_ja", "source", "evidence", "cve", "tags"];
  const rows = strata().events.map((e) =>
    [e.id, e.date, e.precision, e.track, e.kind, e.subject, e.title.en, e.title.ja, e.summary.en, e.summary.ja, e.context?.en, e.context?.ja, e.source, e.evidence, e.cve, e.tags].map(cell).join(","),
  );
  return new Response([head.join(","), ...rows].join("\n") + "\n", { headers: { "Content-Type": "text/csv; charset=utf-8" } });
};
