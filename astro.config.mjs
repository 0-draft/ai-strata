// @ts-check
import { defineConfig } from "astro/config";

// The Pages workflow passes the real origin and base path; locally the site
// is served at /ai-strata/ like it is on GitHub Pages.
export default defineConfig({
  site: process.env.PAGES_SITE || "https://0-draft.github.io",
  base: process.env.PAGES_BASE || "/ai-strata",
  trailingSlash: "always",
  build: { format: "directory" },
});
