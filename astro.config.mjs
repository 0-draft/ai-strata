// @ts-check
import { defineConfig } from "astro/config";

// The Pages workflow passes the real origin and base path; locally the site
// is served at /ai-timeline/ like it is on GitHub Pages.
export default defineConfig({
  site: process.env.PAGES_SITE || "https://0-draft.github.io",
  base: process.env.PAGES_BASE || "/ai-timeline",
  trailingSlash: "always",
  build: { format: "directory" },
});
