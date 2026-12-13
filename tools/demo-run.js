// The demo itself, with no file system: tools/demo.mjs prints it, try/index.html shows it in a browser.
// Both get the same text, and test/demo-run.test.js checks that byte for byte.

import { selectGoldenSet, pairsByPage, diffArticle, computeImpact } from '../core/index.js';

export const EDITS = {
  // The edit from the video: Returns policy, 30 -> 14 days.
  returns: (seed) => {
    const page = seed.articles.find((a) => a.pageId === seed.demoEdit.pageId);
    return { page, newBody: seed.demoEdit.body, retestName: 'retest-returns-policy.csv' };
  },
  // A second edit on another page, so you can see the result is not tuned to one example.
  delivery: (seed) => {
    const page = seed.articles.find((a) => a.title === 'Delivery times');
    return { page, newBody: page.body.replace('Orders over $75 ship free.', 'Orders over $100 ship free.'), retestName: 'retest-delivery-times.csv' };
  },
};

export function runDemo(seed, edit = 'returns') {
  const result = selectGoldenSet(seed.requests, seed.articles);
  const { page, newBody, retestName } = EDITS[edit](seed);
  const ids = new Set(pairsByPage(result.selected).get(page.pageId) || []);
  const pairs = result.selected.filter((p) => ids.has(p.id));
  const diff = diffArticle(page.body, newBody);
  const impact = computeImpact(pairs, diff);

  const lines = [
    `Selection: ${JSON.stringify(result.stats)}`,
    '',
    `Edit of "${page.title}": ${diff.outdatedFacts.map((f) => `${f.raw} -> ${f.replacedBy}`).join(', ')}`,
    `${impact.counts.affected} golden answers depend on this page, ${impact.counts.outdated} likely outdated`,
    ...impact.affected.map((a) => `  ${a.id}  ${a.status.padEnd(16)} ${a.reasons.join('; ')}`),
  ];
  const retest = result.selected.filter((p) => impact.affected.some((a) => a.id === p.id));
  return { text: lines.join('\n'), selected: result.selected, retest, retestName, impact };
}
