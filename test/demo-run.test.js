import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { runDemo } from '../tools/demo-run.js';

const seed = JSON.parse(readFileSync(new URL('../seed/northwind.json', import.meta.url), 'utf8'));
const demo = (args) => spawnSync(process.execPath, ['tools/demo.mjs', ...args], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).stdout;

describe('browser page and command give the same text', () => {
  const same = (edit, args, csvName) => {
    const { text } = runDemo(seed, edit);
    expect(demo(args)).toBe(`${text}\n\nCSV written to out/: golden-set-*.csv, ${csvName}\n`);
  };
  test('returns edit', () => same('returns', [], 'retest-returns-policy.csv'));
  test('delivery edit', () => same('delivery', ['--edit', 'delivery'], 'retest-delivery-times.csv'));

  test('the page shows runDemo text as is', () => {
    const html = readFileSync(new URL('../try/index.html', import.meta.url), 'utf8');
    expect(html).toContain("import { runDemo } from '../tools/demo-run.js';");
    expect(html).toContain('out.textContent = current.text;');
  });

  test('numbers on the page', () => {
    expect(runDemo(seed, 'returns').impact.counts).toEqual({ affected: 12, outdated: 8, recheck: 4 });
    expect(runDemo(seed, 'delivery').impact.counts).toEqual({ affected: 8, outdated: 2, recheck: 6 });
  });
});
