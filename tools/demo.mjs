// Runs the whole core on the Northwind seed and prints what the app screens will show.
// Writes the golden set CSV and the re-test CSV for the demo edit into ./out/.
//
// Usage: node tools/demo.mjs
//        node tools/demo.mjs --edit delivery   (second example: "Delivery times", $75 -> $100)

import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { selectGoldenSet, pairsByPage, diffArticle, computeImpact, toCsvChunks } from '../core/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const seed = JSON.parse(readFileSync(join(root, 'seed/northwind.json'), 'utf8'));

const result = selectGoldenSet(seed.requests, seed.articles);
console.log('Selection:', JSON.stringify(result.stats));

// The default edit is the one from the video (Returns policy, 30 -> 14 days).
// --edit delivery runs a second edit on another page, so you can see the result is not tuned to one example.
const second = process.argv.includes('--edit') && process.argv[process.argv.indexOf('--edit') + 1] === 'delivery';
const page = second
  ? seed.articles.find((a) => a.title === 'Delivery times')
  : seed.articles.find((a) => a.pageId === seed.demoEdit.pageId);
const newBody = second ? page.body.replace('Orders over $75 ship free.', 'Orders over $100 ship free.') : seed.demoEdit.body;
const ids = new Set(pairsByPage(result.selected).get(page.pageId) || []);
const pairs = result.selected.filter((p) => ids.has(p.id));
const diff = diffArticle(page.body, newBody);
const impact = computeImpact(pairs, diff);

console.log(`\nEdit of "${page.title}": ${diff.outdatedFacts.map((f) => `${f.raw} -> ${f.replacedBy}`).join(', ')}`);
console.log(`${impact.counts.affected} golden answers depend on this page, ${impact.counts.outdated} likely outdated`);
for (const a of impact.affected) console.log(`  ${a.id}  ${a.status.padEnd(16)} ${a.reasons.join('; ')}`);

const out = join(root, 'out');
mkdirSync(out, { recursive: true });
toCsvChunks(result.selected).forEach((csv, i) => writeFileSync(join(out, `golden-set-${i + 1}.csv`), csv));
const retest = result.selected.filter((p) => impact.affected.some((a) => a.id === p.id));
const retestName = second ? 'retest-delivery-times.csv' : 'retest-returns-policy.csv';
writeFileSync(join(out, retestName), toCsvChunks(retest)[0]);
console.log(`\nCSV written to out/: golden-set-*.csv, ${retestName}`);
