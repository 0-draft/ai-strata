// Every entry as JSON, the same record the site is built from.
import type { APIRoute } from "astro";
import { strata } from "../../lib/data.ts";

export const GET: APIRoute = () => {
  const events = strata().events;
  return new Response(JSON.stringify({ license: "MIT, see LICENSE in github.com/0-draft/ai-timeline", count: events.length, events }, null, 1), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
