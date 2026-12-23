// WSZ-054 (D-58): the chart pictures. The drawn files match what src/lib/chart-pictures.ts describes today, the numbers in
// them are the tables' own, and each picture is fit for image search: a plain name, full alt text, a size and a weight.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { pictureHash, shortHash } from '../scripts/lib/picture-hash.mjs';
import manifest from '../src/data/chart-pictures.json';
import { CHART_PICTURES, chartPicture, pagePicture, pictureDrawing, pictureSources, pictureValues } from '../src/lib/chart-pictures';
import { imageSchema, pageDrawing, pictureUrls, shareImages } from '../src/lib/page-picture';
import { ROUTES } from '../src/lib/routes';

interface Entry {
  route: string;
  width: number;
  height: number;
  hash: string;
  file: string;
  values: string[];
  drawing?: { name: string; width: number; height: number; alt: string; file: string };
}
const FILES = manifest as unknown as Record<string, Entry>;
const file = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const pngSize = (b: Buffer) => [b.readUInt32BE(16), b.readUInt32BE(20)];
const text = (c: unknown) => (c === null ? null : typeof c === 'string' ? c : (c as { t: string }).t);
const row = (id: string, table: number, first: string) => {
  const r = chartPicture(id).tables[table].rows.find((x) => text(x[0])?.replace(/\u00a0/g, ' ') === first);
  assert.ok(r, `${id}: no row ${first}`);
  return r.map((c) => text(c)?.replace(/\u00a0/g, ' ') ?? null);
};

test('every picture is drawn from what the module describes today (else: npm run charts)', () => {
  assert.deepEqual(Object.keys(FILES), CHART_PICTURES.map((p) => p.id));
  for (const p of CHART_PICTURES) {
    const m = FILES[p.id];
    assert.equal(m.hash, pictureHash(p, pictureSources(p)), `${p.id}: the drawing is out of date`);
    assert.equal(m.route, p.route);
    assert.deepEqual(m.values, pictureValues(p));
    const png = file(`public/charts/${p.id}.png`);
    assert.equal(shortHash(png), m.file, `${p.id}: the file is not the one the script drew`);
    assert.deepEqual(pngSize(png), [1600, 1200]);
    assert.ok(png.length < 180_000, `${p.id}: ${png.length} bytes`);
  }
  assert.deepEqual(readdirSync(new URL('../public/charts', import.meta.url)).sort(), CHART_PICTURES.map((p) => `${p.id}.png`).sort());
});

test('each page has one drawing without words, 1200 × 630, named after the page', () => {
  const names: string[] = [];
  for (const p of CHART_PICTURES) {
    const d = pagePicture(p.route) === p ? pictureDrawing(p) : null;
    const m = FILES[p.id].drawing;
    assert.equal(Boolean(m), Boolean(d), p.id);
    if (!m || !d) continue;
    names.push(`${m.name}.png`);
    assert.equal(m.name, p.route.split('/').pop());
    assert.equal(m.alt, d.alt);
    const png = file(`public/drawings/${m.name}.png`);
    assert.equal(shortHash(png), m.file);
    assert.deepEqual(pngSize(png), [1200, 630]);
  }
  assert.equal(names.length, 25);
  assert.deepEqual(readdirSync(new URL('../public/drawings', import.meta.url)).sort(), names.sort());
  assert.deepEqual(pngSize(file('src/assets/site-card.png')), [1200, 630]);
  // copper, aluminum and the ground wire of the 50 A guide, in words
  assert.equal(pageDrawing('/guides/wire-size-for-50-amp')?.alt, 'The cut ends of a 6 AWG copper wire, a 4 AWG aluminum wire and a 10 AWG copper ground wire, drawn to one scale');
});

