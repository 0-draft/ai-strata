// Page fetching and text normalisation shared by collect.ts and verify.ts.

const UA = "ai-timeline-bot/0.1 (+https://github.com/0-draft/ai-timeline)";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Visible-ish text of an HTML page: drops script/style/svg, tags and entities. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      // Figures often carry their numbers only in alt text.
      .replace(/<img\b[^>]*\balt="([^"]*)"[^>]*>/gi, " $1 ")
      // Inline elements must not add a space ("<b>Claude 2</b>, our" stays "Claude 2, our").
      .replace(/<\/?(a|b|i|em|strong|code|span|sup|sub|mark|abbr|time|small|u|s|q)\b[^>]*>/gi, "")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article|pre|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v\r]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

/** For phrase matching: case, quotes, dashes, whitespace and markdown emphasis don't count. */
export function normalise(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/[*_`]{1,2}/g, "")
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, "")
    .replace(/\(opens in a new window\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?)\]])/g, "$1")
    .replace(/([(\[]) /g, "$1")
    .trim();
}

/** A quoted phrase as it is matched: trailing punctuation is the quoter's, not the page's. */
export function phrase(s: string): string {
  return normalise(s).replace(/[.,;:!?]+$/, "");
}

export interface Fetched {
  ok: boolean;
  status: number;
  text: string;
  error?: string;
}

/**
 * Bytes to text in the page's own charset: the Content-Type header first, then
 * a <meta charset> in the first few KB, else UTF-8. Some Japanese government
 * pages (soumu.go.jp) are still Shift_JIS, and res.text() would garble them.
 */
export function decode(bytes: Uint8Array, contentType: string): string {
  // A byte-order mark wins over the header, as it does in browsers.
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return new TextDecoder("utf-8").decode(bytes);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  for (const label of [fromHeader, fromMeta, "utf-8"]) {
    if (!label) continue;
    try {
      return new TextDecoder(label).decode(bytes);
    } catch {
      // unknown label: try the next one
    }
  }
  return new TextDecoder().decode(bytes);
}

export async function fetchText(url: string, timeoutMs = 25000): Promise<Fetched> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/xml,text/plain,*/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const type = res.headers.get("content-type") ?? "";
    if (/pdf/.test(type) || /\.pdf($|\?)/i.test(url)) {
      return { ok: false, status: res.status, text: "", error: "PDF, check by hand" };
    }
    const body = decode(new Uint8Array(await res.arrayBuffer()), type);
    const text = /html|xml/.test(type) || /^\s*</.test(body) ? htmlToText(body) : body;
    return { ok: res.ok, status: res.status, text };
  } catch (e) {
    return { ok: false, status: 0, text: "", error: (e as Error).message };
  }
}

/** Run fn over items with at most n in flight. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}
