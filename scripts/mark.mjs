// Draws the wordmark (src/assets/mark.svg) and the favicon (public/favicon.svg)
// as outlines from Source Serif 4 Bold, so neither depends on a web font.
//
// The idea: "AI" is set whole; "timeline" is cut once across the x-height and
// the lower half is slipped sideways, like beds offset along a fault.
//
// Not part of the build. To redraw:
//   npm i --no-save opentype.js @fontsource/source-serif-4
//   node scripts/mark.mjs

import opentype from "opentype.js";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const fontFile = require.resolve("@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff");
const buf = readFileSync(fontFile);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const upm = font.unitsPerEm;
const SIZE = 100;
const xh = (font.tables.os2.sxHeight / upm) * SIZE;
const cap = (font.tables.os2.sCapHeight / upm) * SIZE;

/** Outline paths for `text`; glyphs before the first space are "solid" when split is set. */
function layout(text, split) {
  let x = 0;
  let splitX = null;
  const solid = [];
  const cut = [];
  const glyphs = [...text].map((c) => font.charToGlyph(c));
  glyphs.forEach((g, i) => {
    if (text[i] === " " && splitX === null) splitX = x;
    (split && splitX === null ? solid : cut).push(g.getPath(x, 0, SIZE).toPathData(2));
    x += (g.advanceWidth / upm) * SIZE;
    if (i < glyphs.length - 1) x += (font.getKerningValue(g, glyphs[i + 1]) / upm) * SIZE;
  });
  return { width: x, splitX: splitX ?? 0, solid: solid.join(""), cut: cut.join("") };
}

/**
 * The cut glyphs drawn twice, each clipped to one side of a gap between
 * `from` and `to` (fractions of the x-height above the baseline); the lower
 * part is moved right by `shift`.
 */
function faulted(id, d, x0, width, from, to, shift) {
  const top = -cap - 60;
  const g0 = -to * xh;
  const g1 = -from * xh;
  const band = (k, y0, y1, dx) =>
    `<clipPath id="${id}${k}"><rect x="${x0}" y="${y0.toFixed(2)}" width="${width + 40}" height="${(y1 - y0).toFixed(2)}"/></clipPath>` +
    `<g clip-path="url(#${id}${k})"><path transform="translate(${dx} 0)" d="${d}"/></g>`;
  return band(0, top, g0, 0) + band(1, g1, 60, shift);
}

// Wordmark
const w = layout("AI timeline", true);
const vb = `0 ${(-cap - 2).toFixed(1)} ${(w.width + 4).toFixed(1)} ${(cap + 2).toFixed(1)}`;
writeFileSync(
  new URL("../src/assets/mark.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="AI timeline"><g fill="currentColor"><path d="${w.solid}"/>${faulted("f", w.cut, w.splitX - 2, w.width, 0.4, 0.48, 4)}</g></svg>`,
);

// Favicon: the "t" alone, on the paper colour
const s = layout("t", false);
const side = Math.max(s.width, xh) * 1.5;
const fx = s.width / 2 - side / 2;
const fy = -xh / 2 - side / 2;
writeFileSync(
  new URL("../public/favicon.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fx.toFixed(1)} ${fy.toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}"><rect x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" fill="#e4e8e2"/><g fill="#1d2b2e">${faulted("m", s.cut, -20, s.width, 0.4, 0.5, 5)}</g></svg>`,
);
console.log("wrote src/assets/mark.svg and public/favicon.svg");
