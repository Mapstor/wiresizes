// WSZ-056: the conduit fill chart and burial depth guides, and the conduit fill calculator for wires of different sizes. The wire
// areas worked back from Annex C must give every count again; a pull adds up as Chapter 9's notes say; the depths are Table
// 300.5(A)'s; links from before the list of wires still open the same pull; and the pages are in every list they belong to.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import {
  INSULATED_ALIKE,
  areaFromCount,
  countFor,
  countsBehind,
  diameterOf,
  fillArea,
  fillPercent,
  insideDiameter,
  insulationAdds,
  shownPercent,
  tableArea,
  tableFill,
  wireArea,
  wireDiameter,
} from '../src/lib/calculations/fill-areas';
import { MIXED_RACEWAYS, PULL_KINDS, isPullError, pullSize, pullSizes } from '../src/lib/calculations/pull-size';
import type { PullResult, PullWires } from '../src/lib/calculations/pull-size';
import { annexCCount, conduitFill, isConduitFillError } from '../src/lib/calculations/conduit-fill';
import { digDepth, runCover, tapeInches } from '../src/lib/calculations/burial-depth';
import type { RunCircuit, RunMethod, RunPlace } from '../src/lib/calculations/burial-depth';
import { COVER_TABLE, RUN_PLACES, TRENCH_ROWS } from '../src/lib/burial-page';
import { SCENES, runPath } from '../src/lib/burial-scene';
import { CHART_START, WORKING, carrying, chartCell } from '../src/lib/conduit-chart-page';
import { DEFAULTS, errorsOf, inputsFromQuery, queryOf } from '../src/lib/conduit-fill-link';
import { CABLES, FEEDERS, FOUR_COSTS, MIX, SIX, SIZE_CHART, SIZE_COUNTS, TWO_CABLES } from '../src/lib/conduit-fill-page';
import { pile } from '../src/components/look/pile';
import { CITED_PAGE_NAMES, METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';
import { feederConduit } from '../src/lib/service-conduit';
import { conduitDiameters } from '../src/lib/verified/conduit-dimensions';
import { CONDUCTOR_TYPES, RACEWAYS, TRADE_SIZES, annexCRows, racewayTradeIndexes } from '../src/lib/verified/nec-annex-c';
import { TABLE_4_RACEWAYS, emtInsideDiameter, table4Area } from '../src/lib/verified/nec-ch9-table4';
import { RENUMBERED, SAME_AMPACITIES } from '../src/lib/verified/nec-2017-table';
import { buryCover } from '../src/lib/verified/nec-300-5';
import { POOL_UNDERGROUND } from '../src/lib/verified/nec-680-11';
import { NM_CABLES, NM_DOMAIN } from '../src/lib/verified/nm-cable-southwire';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const registry = parseCsv(read('../research/data-sources.csv')) as Record<string, string>[];
const pageMap = parseCsv(read('../research/page-map.csv')) as Record<string, string>[];
const thhn = (n: number, size: string): PullWires => ({ n, type: 'thhn', size });
const pull = (raceway: string, wires: PullWires[]): PullResult => {
  const r = pullSize({ raceway, wires });
  if (isPullError(r)) assert.fail(`${raceway} ${JSON.stringify(wires)}: ${r.error}`);
  return r;
};
const answer = (raceway: string, wires: PullWires[]) => {
  const { smallest } = pull(raceway, wires);
  return smallest && `${smallest.trade.trade} ${smallest.percent === null ? '' : shownPercent(smallest.percent)}`.trim();
};

const CHART = '/guides/conduit-fill-chart';
const BURIAL = '/guides/conduit-burial-depth';
const CALCULATOR = '/calculators/conduit-fill-calculator';

describe('the wire areas behind Annex C', () => {
  it('one area per wire gives every count of the five raceways of Table 4 again', () => {
    let cells = 0;
    for (const id of TABLE_4_RACEWAYS) {
      for (const t of CONDUCTOR_TYPES) {
        for (const row of annexCRows(id, t.id, false)) {
          const area = wireArea(t.id, row.size);
          if (!area) assert.fail(`${t.id} ${row.size}: no area`);
          const middle = (area.lo + area.hi) / 2;
          row.counts.forEach((n, k) => {
            const fill = table4Area(id, TRADE_SIZES[k].trade);
            if (n === null || fill === null) return;
            cells++;
            // the printed area carries three decimals: some value it can stand for gives the count
            const counts = [countFor((fill - 0.0005) / middle), countFor(fill / middle), countFor((fill + 0.0005) / middle)];
            assert.ok(Math.min(...counts) <= n && n <= Math.max(...counts), `${id} ${TRADE_SIZES[k].trade} ${t.id} ${row.size}: ${n} against ${counts}`);
          });
        }
      }
    }
    assert.equal(countsBehind(), 7504);
    assert.ok(cells >= countsBehind(), 'rows two types share are counted once in the total');
  });

  it('one insulation thickness fits every size of a group, and the diameter it gives stays in the range of the counts', () => {
    const EXPECT: Record<string, (number | null)[]> = { thhn: [0.114, 0.136, 0.158, null], xhhw: [0.11, 0.13, 0.16, 0.192], thw: [0.16, 0.19, 0.22, 0.254] };
    for (const [type, adds] of Object.entries(EXPECT)) assert.deepEqual(INSULATED_ALIKE.map((g) => insulationAdds(type, g[0])), adds, type);
    for (const t of CONDUCTOR_TYPES) {
      for (const { size } of annexCRows('rmc', t.id, false)) {
        const range = wireArea(t.id, size);
        const area = tableArea(t.id, size);
        const d = wireDiameter(t.id, size);
        if (!range || area === null || d === null) assert.fail(`${t.id} ${size}`);
        assert.ok(area >= range.lo - 6e-5 && area <= range.hi + 6e-5, `${t.id} ${size}: ${area} outside ${range.lo} to ${range.hi}`);
        assert.ok(Math.abs(diameterOf(area) - d) < 0.001, `${t.id} ${size}: ${d}`);
      }
    }
  });

  it('gives these diameters and areas, insulation included', () => {
    const rows: [string, string, number, number][] = [
      ['thhn', '14', 0.111, 0.0097],
      ['thhn', '12', 0.13, 0.0133],
      ['thhn', '3', 0.352, 0.0973],
      ['thhn', '2/0', 0.532, 0.2223],
      ['thhn', '4/0', 0.642, 0.3237],
      ['thhn', '500', 0.949, 0.7073],
      ['xhhw', '12', 0.152, 0.0181],
      ['xhhw', '4/0', 0.638, 0.3197],
      ['xhhw', '500', 0.943, 0.6984],
      ['thw', '1/0', 0.532, 0.2223],
    ];
    for (const [type, size, d, area] of rows) assert.deepEqual([wireDiameter(type, size), tableArea(type, size)], [d, area], `${type} ${size}`);
  });

  it('one count says how far apart the areas can lie', () => {
    const one = areaFromCount('emt', '4', 'thhn', '12');
    assert.equal(one?.n, 443);
    assert.equal(one?.fill, 5.901);
    assert.ok(one && one.range.lo > 0.01329 && one.range.hi < 0.01333);
    assert.equal(areaFromCount('emt', '6', 'thhn', '12'), null, 'trade size 6 of EMT is on hold');
  });

  it('the raceways Table 4 was not read for get the smallest inside their counts allow', () => {
    for (const r of RACEWAYS) {
      for (const k of racewayTradeIndexes(r.id)) {
        const { trade } = TRADE_SIZES[k];
        const range = fillArea(r.id, trade);
        const fill = tableFill(r.id, trade);
        assert.equal(range === null, fill === null, `${r.id} ${trade}`);
        if (range && fill !== null) assert.ok(fill >= range.lo - 1e-5 && fill <= range.hi + 1e-5, `${r.id} ${trade}`);
      }
    }
    // EMT's inside diameter as Table 4 prints it
    for (const t of ['1/2', '3/4', '1', '2', '4']) assert.ok(Math.abs((insideDiameter('emt', t) as number) - (emtInsideDiameter(t) as number)) < 0.004, t);
  });
});

describe('a pull of wires', () => {
  it('adds up a mix: feeders with a smaller ground, a bare one, two flat cables', () => {
    assert.equal(answer('emt', [thhn(3, '6'), thhn(1, '10')]), '3/4 32.6');
    assert.equal(answer('emt', [thhn(3, '3'), thhn(1, '8')]), '1 38');
    assert.equal(answer('emt', [thhn(4, '3')]), '1-1/4 26.1');
    assert.equal(answer('pvc-40', [thhn(3, '3/0'), { n: 1, type: 'bare', size: '6' }]), '2 25.3');
    assert.equal(answer('emt', [{ n: 2, type: 'nm', size: '12/2' }]), '1-1/4 18.8');
    assert.equal(answer('emt', [{ n: 1, type: 'nm', size: '12/2' }]), '1/2 45.9');
    // the same cable typed in by its width
    assert.equal(answer('emt', [{ n: 2, type: 'cable', widthIn: 0.422 }]), '1-1/4 18.8');
  });

  it('the sum by hand: three 3 AWG and an 8 AWG in trade size 1 EMT', () => {
    const area = 3 * 0.0973 + 0.0366;
    const r = pull('emt', [thhn(3, '3'), thhn(1, '8')]);
    assert.ok(Math.abs(r.area - area) < 1e-9);
    assert.ok(Math.abs((r.smallest?.percent as number) - (40 * area) / 0.346) < 1e-9);
    assert.equal(r.limit, 40);
    assert.equal(r.oneSize, false);
  });

  it('wires all of one size keep Annex C\'s count, in every raceway', () => {
    for (const r of RACEWAYS) {
      for (const size of ['14', '12', '10', '6', '3', '1/0', '4/0', '500']) {
        for (const n of [1, 2, 3, 4, 7, 12, 30]) {
          const listed = conduitFill({ raceway: r.id, type: 'thhn', compact: false, size, mode: 'size', conductors: n });
          if (isConduitFillError(listed)) continue;
          const p = pull(r.id, [thhn(n, size)]);
          assert.equal(p.smallest?.trade.trade ?? null, listed.smallest?.trade.trade ?? null, `${r.id} ${n} × ${size}`);
          assert.equal(p.oneSize, true);
        }
      }
    }
    // the same wire on two lines is one size
    assert.equal(pull('emt', [thhn(2, '6'), thhn(2, '6')]).oneSize, true);
  });

  it('a mix never passes its limit in the size it names, and a further wire never makes the conduit smaller', () => {
    const order = (t: string) => TRADE_SIZES.findIndex((x) => x.trade === t);
    for (const raceway of MIXED_RACEWAYS) {
      for (const size of ['12', '8', '4', '1', '3/0', '350']) {
        for (const ground of ['14', '10', '6']) {
          let last = -1;
          for (const n of [1, 2, 3, 4, 6, 9]) {
            const p = pull(raceway, [thhn(n, size), { n: 1, type: 'bare', size: ground }]);
            if (!p.smallest) break;
            assert.ok((p.smallest.percent as number) <= p.limit + 1e-9);
            const below = p.cells[p.cells.indexOf(p.smallest) - 1];
            if (below && below.percent !== null) assert.ok(below.percent > p.limit, `${raceway} ${n} × ${size}: ${below.trade.trade} would do`);
            const at = order(p.smallest.trade.trade);
            // two wires may fill less than three: the only step down there can be
            if (n !== 2) assert.ok(at >= last, `${raceway} ${n} × ${size}`);
            last = Math.max(last, at);
          }
        }
      }
    }
  });

  it('says what is wrong instead of guessing', () => {
    assert.deepEqual(pullSize({ raceway: 'emt', wires: [] }), { error: 'count' });
    assert.deepEqual(pullSize({ raceway: 'emt', wires: [thhn(1.5, '12')] }), { error: 'count' });
    assert.deepEqual(pullSize({ raceway: 'emt', wires: [thhn(2001, '12')] }), { error: 'count' });
    assert.deepEqual(pullSize({ raceway: 'emt', wires: [thhn(1, '2000')] }), { error: 'size' });
    assert.deepEqual(pullSize({ raceway: 'emt', wires: [{ n: 1, type: 'cable', widthIn: 0 }] }), { error: 'width' });
    assert.deepEqual(pullSize({ raceway: 'lfnc-c', wires: [thhn(3, '6'), thhn(1, '10')] }), { error: 'no-areas' });
    assert.equal(pull('lfnc-c', [thhn(3, '6')]).smallest?.trade.trade, '3/4');
    assert.equal(pull('ent', [thhn(12, '500'), thhn(1, '2')]).smallest, null);
    assert.deepEqual(RACEWAYS.map((r) => r.id).filter((id) => !MIXED_RACEWAYS.includes(id)), ['lfnc-c']);
  });

  it('offers every insulation, a bare ground and cables, each with its own sizes', () => {
    assert.deepEqual(PULL_KINDS.map((k) => k.id), ['thhn', 'xhhw', 'thw', 'rhh', 'rhh-bare', 'fep', 'pfa', 'z', 'bare', 'nm', 'cable', 'thhn-compact', 'xhhw-compact', 'thw-compact']);
    for (const k of PULL_KINDS) {
      const sizes = pullSizes(k.id);
      assert.equal(sizes.length === 0, k.id === 'cable', k.id);
      for (const size of sizes) assert.ok(!isPullError(pullSize({ raceway: 'rmc', wires: [{ n: 1, type: k.id, size }] })), `${k.id} ${size}`);
    }
    assert.equal(pullSizes('bare')[0], '14');
  });
});

describe('NM-B cable', () => {
  it('twelve cables of one maker, the flat ones wider than high, from a verified row', () => {
    assert.equal(NM_CABLES.length, 12);
    assert.deepEqual(NM_CABLES.filter((c) => c.heightIn === null).map((c) => c.name), ['8/3', '6/3', '4/3', '2/3']);
    for (const c of NM_CABLES) assert.ok(c.widthIn > 0.3 && c.widthIn < 1 && (c.heightIn === null || c.heightIn < c.widthIn), c.name);
    assert.equal(registry.find((r) => r.domain === NM_DOMAIN)?.status, 'verified');
  });
  it('two 12/2 cables are too much for a trade size 1 EMT', () => {
    assert.deepEqual([TWO_CABLES.percent, TWO_CABLES.limit, TWO_CABLES.trade, TWO_CABLES.most], [32.4, 31, '1-1/4', 4]);
    assert.deepEqual(CABLES.find((c) => c.name === '12/2')?.trades, ['1/2', '1-1/4', '1-1/4']);
  });
});

describe('the calculator page', () => {
  it('its tables come out of the engines', () => {
    assert.deepEqual([...SIZE_COUNTS], [2, 3, 4, 5, 6, 8]);
    assert.deepEqual(SIZE_CHART[0].rows.find((r) => r.size === '6')?.trades, ['1/2', '3/4', '3/4', '1', '1', '1-1/4']);
    assert.deepEqual(SIZE_CHART[1].rows.find((r) => r.size === '1')?.trades, ['1-1/4', '1-1/4', '1-1/2', '1-1/2', '2', '2']);
    assert.deepEqual(FEEDERS.map((f) => [f.amps, f.size, f.ground, ...f.trades].join(' ')), [
      '30 10 10 1/2 1/2 1/2',
      '40 8 10 3/4 3/4 3/4',
      '50 8 10 3/4 3/4 3/4',
      '60 6 10 3/4 3/4 1',
      '70 4 8 1 1 1-1/4',
      '80 4 8 1 1 1-1/4',
      '90 3 8 1 1 1-1/4',
      '100 3 8 1 1 1-1/4',
      '125 1 6 1-1/4 1-1/4 1-1/2',
      '150 1/0 6 1-1/2 1-1/2 1-1/2',
      '200 3/0 6 2 2 2',
    ]);
    assert.deepEqual(FOUR_COSTS.map((f) => f.amps), [90, 100]);
    assert.deepEqual([MIX.trade, MIX.percent, MIX.belowTrade, MIX.belowPercent], ['1', 38, '3/4', 61.7]);
    assert.deepEqual(SIX, { three: ['3/4', '3/4'], four: ['3/4', '3/4'], withGround: ['3/4', '3/4'] });
  });

  it('a link restores the list, and links from before the list open the same pull', () => {
    const open = (q: string) => inputsFromQuery(new URLSearchParams(q));
    assert.deepEqual(open(''), DEFAULTS);
    const list = '?m=size&r=pvc-40&w=3~3~thhn,1~8~bare,2~12/2~nm,1~0.3~cable';
    const back = open(list);
    assert.deepEqual(back.wires.map((w) => [w.n, w.type, w.type === 'cable' ? w.width : w.size]), [['3', 'thhn', '3'], ['1', 'bare', '8'], ['2', 'nm', '12/2'], ['1', 'cable', '0.3']]);
    assert.equal(back.raceway, 'pvc-40');
    assert.deepEqual(open(`?${queryOf(back)}`), back);
    // before WSZ-056: one kind of wire, in m, r, t, c, s, n and ts
    const old = open('?m=size&r=emt&t=xhhw&c=yes&s=4%2F0&n=3');
    assert.deepEqual([old.mode, old.wires], ['size', [{ n: '3', type: 'xhhw-compact', size: '4/0', width: '' }]]);
    const count = open('?m=count&r=rmc&t=thhn&s=10&ts=3');
    assert.deepEqual([count.mode, count.raceway, count.size, count.trade], ['count', 'rmc', '10', '3']);
    // what a link gets wrong is left out, never guessed
    assert.deepEqual(open('?m=size&w=x~3~thhn,3~7~thhn,2~6~thhn,1~99~cable').wires, [{ n: '2', type: 'thhn', size: '6', width: '' }]);
    assert.equal(open('?m=size&w=' + Array.from({ length: 9 }, () => '1~12~thhn').join(',')).wires.length, 6);
  });

  it('names the field that is wrong', () => {
    const wires = [{ n: '0', type: 'thhn', size: '3', width: '' }, { n: '2', type: 'cable', size: '12', width: '' }];
    assert.deepEqual(Object.keys(errorsOf({ ...DEFAULTS, wires })), ['n0', 'w1']);
    assert.deepEqual(errorsOf({ ...DEFAULTS, mode: 'count', wires }), {});
    assert.deepEqual(errorsOf(DEFAULTS), {});
  });

  it('no longer says a mix is not calculated', () => {
    for (const file of ['../src/app/calculators/conduit-fill-calculator/page.tsx', '../src/app/methodology/page.tsx', '../src/lib/calculations/conduit-fill.ts']) {
      assert.doesNotMatch(read(file), /does not do that yet|does not apply|not calculated anywhere|computes no area|calculates no conductor/, file);
    }
  });
});

describe('the cut conduit', () => {
  it('wires lie inside the conduit and never in each other, whatever the pull', () => {
    for (const [radii, R] of [[[0.176, 0.176, 0.176, 0.108], 0.5245], [Array(16).fill(0.065), 0.412], [[0.321, 0.321, 0.321, 0.127], 1.0335], [[0.336, 0.239, 0.211, 0.211], 0.805]] as [number[], number][]) {
      const placed = pile(radii, R);
      if (!placed) assert.fail(`${radii.length} wires found no place`);
      placed.forEach((p, i) => {
        assert.ok(Math.hypot(p.x, p.y) + p.r <= R + 1e-5);
        for (const q of placed.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= p.r + q.r - 1e-5);
      });
    }
    assert.equal(pile([0.3, 0.3, 0.3], 0.5), null, 'too many of them');
  });
});

describe('the chart guide', () => {
  it('its first answer: 16 wires of 12 AWG THHN in 3/4 EMT, 9 of them loaded on 20 A breakers', () => {
    const c = chartCell(CHART_START.raceway, CHART_START.type, CHART_START.size, CHART_START.trade);
    assert.equal(c.n, 16);
    assert.equal(c.percent, 40);
    assert.equal(carrying('12', 'thhn')?.most, 9);
    assert.deepEqual(WORKING.map((w) => [w.size, w.fit, w.most, w.breaker]), [['14', 22, 9, 15], ['12', 16, 9, 20], ['10', 10, 6, 30]]);
  });
  it('one percent for one pull, in the chart and in the calculator', () => {
    for (const [id, trade, size] of [['emt', '3/4', '12'], ['pvc-40', '1', '6'], ['ent', '3/4', '14'], ['rmc', '2', '3/0']] as const) {
      const n = chartCell(id, 'thhn', size, trade).n;
      const cell = pull(id, [thhn(n, size)]).cells.find((c) => c.trade.trade === trade);
      assert.equal(chartCell(id, 'thhn', size, trade).percent, shownPercent(cell?.percent as number), `${id} ${trade} ${size}`);
      assert.equal(shownPercent(fillPercent(id, trade, 'thhn', size, n) as number), shownPercent(cell?.percent as number));
    }
    // ENT in trade size 1/2: Annex C's counts leave no single inside area, so neither page shows a percent there
    assert.deepEqual([chartCell('ent', 'thhn', '14', '1/2').n, chartCell('ent', 'thhn', '14', '1/2').percent], [11, null]);
    assert.deepEqual([pull('ent', [thhn(11, '14')]).smallest?.trade.trade, pull('ent', [thhn(11, '14')]).smallest?.percent], ['1/2', null]);
  });
});

describe('the burial depth guide', () => {
  const deep = (m: RunMethod, c: RunCircuit) => RUN_PLACES.map((p: RunPlace) => runCover(m, c, p).cover.inches);
  it('Table 300.5(A) with Note 4, from the house out: building, slab, home driveway, lawn, concrete cap, street', () => {
    assert.deepEqual(RUN_PLACES, ['building', 'slab', 'dwelling-driveway', 'general', 'trench-concrete', 'street']);
    assert.deepEqual(deep('direct', 'any'), [0, 18, 18, 24, 18, 24]);
    assert.deepEqual(deep('direct', 'gfci'), [0, 6, 12, 12, 6, 24]);
    assert.deepEqual(deep('direct', 'low-voltage'), [0, 6, 18, 6, 6, 24]);
    for (const m of ['nonmetallic', 'emt'] as const) {
      assert.deepEqual(deep(m, 'any'), [0, 4, 18, 18, 12, 24], m);
      assert.deepEqual(deep(m, 'gfci'), [0, 4, 12, 12, 6, 24], m);
      assert.deepEqual(deep(m, 'low-voltage'), [0, 4, 18, 6, 6, 24], m);
    }
    assert.deepEqual(deep('rmc', 'any'), [0, 4, 18, 6, 6, 24]);
    assert.deepEqual(deep('rmc', 'gfci'), [0, 4, 12, 6, 6, 24]);
    // cable by itself never under a building
    assert.deepEqual(RUN_PLACES.filter((p) => runCover('direct', 'any', p).onlyInRaceway), ['building']);
    assert.ok(RUN_PLACES.every((p) => !runCover('nonmetallic', 'any', p).onlyInRaceway));
  });
  it('the whole table: seven places, five columns', () => {
    assert.deepEqual(COVER_TABLE.map((r) => [r.where, ...r.cells.map((c) => c.c.cover.inches)].join(' ')), [
      'general 24 6 18 12 6',
      'trench-concrete 18 6 12 6 6',
      'building 0 0 0 0 0',
      'slab 18 4 4 6 6',
      'street 24 24 24 24 24',
      'dwelling-driveway 18 18 18 12 18',
      'runway 18 18 18 18 18',
    ]);
  });
  it('the trench is the cover and the conduit, up to the next quarter inch', () => {
    assert.equal(tapeInches(digDepth(18, 1.05)), '19-1/4');
    assert.equal(tapeInches(digDepth(6, 1.05)), '7-1/4');
    assert.equal(tapeInches(digDepth(18, 2.375)), '20-1/2');
    assert.equal(tapeInches(digDepth(24, 1)), '25');
    for (const r of TRENCH_ROWS) {
      assert.equal(r.od, conduitDiameters('pvc-40', r.trade)?.od);
      assert.equal(r.od, conduitDiameters('rmc', r.trade)?.od, 'PVC and rigid conduit measure the same outside');
      assert.ok(r.pvcLawn - 18 >= r.od && r.pvcLawn - 18 - r.od < 0.25 && r.rmcLawn === r.pvcLawn - 12, r.trade);
    }
  });
  it('every place is drawn, and the line of one run can turn into any other: the same commands, whatever the depths', () => {
    assert.deepEqual(Object.keys(SCENES).sort(), [...RUN_PLACES].sort());
    for (const p of RUN_PLACES) assert.ok(SCENES[p].length > 0, p);
    const borders = [100, 200, 300, 400, 500];
    const line = (m: RunMethod, c: RunCircuit) => runPath({ x: 40, y: -60 }, borders, deep(m, c), 600, 12);
    const commands = (d: string) => d.replace(/[^A-Z]/g, '');
    const first = commands(line('nonmetallic', 'any'));
    assert.equal(first, `MVQ${'HQVQ'.repeat(borders.length)}H`);
    for (const m of ['direct', 'nonmetallic', 'rmc', 'emt'] as const) {
      for (const c of ['any', 'gfci', 'low-voltage'] as const) {
        assert.equal(commands(line(m, c)), first, `${m} ${c}`);
        assert.doesNotMatch(line(m, c), /NaN|undefined/);
      }
    }
  });
});

describe('what the older pages take from it', () => {
  it('a subpanel feeder with its ground: 100 A in trade size 1, 125 A in 1-1/4, one more in Schedule 80 PVC', () => {
    const f = (size: string, ground: string) => {
      const c = feederConduit(size, ground);
      return [c.common.trade, c.pvc80.trade, c.emtPercent, c.limit];
    };
    assert.deepEqual(f('3', '8'), ['1', '1-1/4', 38, 40]);
    assert.deepEqual(f('1', '8'), ['1-1/4', '1-1/2', 33.8, 40]);
    assert.deepEqual(f('1', '6'), ['1-1/4', '1-1/2', 34.8, 40]);
    // the calculator page's table has the same answers
    for (const amps of [100, 125]) {
      const row = FEEDERS.find((r) => r.amps === amps);
      assert.ok(row);
      const c = feederConduit(row.size, row.ground);
      assert.deepEqual([c.common.trade, c.common.trade, c.pvc80.trade], row.trades, `${amps} A`);
    }
    assert.throws(() => feederConduit('1/0', '6'), /no single trade size/);
  });

  it('Table 310.15(B)(16) of the 2017 NEC has every value of Table 310.16', () => {
    assert.equal(SAME_AMPACITIES, 167);
    assert.deepEqual(RENUMBERED.map((t) => [t.ref2017, t.ref2023]), [
      ['Table 310.15(B)(16)', 'Table 310.16'],
      ['Table 310.15(B)(2)(a)', 'Table 310.15(B)(1)(1)'],
      ['Table 310.15(B)(3)(a)', 'Table 310.15(C)(1)'],
    ]);
  });

  it('beside a pool, 680.11(A) lists seven methods and no UF cable', () => {
    assert.equal(POOL_UNDERGROUND.withinFt, 5);
    assert.equal(POOL_UNDERGROUND.methods.length, 7);
    assert.equal(POOL_UNDERGROUND.methods.filter((m) => /conduit/i.test(m)).length, 6);
  });

  it('pages about a buried run send the reader to the burial depths, but not the hot tub page, whose Article 680 rules are not read', () => {
    const link = /href="\/guides\/conduit-burial-depth"/;
    for (const page of ['guides/wire-size-for-30-amp', 'guides/wire-size-for-50-amp', 'guides/wire-size-for-60-amp', 'guides/wire-size-for-70-80-90-amp', 'guides/wire-size-for-100-amp', 'guides/wire-size-for-125-amp', 'calculators/garage-subpanel-calculator', 'calculators/rv-hookup-calculator', 'calculators/well-pump-calculator']) {
      assert.match(read(`../src/app/${page}/page.tsx`), link, page);
    }
    assert.doesNotMatch(read('../src/app/calculators/hot-tub-calculator/page.tsx'), link);
  });
});

describe('every list the pages belong to', () => {
  const gates = JSON.parse(read('../scripts/gates.config.json')) as { numberTrace: { enforce: string[] }; necRefs: { enforce: string[] } };
  it('routes, gates, dates and the methodology names', () => {
    const dates = JSON.parse(read('../src/data/page-dates.json')) as Record<string, { published: string; modified: string }>;
    for (const route of [CHART, BURIAL]) {
      assert.ok(ROUTES.some((r) => r.path === route), route);
      assert.equal(dates[route].published, '2026-12-22');
      assert.ok(gates.numberTrace.enforce.includes(route) && gates.necRefs.enforce.includes(route), route);
      assert.ok(CITED_PAGE_NAMES[route], route);
    }
    assert.ok(dates[CALCULATOR].modified >= '2026-12-22');
  });

  it('/methodology, the registry and the page map list each page under exactly the sources it cites', () => {
    const EXPECT: Record<string, string[]> = {
      [CHART]: ['mfr-pvc-conduit', 'mfr-steel-conduit', 'nec-240-4-d', 'nec-310-15-corrections', 'nec-310-15-counting', 'nec-310-16', 'nec-ch9-fill', 'nec-ch9-table4'],
      [BURIAL]: ['mfr-pvc-conduit', 'mfr-steel-conduit', 'mn-underground-checklist', 'nec-300-5-burial', 'nec-680-11-underground', 'phmsa-811'],
      [CALCULATOR]: ['mfr-southwire-nm', 'nec-250-grounding', 'nec-310-16', 'nec-ch9-fill', 'nec-ch9-t8-t9', 'nec-ch9-table4'],
    };
    for (const [route, domains] of Object.entries(EXPECT)) {
      assert.deepEqual(METHODOLOGY_SECTIONS.filter((s) => s.citedOn.includes(route)).map((s) => s.domain).sort(), domains, `${route}: /methodology`);
      assert.deepEqual(registry.filter((r) => r.pages_served.split(';').includes(route)).map((r) => r.domain).sort(), domains, `${route}: registry`);
      const row = pageMap.find((r) => r.slug === route);
      assert.deepEqual(row?.data_sources_all.split(';').sort(), domains, `${route}: page map`);
      for (const d of domains) assert.equal(registry.find((r) => r.domain === d)?.status, 'verified', d);
    }
  });
});

describe('llms.txt', () => {
  it('names every live calculator and guide, so no new page is forgotten there', () => {
    const text = read('../public/llms.txt');
    for (const r of ROUTES) assert.ok(text.includes(`(https://wiresizes.com${r.path})`), r.path);
  });
  it('says what the conduit pages do now', () => {
    const text = read('../public/llms.txt');
    assert.doesNotMatch(text, /different sizes are not calculated/);
    const { fit, most } = WORKING.find((w) => w.size === '12')!;
    assert.ok(text.includes(`(${fit} THHN wires of 12 AWG in 3/4 EMT, ${annexCCount('pvc-40', 'thhn', '12', '3/4')} in Schedule 40 PVC, ${annexCCount('pvc-80', 'thhn', '12', '3/4')} in Schedule 80)`));
    assert.ok(text.includes(`(${most} of those ${fit} at 20 A)`));
    assert.ok(text.includes(`${buryCover('nonmetallic', 'general').cover.inches} in for PVC conduit and EMT, ${buryCover('rmc', 'general').cover.inches} in for rigid metal conduit and IMC, ${buryCover('direct', 'general').cover.inches} in for cable`));
  });
});

describe('a followed link opens the next page at its top, and Back returns at once', () => {
  it('smooth scrolling is on only for jumps within a page, and never for readers who asked for less motion', () => {
    const layout = read('../src/app/layout.tsx');
    assert.match(layout, /<html lang="en" data-scroll-behavior="smooth"/);
    assert.match(layout, /<PageJumps \/>/);
    const css = read('../src/app/globals.css');
    assert.equal(css.split('scroll-behavior:').length, 2, 'one rule');
    assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*html\[data-glide\] \{\s*scroll-behavior: smooth;/);
    assert.match(read('../src/components/layout/PageJumps.tsx'), /const GLIDE = 'data-glide'/);
  });
});
