// Fails when anything under data/ breaks the schema in src/lib/data.ts.
import { load } from "../src/lib/data.ts";

const { data, problems } = load();
if (problems.length) {
  console.error(`data/ has ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
const unverified = data.events.filter((e) => e.evidence === null).length;
console.log(
  `ok: ${data.events.length} events (${unverified} without a quote), ${data.series.length} series, ` +
    `${data.matrix.cells.length} matrix cells, ${data.notes.length} notes`,
);
