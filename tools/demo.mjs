// Runs the whole core on the Northwind seed and prints what the app screens will show.
// Writes the golden set CSV and the re-test CSV for the demo edit into ./out/.
//
// Usage: node tools/demo.mjs
//        node tools/demo.mjs --edit delivery   (second example: "Delivery times", $75 -> $100)
//
// The same demo runs in a browser: try/index.html (tools/demo-run.js does the work for both).

import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { toCsvChunks } from '../core/index.js';
import { runDemo } from './demo-run.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const seed = JSON.parse(readFileSync(join(root, 'seed/northwind.json'), 'utf8'));

const second = process.argv.includes('--edit') && process.argv[process.argv.indexOf('--edit') + 1] === 'delivery';
const demo = runDemo(seed, second ? 'delivery' : 'returns');
console.log(demo.text);

const out = join(root, 'out');
mkdirSync(out, { recursive: true });
toCsvChunks(demo.selected).forEach((csv, i) => writeFileSync(join(out, `golden-set-${i + 1}.csv`), csv));
writeFileSync(join(out, demo.retestName), toCsvChunks(demo.retest)[0]);
console.log(`\nCSV written to out/: golden-set-*.csv, ${demo.retestName}`);
