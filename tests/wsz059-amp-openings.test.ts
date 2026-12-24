// WSZ-059: the ten guides by breaker size open in the words people search with. What the drawing shows, what the table says to buy
// and how far it runs must agree with the engine behind the page; nothing drawn as right may be too small for the breaker, and
// what is crossed out must be; and the pages keep their titles, names and sources in step.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AMP_VOLTS, GUIDE_50, noteFt } from '../src/lib/amp-guide';
import { GUIDE_125, GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090 } from '../src/lib/amp-guides';
import { LINEUPS, REACH, circuitAmps } from '../src/lib/amp-lineup';
import type { LineupId, LineupItem } from '../src/lib/amp-lineup';
import { METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';
import { GUIDE_200 } from '../src/lib/service-guides';
import { SER_CABLES } from '../src/lib/ser-cable';
import { GUIDE_100 } from '../src/lib/subpanel-guide';
import { max240_4D } from '../src/lib/verified/nec-240-4-d';
import { areaCmil } from '../src/lib/verified/awg';
import type { Material, SizeKey } from '../src/lib/verified/awg';
import { table31012 } from '../src/lib/verified/nec-310-12';
import { NM_CABLES } from '../src/lib/verified/nm-cable-southwire';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const GUIDES: { id: LineupId; slug: string; ratings: number[]; name: string }[] = [
  { id: '15', slug: '15', ratings: [15], name: '15 Amp Wire Size' },
  { id: '20', slug: '20', ratings: [20], name: '20 Amp Wire Size' },
  { id: '30', slug: '30', ratings: [30], name: '30 Amp Wire Size' },
  { id: '40', slug: '40', ratings: [40], name: '40 Amp Wire Size' },
  { id: '50', slug: '50', ratings: [50], name: '50 Amp Wire Size' },
  { id: '60', slug: '60', ratings: [60], name: '60 Amp Wire Size' },
  { id: '70-90', slug: '70-80-90', ratings: [70, 80, 90], name: '70, 80 and 90 Amp Wire Size' },
  { id: '100', slug: '100', ratings: [100], name: '100 Amp Wire Size' },
  { id: '125', slug: '125', ratings: [125], name: '125 Amp Wire Size' },
  { id: '200', slug: '200', ratings: [200], name: '200 Amp Service Wire Size' },
];
const route = (slug: string) => `/guides/wire-size-for-${slug}-amp`;
const page = (slug: string) => read(`../src/app${route(slug)}/page.tsx`);
const named = (id: LineupId, name: string): LineupItem => {
  const i = LINEUPS[id].items.find((x) => x.name === name);
  assert.ok(i, `${id}: ${name}`);
  return i;
};

describe('the drawing', () => {
  it('shows nothing as right that is too small, and crosses out only what is', () => {
    for (const g of GUIDES) {
      const least = Math.min(...g.ratings);
      for (const i of LINEUPS[g.id].items) {
        const where = `${g.id} ${i.name}`;
        if (i.thin) assert.ok(i.amps < least, `${where} is crossed out`);
        else if (i.note === 'house service') {
          const s = table31012(least);
          assert.ok(s && (i.metal === 'Cu' ? s.cu : s.alCca) === i.size, `${where}: Table 310.12`);
        } else if (i.note === 'smaller loads') assert.equal(i.size, GUIDE_60.below.size, where);
        else assert.ok(i.amps >= least, `${where} carries ${i.amps} A`);
      }
    }
  });

  it('names the guides’ own answers', () => {
    assert.equal(named('15', '14/2').size, GUIDE_15.cu);
    assert.equal(named('20', '12/2').size, GUIDE_20.cu);
    assert.equal(named('30', '10/2').size, GUIDE_30.cu);
    assert.equal(named('40', '8/3').size, GUIDE_40.nm.cu.size);
    assert.equal(named('50', '6/3').size, GUIDE_50.nm.cu.size);
    assert.equal(named('50', '8 gauge').size, GUIDE_50.c75.cu.size);
    assert.equal(named('60', '4/3').size, GUIDE_60.nm.cu.size);
    assert.equal(named('60', '6 gauge').size, GUIDE_60.c75.cu.size);
    const [r70, r80, r90] = GUIDE_7090.rows;
    assert.equal(named('70-90', '4/3').size, r70.nm.cu.size);
    assert.equal(named('70-90', '2/3').size, r90.nm.cu.size);
    assert.equal(named('70-90', '3 gauge').size, r90.c75.cu.size);
    assert.ok(!NM_CABLES.some((c) => c.size === r80.nm.cu.size), '80 A in Romex takes the larger size, because the list has no 3/3');
    assert.equal(named('100', '3 gauge').size, GUIDE_100.at75.cu.size);
    assert.equal(named('100', '1-1-1-3').size, GUIDE_100.at75.al.size);
    assert.equal(named('100', '4 gauge').size, GUIDE_100.service.cu);
    assert.equal(named('125', '1 gauge').size, GUIDE_125.feeder.cu.size);
    assert.equal(named('125', '2/0-2/0-2/0-1').size, GUIDE_125.feeder.al.size);
    assert.equal(named('200', '2/0').size, GUIDE_200.cu.dwelling);
    assert.equal(named('200', '4/0-4/0-4/0-2/0').size, GUIDE_200.al.dwelling);
    assert.equal(named('200', '250-250-250-3/0').size, GUIDE_200.al.feeder);
  });

  it('Romex goes by the 60 °C column whatever the terminals (334.80), and small wire by 240.4(D)', () => {
    for (const { id } of GUIDES)
      for (const i of LINEUPS[id].items.filter((x) => x.kind === 'cable')) assert.equal(i.amps, circuitAmps(i.size, 'Cu', 60), `${id} ${i.name}`);
    assert.deepEqual(['14', '12', '10', '8', '6', '4', '2'].map((s) => circuitAmps(s as SizeKey, 'Cu', 60)), [15, 20, 30, 40, 55, 70, 95]);
    assert.deepEqual([max240_4D('14', 'Cu')?.max_ocpd_a, max240_4D('12', 'Cu')?.max_ocpd_a, max240_4D('10', 'Cu')?.max_ocpd_a], [15, 20, 30]);
  });

  it('a service in conduit has two hots and a neutral, a subpanel’s wires a ground too, an SER cable a bare one', () => {
    for (const { id } of GUIDES)
      for (const i of LINEUPS[id].items) {
        const last = i.wires[i.wires.length - 1];
        const service = i.kind === 'conduit' && i.note === 'house service';
        assert.equal(i.wires.some((w) => w.tone === 'bare' || w.tone === 'green' || w.tape === 'green'), !service, `${id} ${i.name}`);
        if (i.kind === 'ser') assert.ok(last.tone === 'bare' && i.wires.length === 4);
        if (service) assert.equal(i.wires.length, 3);
      }
  });
});

describe('how far it runs', () => {
  it('every size on the list may go on the breaker, or is the service size', () => {
    for (const g of GUIDES)
      for (const l of REACH[g.id]) {
        assert.ok(g.ratings.includes(l.amps), `${g.id}: ${l.amps}`);
        const s = table31012(l.amps);
        const fits = (size: SizeKey, material: Material) =>
          circuitAmps(size, material, 75) >= l.amps || (s !== null && (material === 'Cu' ? s.cu : s.alCca) === size);
        assert.ok(fits(l.cu, 'Cu'), `${g.id}: ${l.cu} copper`);
        assert.ok(fits(l.al, 'Al'), `${g.id}: ${l.al} aluminum`);
      }
  });

  it('thicker wire runs farther, and 50 amps reach 92, 146 and 229 ft of copper', () => {
    for (const g of GUIDES.filter((x) => x.ratings.length === 1))
      for (const [key, material] of [['cu', 'Cu'], ['al', 'Al']] as const) {
        const sizes = REACH[g.id].map((l) => l[key]);
        const areas = sizes.map((s) => areaCmil(s));
        const feet = sizes.map((s) => noteFt(s, material, g.ratings[0]));
        for (let i = 1; i < sizes.length; i++) assert.ok(areas[i] > areas[i - 1] && feet[i] > feet[i - 1], `${g.id} ${material}`);
      }
    assert.deepEqual(REACH['50'].map((l) => noteFt(l.cu, 'Cu', 50, AMP_VOLTS)), [92, 146, 229]);
    assert.deepEqual(REACH['20'].map((l) => noteFt(l.cu, 'Cu', 20, 120)), [45, 72, 115]);
  });
});

describe('the words', () => {
  it('title, heading, name in the lists: the searched words first', () => {
    for (const g of GUIDES) {
      const src = page(g.slug);
      const r = ROUTES.find((x) => x.path === route(g.slug));
      assert.equal(r?.name, g.name);
      assert.match(src, /<PageTitle main=(\{`\$\{(G\.ratingA|NAMES)\} Amp Wire Size`\}|"(100 Amp|200 Amp Service) Wire Size")/, g.slug);
      assert.match(src, /headline: TITLE,/, g.slug);
      assert.ok(src.includes(`lineup="${g.id}"`), g.slug);
      const shown = src.replace(/\/\/.*$/gm, '').replace(/throw new Error\([^\n]*/g, '');
      assert.ok(!/NM cable/.test(shown), `${g.slug} says Romex, the word people use`);
    }
  });

  it('a page that says Romex or shows SER cable names the maker’s list, and the ban on SE cable underground', () => {
    const cited = (d: string) => METHODOLOGY_SECTIONS.find((s) => s.domain === d)?.citedOn ?? [];
    for (const g of GUIDES) {
      const src = page(g.slug);
      if (/Romex/.test(src)) {
        assert.ok(cited('mfr-southwire-nm').includes(route(g.slug)), g.slug);
        assert.ok(src.includes('Romex® is a brand of Southwire.'), g.slug);
      }
      if (LINEUPS[g.id].items.some((i) => i.kind === 'ser')) {
        assert.ok(cited('mfr-southwire-ser').includes(route(g.slug)), g.slug);
        assert.ok(src.includes("seRef('underground')"), g.slug);
      }
    }
    assert.ok(SER_CABLES.length >= 10);
  });
});
