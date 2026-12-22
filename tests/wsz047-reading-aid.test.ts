// WSZ-047 (D-46): reading aids found by the first Microsoft Clarity read. Every reference table opts in through
// DataTable; the styles tint the row and column under a mouse and keep a clicked or tapped row marked; one client
// component holds the listeners for the whole site; a tapped chart mark keeps its value showing; the AWG chart's
// spiral leads to the chart's rows, the homepage spiral stays a drawing.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

describe('reference tables opt in to the reading aids', () => {
  // since WSZ-050 a table can leave the aids out; only the two charts whose cells are picked and shaded themselves do
  it('DataTable puts data-aid on its table unless aid is false, and only the two picking charts say so', () => {
    const src = read('src/components/content/DataTable.tsx');
    assert.match(src, /\baid = true\b/);
    const open = src.indexOf('<table\n');
    assert.ok(open > 0, 'the JSX table element');
    const table = src.slice(open, src.indexOf('className=', open));
    assert.match(table, /data-aid=\{aid \? '' : undefined\}/);
    const off = readdirSync(join(repoRoot, 'src'), { recursive: true })
      .map(String)
      .filter((f) => f.endsWith('.tsx') && read(`src/${f}`).includes('aid={false}'));
    assert.deepEqual(off, ['components/calculators/ConduitFillChart.tsx', 'components/calculators/VoltageDropChart.tsx']);
  });

  it('the styles tint under a mouse only, mark rows everywhere and stay opaque', () => {
    const css = read('src/app/globals.css');
    const start = css.indexOf('/* Reading aids (WSZ-047');
    assert.ok(start > 0, 'reading-aid block present');
    const block = css.slice(start, css.indexOf('/* Print styles */'));
    const hoverBlock = block.slice(block.indexOf('@media (hover: hover) and (pointer: fine)'), block.indexOf('table[data-aid] > tbody > tr[data-marked] > *'));
    assert.match(hoverBlock, /table\[data-aid\] > tbody > tr:hover > \*/);
    for (let n = 2; n <= 10; n++) {
      assert.ok(hoverBlock.includes(`:nth-child(${n}):hover) > tbody > tr:not(:hover):not([data-marked]) > :nth-child(${n})`), `column ${n}`);
    }
    assert.match(block, /table\[data-aid\] > tbody > tr\[data-marked\] > \* \{\s*background-color: #f5e3d3;/);
    // the marked rule comes after the hover rule of equal weight, so a marked row stays marked under the pointer
    assert.ok(block.indexOf('tr[data-marked] > * {') > block.indexOf('tr:hover > * {'));
    // every tint is an opaque hex color (the fixed first column must keep covering the cells under it)
    for (const m of block.matchAll(/background-color: ([^;]+);/g)) assert.match(m[1], /^#[0-9a-f]{6}$/, m[1]);
    // iOS Safari sends a tap to a document listener only from an element with a pointer cursor
    const touch = block.slice(block.indexOf('@media (hover: none)'));
    assert.match(touch, /table\[data-aid\] > tbody > tr,\s*\.viz-mark \{\s*cursor: pointer;/);
    assert.match(css, /\.viz-mark:hover \.viz-tip,\s*\.viz-mark\.is-on \.viz-tip \{\s*opacity: 1;/);
  });
});

describe('one listener set for the site', () => {
  it('the root layout mounts ReadingAid once', () => {
    const layout = read('src/app/layout.tsx');
    assert.equal(layout.match(/<ReadingAid \/>/g)?.length, 1);
    assert.match(layout, /import \{ ReadingAid \} from '@\/components\/look\/ReadingAid';/);
  });

  it('ReadingAid is a client component that cleans up its listeners', () => {
    const src = read('src/components/look/ReadingAid.tsx');
    assert.ok(src.startsWith("'use client';"));
    for (const type of ['pointerdown', 'click', 'keydown']) {
      assert.ok(src.includes(`document.addEventListener('${type}'`), `adds ${type}`);
      assert.ok(src.includes(`document.removeEventListener('${type}'`), `removes ${type}`);
    }
    assert.match(src, /const ROW_SELECTOR = 'table\[data-aid\] > tbody > tr';/);
    assert.match(src, /if \(lastPointer === 'mouse'\) return;/, 'a mouse keeps the hover behavior on chart marks');
    assert.match(src, /selection\.toString\(\)\.trim\(\) !== ''\) return;/, 'a text selection is left alone');
    assert.match(src, /prefers-reduced-motion: reduce/);
    assert.match(src, /e\.key !== 'Escape'/);
    // it renders nothing, so the server HTML of every page is unchanged
    assert.match(src, /return null;\n\}/);
  });
});

describe('the AWG spiral leads to the chart', () => {
  it('every disc carries its gauge, and only the AWG chart links them', () => {
    const spiral = read('src/components/look/CopperSpiral.tsx');
    assert.match(spiral, /className="spiral-disc" data-disc=\{d\.key\}/);
    assert.match(spiral, /data-spiral-linked=\{linked \? '' : undefined\}/);
    assert.match(read('src/app/guides/awg-wire-size-chart/page.tsx'), /<CopperSpiral linked \/>/);
    assert.match(read('src/app/page.tsx'), /<CopperSpiral \/>/);
  });

  it('the disc finds its row by the size label the chart already prints', () => {
    const src = read('src/components/look/ReadingAid.tsx');
    assert.ok(src.includes('#awg-table > tbody > tr > th [data-size="${CSS.escape(key)}"]'));
    const page = read('src/app/guides/awg-wire-size-chart/page.tsx');
    assert.match(page, /<DataTable\s+id="awg-table"/);
    assert.match(page, /<th scope="row" className=\{RSTICKY_TD\}>\s*<span data-size=\{key\}>/);
  });
});
