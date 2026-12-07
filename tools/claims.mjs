// Builds CLAIMS.md: every number we publish, worked out from files in this repo, with the file or
// command that proves it. Nothing in CLAIMS.md is typed by hand; edit this script or the data instead.
//
// Usage:
//   node tools/claims.mjs           rewrite CLAIMS.md
//   node tools/claims.mjs --check   exit 1 if a check fails or CLAIMS.md is out of date

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { selectGoldenSet, pairsByPage, diffArticle, computeImpact, suggestAnswer, parseCsv, toCsvChunks } from '../core/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); return ok; };

// 1. Golden set from the synthetic Northwind seed.
const seed = JSON.parse(read('seed/northwind.json'));
const { stats, selected } = selectGoldenSet(seed.requests, seed.articles);

// 2. The demo edit and its impact, exactly as the app screen computes it (src/impact.js).
const page = seed.articles.find((a) => a.pageId === seed.demoEdit.pageId);
const ids = new Set(pairsByPage(selected).get(page.pageId) || []);
const pairs = selected.filter((p) => ids.has(p.id));
const diff = diffArticle(page.body, seed.demoEdit.body);
const impact = computeImpact(pairs, diff);
const change = diff.outdatedFacts.map((f) => `${f.raw} -> ${f.replacedBy}`).join(', ');
const outdated = impact.affected.filter((a) => a.status === 'likely_outdated');
const byId = new Map(pairs.map((p) => [p.id, p]));
const fixes = outdated.map((a) => ({ id: a.id, pair: byId.get(a.id), ...suggestAnswer(byId.get(a.id), diff.outdatedFacts) }));
const suggested = fixes.filter((f) => f.suggestion);
const toPerson = fixes.filter((f) => f.needsReview);

// 3. Simple-rule baseline: flag every answer tied to the edited page.
const ruleAlarms = impact.counts.affected;
const ruleFalse = ruleAlarms - impact.counts.outdated;

// 4. The CSV files uploaded to Rovo Evaluations.
const rows = (p) => {
  const [head, ...body] = parseCsv(read(p)).filter((r) => r.some((c) => c !== ''));
  check(head.join(',') === 'prompt,expected_response', `${p}: unexpected header ${head.join(',')}`);
  return body;
};
const before = rows('docs/e2e/eval-input-30-days.csv');
const after = rows('docs/e2e/eval-input-after-apply.csv');
const field = (r, k) => r[k === 'prompt' ? 0 : 1];
const say30 = (t) => /\b30(?:[- ]days?)\b/.test(t);
const say14 = (t) => /\b14(?:[- ]days?)\b/.test(t);
const before30 = before.filter((r) => say30(field(r, 'expected_response')));
const afterMap = new Map(after.map((r) => [field(r, 'prompt'), field(r, 'expected_response')]));
const after14 = after.filter((r) => say14(field(r, 'expected_response')));
const after30 = after.filter((r) => say30(field(r, 'expected_response')));

// The 8 rows that say 30 days are the 8 answers flagged; each suggestion is word for word the row in the after file.
const outdatedQuestions = new Set(outdated.map((a) => byId.get(a.id).question));
check(before.length === impact.counts.affected, `30-day CSV has ${before.length} rows, impact has ${impact.counts.affected}`);
check(before30.length === outdated.length && before30.every((r) => outdatedQuestions.has(field(r, 'prompt'))), 'rows that say 30 days are not the flagged answers');
check(after.length === before.length, 'after-apply CSV has a different number of rows');
const suggestionsMatch = suggested.every((f) => afterMap.get(f.pair.question) === f.suggestion);
check(suggestionsMatch, 'a suggested answer differs from the after-apply CSV');
const personKept = toPerson.every((f) => afterMap.get(f.pair.question) === f.pair.expected);
check(personKept, 'an answer sent to a person was changed in the after-apply CSV');
check(after30.length === toPerson.length, `after-apply CSV still has ${after30.length} rows with 30 days, expected ${toPerson.length}`);
// Whole files, not only the flagged rows: the 30-day file is byte for byte what demo.mjs writes, and every row of the
// after-apply file is the seed pair with the suggestion swapped in (or untouched when there is none).
const retest = selected.filter((p) => impact.affected.some((a) => a.id === p.id));
check(read('docs/e2e/eval-input-30-days.csv') === toCsvChunks(retest)[0], '30-day CSV is not what node tools/demo.mjs writes');
const fixById = new Map(fixes.map((f) => [f.id, f]));
const expectedAfter = new Map(pairs.map((p) => [p.question, fixById.get(p.id)?.suggestion ?? p.expected]));
check(after.every((r) => expectedAfter.get(field(r, 'prompt')) === field(r, 'expected_response')) && new Set(after.map((r) => field(r, 'prompt'))).size === pairs.length,
  'after-apply CSV is not the seed pairs with the suggestions applied');

