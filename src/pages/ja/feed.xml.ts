import type { APIRoute } from "astro";
import { atom } from "../../lib/feed.ts";

export const GET: APIRoute = ({ site }) => atom("ja", site ?? new URL("https://0-draft.github.io"));
