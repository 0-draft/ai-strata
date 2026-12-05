// Atom feed of the newest entries, one per language. Each item links to the
// entry's own page and carries the summary and the quoted phrase.

import { strata } from "./data.ts";
import { UI, TRACK_LABEL, href, type Lang } from "./i18n.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function atom(lang: Lang, site: URL): Response {
  const t = UI[lang];
  const events = [...strata().events].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60);
  const abs = (p: string) => new URL(p, site).href;
  const updated = `${events[0]?.date ?? "2022-01-01"}T00:00:00Z`;
  const items = events
    .map((e) => {
      const link = abs(href(lang, `entries/${e.id}/`));
      const body = `<p>${esc(e.summary[lang])}</p>${e.evidence ? `<blockquote>${esc(e.evidence)}</blockquote>` : ""}<p><a href="${esc(e.source)}">${esc(e.source)}</a></p>`;
      return `  <entry>
    <id>${esc(link)}</id>
    <title>${esc(e.title[lang])}</title>
    <link href="${esc(link)}"/>
    <updated>${e.date}T00:00:00Z</updated>
    <category term="${e.track}" label="${esc(TRACK_LABEL[e.track][lang])}"/>
    <content type="html">${esc(body)}</content>
  </entry>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${lang}">
  <id>${esc(abs(href(lang)))}</id>
  <title>${esc(t.siteName)}</title>
  <subtitle>${esc(t.tagline)}</subtitle>
  <link href="${esc(abs(href(lang)))}"/>
  <link rel="self" href="${esc(abs(href(lang, "feed.xml")))}"/>
  <updated>${updated}</updated>
  <author><name>${esc(t.siteName)}</name></author>
${items}
</feed>
`;
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