// 5. Rovo Evaluations runs, read off the screenshots.
const evals = JSON.parse(read('docs/e2e/evals.json')).runs.map((r) => {
  const pct = Number(String(r.shown).replace(/[^\d.]/g, ''));
  const passed = Math.round((pct / 100) * r.conversations);
  const shownAgain = Math.round((passed / r.conversations) * 100);
  check(shownAgain === pct, `${r.run}: ${r.shown} of ${r.conversations} is not a whole number of answers`);
  for (const s of r.screenshots) check(existsSync(join(root, s)), `${r.run}: missing ${s}`);
  if (r.input) check(existsSync(join(root, r.input)), `${r.run}: missing ${r.input}`);
  if (r.failed) {
    check(r.failed.length === r.conversations - passed, `${r.run}: ${r.failed.length} failed questions listed, score says ${r.conversations - passed}`);
    const inFile = new Set(rows(r.input).map((x) => field(x, 'prompt')));
    check(r.failed.every((q) => inFile.has(q)), `${r.run}: a failed question is not in ${r.input}`);
  }
  return { ...r, pct, passed };
});
const run = (id) => evals.find((r) => r.run === id);
// Run #002 (article at 14 days, expected answers still at 30) failed exactly the answers Golden Set flagged.
check(run('#002').failed?.length === outdatedQuestions.size && run('#002').failed.every((q) => outdatedQuestions.has(q)), '#002: failed questions are not the flagged answers');