test('names, pages and alt texts are fit for image search', () => {
  for (const p of CHART_PICTURES) {
    assert.match(p.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.match(p.id, /chart|cheat-sheet/);
    assert.ok(ROUTES.some((r) => r.path === p.route), `${p.id}: ${p.route} is not live`);
    assert.ok(p.alt.length >= 60 && p.alt.length <= 260, `${p.id}: alt text of ${p.alt.length} characters`);
    assert.doesNotMatch(p.alt, /image of|picture of|chart picture/i);
    assert.ok(p.domains.length > 0 && pictureSources(p).length > 20);
    for (const t of p.tables) for (const r of t.rows) assert.equal(r.length, t.columns.length, `${p.id}: a row with the wrong number of cells`);
  }
});

test('the numbers in the pictures are the tables’ own', () => {
  // [picture, table, row] against values read from the sources, one per picture family
  assert.deepEqual(row('awg-wire-size-chart', 0, '10'), ['10', '0.1019', '2.588', '5.26', '30', '35', '40', '0.9988']);
  assert.deepEqual(row('wire-ampacity-chart-nec-table-310-16', 0, '4/0'), ['4/0', '195', '230', '260', '150', '180', '205']);
  assert.deepEqual(row('breaker-wire-size-chart', 0, '100 A'), ['100 A', '1', '3', '1/0', '1', '8', '6']);
  assert.deepEqual(row('ground-wire-size-chart-nec-table-250-122', 0, '200 A'), ['200 A', '6', '4']);
  assert.deepEqual(row('conduit-fill-chart', 0, '12'), ['12', '9', '16', '26', '45', '61', '101']);
  assert.deepEqual(row('conduit-fill-chart', 1, '12'), ['12', '8', '15', '25', '43', '59', '99']);
  assert.deepEqual(row('conduit-size-chart', 0, '6'), ['6', '1/2', '3/4', '3/4', '1', '1', '1-1/4']);
  assert.deepEqual(row('conduit-size-chart', 1, '3/0'), ['3/0', '1-1/2', '1-1/2', '2', '2', '2-1/2', '3']);
  assert.deepEqual(row('burial-depth-chart', 0, 'Lawn or other open ground'), ['Lawn or other open ground', '24', '6', '18', '12', '6']);
  assert.deepEqual(row('wire-color-code-chart', 0, 'Orange'), ['Orange', 'Hot. The high leg of a 120/240 V delta. Phase B at 277/480 V.', 'Custom; high leg 110.15']);
  assert.deepEqual(row('3-phase-wire-color-code-chart', 0, '277/480 V'), ['277/480 V', 'brown', 'orange', 'yellow', 'gray']);
  assert.deepEqual(row('3-phase-wire-color-code-chart', 1, 'San Francisco'), ['San Francisco', 'black, red, blue', 'brown, orange, yellow', 'purple']);
  assert.deepEqual(row('romex-color-code-chart', 0, '12 AWG'), ['12 AWG', '12/2 yellow', '12/3 purple', '20 A']);
  assert.deepEqual(row('motor-full-load-amps-chart', 0, '10'), ['10', '32.2', '30.8', '28', '14', '11']);
  assert.deepEqual(row('service-wire-size-chart-nec-table-310-12', 0, '200 A'), ['200 A', '2/0', '1-1/2', '4/0', '1-1/2', '4']);
  assert.deepEqual(row('ser-cable-size-chart', 0, '2-2-2-4'), ['2-2-2-4', '75', '90', '90 A', '100 A']);
  assert.deepEqual(row('kva-to-amps-chart', 0, '75'), ['75', '312.5', '208.2', '180.4', '90.21', '72.17']);
  assert.deepEqual(row('kw-to-amps-chart', 0, '7.2'), ['7.2', '60.0', '34.6', '30.0', '20.0', '8.7']);
  assert.deepEqual(row('12-volt-wire-size-chart', 0, '10 A'), ['10 A', '14', '10', '8', '8', '6', '6', '4', '4']);
  assert.deepEqual(row('voltage-drop-chart', 0, '12'), ['12', '60', '45', null, null, null, null, null]);
  assert.deepEqual(row('voltage-drop-chart', 1, '2/0'), ['2/0', '2,208', '1,656', '1,104', '828', '662', '552', '331']);
  assert.deepEqual(row('landscape-lighting-wire-size-chart', 0, '100 W'), ['100 W', '14', '12', '10', '10', '8', '8', null, null]);
  assert.deepEqual(row('ev-charger-wire-size-chart', 0, '48 A'), ['48 A', '11.5', '60 A', '4', '6', '10']);
  assert.deepEqual(row('50-amp-wire-size-chart', 0, 'Ground wire'), ['Ground wire', '10 AWG', '8 AWG']);
  assert.deepEqual(row('200-amp-wire-size-chart', 0, 'Other 200 A feeder'), ['Other 200 A feeder', '3/0 AWG', '250 kcmil']);
  // the ladders: copper beside aluminum, each side its own sizes
  assert.deepEqual(row('50-amp-wire-size-chart', 1, '8 AWG'), ['8 AWG', '40', '50', '6 AWG', '40', '50']);
  assert.deepEqual(row('100-amp-wire-size-chart', 1, '1 AWG'), ['1 AWG', '110', '130', '2/0 AWG', '115', '135']);
  assert.deepEqual(row('30-amp-wire-size-chart', 1, '10 AWG'), ['10 AWG', '30', '35', '30', '8 AWG', '35', '40', null]);
  const box = chartPicture('box-fill-chart-nec-314-16').tables[0].rows.map((r) => r.map(text));
  assert.ok(box.some((r) => r[2] === '30.3' && r[6] === '13'), 'a 4 × 2-1/8 in square box holds thirteen 12 AWG wires');
  assert.deepEqual(row('electrical-code-cheat-sheet', 0, '53, 31, 40 %'), ['53, 31, 40 %', 'Conduit fill for one, two and more than two wires', 'Ch. 9, Table 1']);
  assert.deepEqual(row('electrical-code-cheat-sheet', 0, '3, 3½, 4 ft'), ['3, 3½, 4 ft', 'Space before a panel that faces nothing, grounded parts or live parts; up to 150 V to ground always 3 ft', '110.26(A)(1)']);
  assert.deepEqual(row('wire-resistance-chart', 0, '2/0'), ['2/0', '0.07793', '0.09477', '0.1277', '0.1560']);
});

test('the marked figures are the first in their column that reach the rating', () => {
  type Marked = { t: string; mark?: boolean };
  for (const a of [40, 50, 60, 100, 125, 200]) {
    const t = chartPicture(`${a}-amp-wire-size-chart`).tables[1];
    let marks = 0;
    t.columns.forEach((c, i) => {
      if (!/°C/.test(c.label)) return;
      const cells = t.rows.map((r) => r[i]).filter((x) => x !== '' && x !== null) as (string | Marked)[];
      const amps = cells.map((x) => Number(typeof x === 'string' ? x : x.t));
      const first = amps.findIndex((v) => v >= a);
      cells.forEach((x, k) => assert.equal(typeof x === 'object', k === first, `${a} A, ${c.label}, row ${k}`));
      marks++;
    });
    assert.equal(marks, a > 100 ? 2 : 4);
  }
  // 15, 20 and 30 A mark the wire itself, which 240.4(D) lets sit on the breaker
  for (const [a, cu, al] of [[15, '14', '12'], [20, '12', '10'], [30, '10', '8']] as const) {
    const marked = chartPicture(`${a}-amp-wire-size-chart`).tables[1].rows.flat().filter((x): x is Marked & { mark: true } => typeof x === 'object' && x !== null && 'mark' in x);
    assert.deepEqual(marked.map((x) => x.t.replace(/\s/g, ' ')), [`${cu} AWG`, `${al} AWG`]);
  }
});

test('pages, sharing tags, structured data and the sitemap name the drawn files', () => {
  const route = '/guides/wire-size-for-200-amp';
  const url = `https://wiresizes.com${route}`;
  assert.deepEqual(pictureUrls(route), ['https://wiresizes.com/charts/200-amp-wire-size-chart.png']);
  assert.equal(pictureUrls('/calculators/service-entrance-calculator').length, 2);
  const [share] = shareImages(route) as { url: string }[];
  assert.equal(share.url, '/drawings/wire-size-for-200-amp.png');
  const s = imageSchema(url);
  assert.equal(s.image?.url, 'https://wiresizes.com/drawings/wire-size-for-200-amp.png');
  assert.deepEqual(s.page, { '@type': 'WebPage', '@id': url, primaryImageOfPage: { '@id': s.image?.['@id'] } });
  assert.deepEqual(s.charts.map((c) => c.contentUrl), pictureUrls(route));
  // a page without pictures keeps the site's card and gets no image entries
  assert.deepEqual(shareImages('/guides/power-factor'), ['/opengraph-image']);
  const none = imageSchema('https://wiresizes.com/guides/power-factor');
  assert.deepEqual([none.image, none.charts, none.page], [null, [], { '@type': 'WebPage', '@id': 'https://wiresizes.com/guides/power-factor' }]);
  // a page whose panel holds a table or a formula has a chart picture but no drawing
  assert.equal(pageDrawing('/calculators/kva-to-amps-calculator'), null);
  assert.deepEqual(shareImages('/calculators/kva-to-amps-calculator'), ['/opengraph-image']);
});
