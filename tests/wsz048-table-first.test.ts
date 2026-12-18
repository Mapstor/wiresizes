// WSZ-048 (D-47): on phones the AWG chart and Table 310.16 open with their main table after the answer, then the
// drawing, then the page list. The move is CSS only (order inside one flex column, wrappers display: contents below
// 768 px), so the HTML keeps its reading order and every width from 768 px is unchanged.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const PAGES = ['src/app/guides/awg-wire-size-chart/page.tsx', 'src/app/guides/nec-table-310-16/page.tsx'];

describe('the two reference pages put their table first on phones', () => {
  for (const page of PAGES) {
    it(`${page}: every part carries its role, and the HTML order is unchanged`, () => {
      const src = read(page);
      const at = (needle: string) => {
        const i = src.indexOf(needle);
        assert.ok(i > 0, `${page}: ${needle}`);
        return i;
      };
      const article = at('className="table-first container pb-16"');
      const head = at('tf-head');
      const lead = at('tf-lead');
      const figure = at('tf-figure');
      const body = at('<LookGuideBody tableFirst');
      const toc = at('tf-toc');
      const main = at('className="tf-main space-y-4"');
      // reading order in the HTML: the answer, the drawing, the page list, then the table
      assert.ok(article < head && head < lead && lead < figure && figure < body && body < toc && toc < main, page);
      assert.equal(src.match(/tf-main/g)?.length, 1, 'one main table section');
      // the hero grid is the only other wrapper that steps aside
      assert.equal(src.match(/className="tf-contents /g)?.length, 1);
    });
  }

  it('no other page uses table-first', () => {
    const users = filesUnder(join(repoRoot, 'src'))
      .filter((f) => /\.tsx?$/.test(f) && /className="table-first /.test(readFileSync(f, 'utf8')))
      .map((f) => relative(repoRoot, f))
      .sort();
    assert.deepEqual(users, [...PAGES].sort());
  });

  it('LookGuideBody lets its grid and content column step aside only when asked', () => {
    const src = read('src/components/layout/LookGuideBody.tsx');
    assert.match(src, /tableFirst = false/);
    assert.equal(src.match(/tableFirst && 'tf-contents'/g)?.length, 2);
  });

  it('Figure and OnThisPage pass a class through', () => {
    assert.match(read('src/components/content/Figure.tsx'), /<figure className=\{clsx\('space-y-3', className\)\}>/);
    assert.match(read('src/components/look/OnThisPage.tsx'), /className=\{clsx\('grid gap-3 border-t-2 border-ink pt-3 sm:grid-cols-\[150px_minmax\(0,1fr\)\] sm:gap-4', className\)\}/);
  });
});

describe('the styles move it below 768 px only', () => {
  const css = read('src/app/globals.css');
  const start = css.indexOf('/* Table first on phones (WSZ-048');
  const block = css.slice(start, css.indexOf('/* Print styles */'));

  it('the block is one max-width 767 px media query', () => {
    assert.ok(start > 0);
    const media = block.match(/@media[^{]+\{/g);
    assert.deepEqual(media, ['@media (max-width: 767px) {']);
  });

  it('wrappers step aside and the parts take their order', () => {
    assert.match(block, /\.table-first \{\s*display: flex;\s*flex-direction: column;/);
    assert.match(block, /\.table-first \.tf-contents \{\s*display: contents;/);
    const order = (sel: string) => {
      const m = block.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{\\s*order: (\\d)`));
      assert.ok(m, sel);
      return Number(m[1]);
    };
    const head = order('.table-first .tf-head');
    const lead = order('.table-first .tf-lead');
    const main = order('.table-first .tf-contents > .tf-main');
    const figure = order('.table-first .tf-figure');
    const toc = order('.table-first .tf-contents > .tf-toc');
    assert.ok(head < lead && lead < main && main < figure && figure < toc, 'header, answer, table, drawing, page list');
    // everything else (the other sections, the guides column) keeps its HTML order after them
    assert.match(block, /\.table-first > \*,\s*\.table-first \.tf-contents > \* \{\s*order: 5;\s*min-width: 0;/);
    // the specific rules come after the general one, which has the same weight
    assert.ok(block.indexOf('.tf-head {') > block.indexOf('.table-first > *,'));
  });
});