// 6. Unit tests: test( and it( calls counted in the files; npm test runs them.
const testFiles = readdirSync(join(root, 'test')).filter((n) => n.endsWith('.test.js'));
const testCount = testFiles.reduce((n, f) => n + (read(`test/${f}`).match(/^\s*(?:test|it)\s*\(/gm) || []).length, 0);

const link = (p) => `[${p.split('/').pop()}](${p})`;
const lines = [
  '# Claims and where to check them',
  '',
  'The numbers of the worked example on the Devpost page and in the README (golden set, demo edit, evaluation runs), each with the file or command that backs it.',
  'This file is written by `node tools/claims.mjs` from the seed, the CSV files we uploaded to Rovo Evaluations',
  'and the screenshots of the runs. No number below was typed by hand. `node tools/claims.mjs --check` fails if',
  'any of the cross-checks in section 4 breaks or this file is out of date. Node 18 or later, no npm install.',
  '',
  `All data is synthetic: Northwind Gear is a made-up shop. ${impact.counts.affected} questions is one worked example, not a benchmark.`,
  '',
  '## 1. The golden set',
  '',
  '| Claim | Number | Check |',
  '|---|---|---|',
  `| Resolved requests in the demo shop | ${stats.requests} | \`node tools/demo.mjs\`, first line; \`node seed/verify.mjs\` |`,
  `| Requests rejected by the selection rules | ${stats.rejected} | same line, \`rejected\` |`,
  `| Duplicates folded | ${stats.duplicates} | same line, \`duplicates\` |`,
  `| Pairs in the golden set | ${stats.selected} | same line, \`selected\` |`,
  `| Help center articles | ${seed.articles.length} | ${link('seed/northwind.json')}, \`articles\` |`,
  '',
  '## 2. The demo edit',
  '',
  '| Claim | Number | Check |',
  '|---|---|---|',
  `| Article edited | ${page.title}: ${change} | \`node tools/demo.mjs\` |`,
  `| Golden answers that depend on it | ${impact.counts.affected} | "${impact.counts.affected} golden answers depend on this page" |`,
  `| Flagged as likely outdated | ${impact.counts.outdated} | "${impact.counts.outdated} likely outdated", rows marked \`likely_outdated\` |`,
  `| Left as they are (no outdated fact in them) | ${impact.counts.affected - impact.counts.outdated} | rows marked \`recheck\` |`,
  `| Suggested new answers (Apply ${suggested.length}) | ${suggested.length} | \`suggestAnswer\` in ${link('core/diff.js')} |`,
  `| Sent to a person: the verdict depends on how long ago the item arrived | ${toPerson.length} | ${toPerson.map((f) => `${f.id} ("${f.pair.summary}")`).join(', ')}. Seed ids; on a Jira site the requests get the project's own keys (NS-2 and NS-3 in the video) |`,
  '',
  '## 3. Against a simple rule',
  '',
  'The obvious rule is to flag every answer tied to the edited page.',
  '',
  '| | Alarms | False alarms | Outdated answers caught |',
  '|---|---|---|---|',
  `| Flag everything tied to the page | ${ruleAlarms} | ${ruleFalse} | ${impact.counts.outdated} of ${impact.counts.outdated} |`,
  `| Golden Set | ${impact.counts.outdated} | 0 | ${impact.counts.outdated} of ${impact.counts.outdated} |`,
  '',
  `"Caught" here means the answer still says the old number. Whether those ${impact.counts.outdated} really fail is what run #002 below measured: they did, all ${impact.counts.outdated} and no others.`,
  '',
  '## 4. The CSV files given to Rovo Evaluations',
  '',
  '| File | Rows | What is in it |',
  '|---|---|---|',
  `| ${link('docs/e2e/eval-input-30-days.csv')} | ${before.length} | expected answers for the article at 30 days; ${before30.length} of them say 30 days. Written by \`node tools/demo.mjs\` to \`out/retest-returns-policy.csv\` |`,
  `| ${link('docs/e2e/eval-input-after-apply.csv')} | ${after.length} | after Apply ${suggested.length} (runs #004 and #005, ${run('#004').date}): ${after14.length} rows say 14 days, the ${after30.length} sent to a person still say 30 days |`,
  '',
  'Cross-checks the script runs (all pass, or the script exits with an error):',
  '',
  `- the ${before30.length} rows that say 30 days are exactly the ${impact.counts.outdated} answers flagged in section 2;`,
  `- each of the ${suggested.length} suggestions from \`core/diff.js\` is word for word the row in the after-apply file;`,
  `- the ${toPerson.length} answers sent to a person are unchanged in that file;`,
  '- the 30-day file is byte for byte what `node tools/demo.mjs` writes, and every row of the after-apply file is a seed pair,',
  '  with the suggestion swapped in where there is one, so no row can change without the check failing.',
  '',
  'The 30-day file for 04.11 was generated the same way and not kept separately; the copy here is regenerated from the same seed.',
  '',
  '## 5. Rovo Evaluations runs',
  '',
  'Rovo Studio, agent Northwind Support, Response Accuracy. Studio prints a percentage; the count of passed answers is',
  `worked out from it and the number of conversations in the run. We did not export the results from Studio, so the scores`,
  `are read off the screenshots and written down in ${link('docs/e2e/evals.json')}.`,
  '',
  '| Run | Date | Situation | Shown | Passed | Proof |',
  '|---|---|---|---|---|---|',
  ...evals.map((r) => `| ${r.run} | ${r.date} | ${r.state} | ${r.shown} | ${r.passed} of ${r.conversations} | ${r.screenshots.map(link).join(', ')} |`),
  '',
  `The published headline uses #001, #002 and #005: ${['#001', '#002', '#005'].map((id) => `${run(id).passed} of ${run(id).conversations} (${run(id).pct}%)`).join(', ')}.`,
  `#005 failed ${run('#005').failed.length} questions, visible on the screenshots: ${run('#005').failed.map((q) => `"${q.split('?')[0]}?"`).join(', ')}.`,
  `#002 failed ${run('#002').failed.length} questions, and they are exactly the ${impact.counts.outdated} answers flagged in section 2 (the script checks this): ${run('#002').failed.map((q) => `"${q.split(/[?.]/)[0]}"`).join(', ')}. All 12 rows of the run are on ${link('docs/e2e/17-evals-002-same-8.jpg')}.`,
  `#003 (${run('#003').pct}%) is older than the fix that sends answers to a person, so it is not used in the headline. Why each run failed where it did: ${link('docs/E2E.md')}.`,
  '',
  '## 6. Tests',
  '',
  '| Claim | Number | Check |',
  '|---|---|---|',
  `| Unit tests | ${testCount} | \`test(\` calls in the ${testFiles.length} files in [test/](test/); \`npm ci && npm test\` runs them and prints the same total |`,
  '',
  '## Not checked here',
  '',
  '- That the app gives the same numbers on another site. Other entrants installed it and posted their results;',
  '  those are their claims, linked from the Devpost page, not files in this repo.',
  '- Rovo credits used by the runs. Studio does not show them.',
  '',
];
const text = lines.join('\n');

if (process.argv.includes('--check')) {
  if (!existsSync(join(root, 'CLAIMS.md')) || read('CLAIMS.md') !== text) failures.push('CLAIMS.md is out of date, run node tools/claims.mjs');
  if (failures.length) { console.error('FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  console.log('CLAIMS.md is up to date, all checks pass');
} else {
  if (failures.length) { console.error('FAILED:\n- ' + failures.join('\n- ')); process.exit(1); }
  writeFileSync(join(root, 'CLAIMS.md'), text);
  console.log('CLAIMS.md written');
}
