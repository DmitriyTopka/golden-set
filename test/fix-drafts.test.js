import { readFileSync } from 'node:fs';
import { selectGoldenSet, pairsByPage, diffArticle, computeImpact, suggestAnswer, withSuggestions, toCsv, parseCsv } from '../core/index.js';

// The draft-fixes action must give exactly the file that Rovo Evaluations runs #004 and #005 used.
describe('draft fixes for an article edit', () => {
  const seed = JSON.parse(readFileSync(new URL('../seed/northwind.json', import.meta.url), 'utf8'));
  const { selected } = selectGoldenSet(seed.requests, seed.articles);
  const page = seed.articles.find((a) => a.pageId === seed.demoEdit.pageId);
  const ids = new Set(pairsByPage(selected).get(page.pageId) || []);
  const pairs = selected.filter((p) => ids.has(p.id));
  const diff = diffArticle(page.body, seed.demoEdit.body);
  const byId = new Map(pairs.map((p) => [p.id, p]));
  const affected = computeImpact(pairs, diff).affected.map((a) => {
    const p = byId.get(a.id);
    const fix = a.status === 'likely_outdated' ? suggestAnswer(p, diff.outdatedFacts) : { suggestion: null, needsReview: null };
    return { ...a, question: p.question, expected: p.expected, suggestion: fix.suggestion, needsReview: fix.needsReview };
  });

  test('matches the after-apply file row for row', () => {
    const file = parseCsv(readFileSync(new URL('../docs/e2e/eval-input-after-apply.csv', import.meta.url), 'utf8')).filter((r) => r.some((c) => c));
    const mine = parseCsv(toCsv(withSuggestions(affected))).filter((r) => r.some((c) => c));
    const sort = (rows) => rows.slice(1).map((r) => r.join('\u0001')).sort();
    expect(mine[0]).toEqual(file[0]);
    expect(sort(mine)).toEqual(sort(file));
  });

  test('answers left to a person keep their old text', () => {
    const toPerson = affected.filter((a) => a.needsReview);
    expect(toPerson).toHaveLength(2);
    const rows = withSuggestions(affected);
    for (const a of toPerson) expect(rows.find((r) => r.question === a.question).expected).toBe(a.expected);
  });

  test('changes nothing in the input', () => {
    const copy = JSON.parse(JSON.stringify(affected));
    withSuggestions(affected);
    expect(affected).toEqual(copy);
  });
});
