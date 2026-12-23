// WSZ-049: the sections the Search Console and Clarity reads led to. Every expectation is worked here from the source
// tables or by hand, not through the function that renders it: the conduit for a service's wires (Annex C counts), the
// charts of the kilowatts and volts pages, stranded wire's resistance, the ampacity problems, the IndexNow key, and the
// byline at the foot of the page.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SERVICE_CONDUIT_ROWS, SERVICE_RACEWAYS, circuitConduit, serviceConduit, tradeFor } from '../src/lib/service-conduit';
import { TRADE_SIZES, annexCRows } from '../src/lib/verified/nec-annex-c';
import { UTILITIES, utility, utilityRow } from '../src/lib/verified/utility-service-conduit';
import { STRANDED_SIZES, STRANDED_TEMP_C, r75Stranded } from '../src/lib/verified/stranded';
import { areaMm2, atTemperature, nearestSizeForMm2, resistanceAt, resistanceRun, strandedResistanceAt, toolSizes } from '../src/lib/calculations/resistance';
import { BUNDLED, FOR_LOAD, HOT, HOT_AND_BUNDLED, LARGE, ON_BREAKER, atTerminals } from '../src/lib/ampacity-problems';
import { ratingForContinuous, minimumConductor } from '../src/lib/calculations/conductor-sizing';
import { COUNTING_ROWS, SHORT_RACEWAY, bandOf, bandRange } from '../src/lib/verified/nec-310-15-counting';
import { sharedConduit } from '../src/lib/shared-conduit';
import { convertToAmps, isConvError } from '../src/lib/calculations/power';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, expected ${b}`);

describe('the conduit for a service', () => {
  /** The smallest trade size whose printed count reaches n, read off the Annex C row itself. */
  function fromTable(raceway: string, type: string, compact: boolean, size: string, n: number): string {
    const row = annexCRows(raceway, type, compact).find((r) => r.size === size);
    assert.ok(row, `${raceway} ${type} ${size}`);
    const i = row.counts.findIndex((c) => c !== null && c >= n);
    assert.ok(i >= 0, `${raceway} ${type} ${size} holds ${n}`);
    if (i > 0) assert.ok((row.counts[i - 1] ?? 0) < n, 'the next smaller size holds fewer');
    return TRADE_SIZES[i].trade;
  }

  it('is the smallest Annex C trade size that holds the three wires, in every row and raceway', () => {
    assert.deepEqual(SERVICE_CONDUIT_ROWS.map((r) => r.service.ratingA), [100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400]);
    for (const row of SERVICE_CONDUIT_ROWS) {
      for (const { id } of SERVICE_RACEWAYS) {
        assert.equal(row.cu[id].trade, fromTable(id, 'thhn', false, row.service.cu, 3), `${row.service.ratingA} A copper, ${id}`);
        assert.equal(row.al[id].trade, fromTable(id, 'xhhw', true, row.service.alCca, 3), `${row.service.ratingA} A aluminum, ${id}`);
      }
    }
  });

  it('gives the 200 A service of the guide', () => {
    const r = serviceConduit(200);
    assert.equal(r.service.cu, '2/0');
    assert.equal(r.service.alCca, '4/0');
    // Annex C as printed: three 2/0 THHN fit 1-1/2 in EMT and Schedule 80 PVC; three compact 4/0 XHHW fit 1-1/2 in EMT, two in Schedule 80
    assert.deepEqual([r.cu.emt.trade, r.cu['pvc-80'].trade, r.al.emt.trade, r.al['pvc-80'].trade], ['1-1/2', '1-1/2', '1-1/2', '2']);
    const at = (raceway: string, type: string, compact: boolean, size: string, trade: string) => annexCRows(raceway, type, compact).find((x) => x.size === size)?.counts[TRADE_SIZES.findIndex((t) => t.trade === trade)];
    assert.deepEqual([at('emt', 'thhn', false, '2/0', '1-1/4'), at('emt', 'thhn', false, '2/0', '1-1/2'), at('pvc-80', 'xhhw', true, '4/0', '1-1/2'), at('pvc-80', 'xhhw', true, '4/0', '2')], [2, 3, 2, 4]);
  });

  it('settles a circuit with a smaller ground wire only where three and four wires share a size', () => {
    for (const size of ['6', '4']) {
      const c = circuitConduit(size);
      assert.equal(c.common.trade, fromTable('emt', 'thhn', false, size, 4));
      assert.equal(c.common.trade, fromTable('rmc', 'thhn', false, size, 3));
    }
    assert.throws(() => tradeFor('emt', { material: 'cu', size: '99' }));
  });

  it("keeps the utilities' own sizes beside the NEC's minimum, never in it", () => {
    assert.equal(UTILITIES.length, 3);
    assert.equal(utilityRow(utility('pge'), 200)?.trade, '3');
    assert.equal(utilityRow(utility('pge'), 125)?.trade, '2');
    assert.equal(utilityRow(utility('pge'), 400)?.trade, '4');
    assert.deepEqual([utilityRow(utility('idaho-power'), 200)?.trade, utilityRow(utility('idaho-power'), 200)?.exception_trade], ['2', '3']);
    assert.deepEqual([utilityRow(utility('pse'), 200)?.trade, utilityRow(utility('pse'), 200)?.minimum], ['3', true]);
    assert.equal(utilityRow(utility('pse'), 100), null, 'a rating the document does not give has no size');
  });
});

describe('the charts of the kilowatts and volts pages', () => {
  const amps = (kw: number, phases: 1 | 3, volts: number, pf = 1) => {
    const r = convertToAmps({ phases, volts, known: 'kw-pf', kw, pf });
    if (isConvError(r)) throw new Error('conversion failed');
    return r.amps;
  };

  it('kilowatts: P over V, and over the square root of three on three-phase', () => {
    near(amps(10, 1, 240), 41.6667, 1e-3, '10 kW at 240 V');
    near(amps(10, 3, 480), 12.0281, 1e-3, '10 kW at 480 V three-phase');
    near(amps(7.2, 1, 240), 30, 1e-9, '7.2 kW at 240 V');
    near(amps(1.5, 1, 120), 12.5, 1e-9, '1,500 W at 120 V');
  });

  it('breaker and wire: 125 percent, the next standard rating, then copper in cable and in conduit', () => {
    // by hand: 4.5 kW = 18.75 A, × 1.25 = 23.4 A → 25 A; 9.6 kW = 40 A → 50 A; 19.2 kW = 80 A → 100 A
    for (const [kw, breaker, nm, c75] of [[4.5, 25, '10', '10'], [9.6, 50, '6', '8'], [19.2, 100, '1', '3']] as const) {
      const b = ratingForContinuous(amps(kw, 1, 240));
      assert.equal(b, breaker, `${kw} kW`);
      assert.equal(minimumConductor({ ocpdA: breaker, material: 'Cu' })?.size, nm, `${kw} kW cable`);
      assert.equal(minimumConductor({ ocpdA: breaker, material: 'Cu', termination: '75', wiringMethod: 'conductors' })?.size, c75, `${kw} kW conduit`);
    }
  });

  it('both pages carry their charts and the questions behind them', () => {
    const kw = read('src/app/calculators/kilowatts-to-amps-calculator/page.tsx');
    assert.match(kw, /id="chart"/);
    assert.match(kw, /id="breaker-wire"/);
    assert.match(kw, /How many amps is/);
    const volts = read('src/app/calculators/volts-to-amps-calculator/page.tsx');
    assert.match(volts, /id="chart"/);
    // tons and BTU per hour give the cooling, not the power an air conditioner draws
    assert.doesNotMatch(kw, /BTU[^.]{0,80}(draws|power drawn) is/);
  });
});

describe('stranded wire', () => {
  it('is Table 212.1 as printed, at 75 °C', () => {
    assert.equal(STRANDED_TEMP_C, 75);
    const expected: [string, number, number][] = [['14', 3.14, 5.17], ['12', 1.98, 3.25], ['10', 1.24, 2.04], ['8', 0.778, 1.28], ['6', 0.491, 0.808], ['4/0', 0.0608, 0.1], ['500', 0.0258, 0.0424]];
    for (const [size, cu, al] of expected) {
      assert.equal(r75Stranded(size as never, 'Cu'), cu, `${size} copper`);
      assert.equal(r75Stranded(size as never, 'Al'), al, `${size} aluminum`);
    }
  });

  it('hangs together: resistance times area is one constant per metal', () => {
    for (const m of ['Cu', 'Al'] as const) {
      const products = STRANDED_SIZES.map((s) => (r75Stranded(s, m) ?? NaN) * areaMm2(s));
      const mean = products.reduce((a, b) => a + b, 0) / products.length;
      for (const [i, p] of products.entries()) assert.ok(Math.abs(p / mean - 1) < 0.03, `${STRANDED_SIZES[i]} ${m}: ${p} against ${mean}`);
    }
  });

  it('is a little above solid wire at the same temperature, and never below it', () => {
    for (const s of ['14', '12', '10', '8', '6', '2', '4/0'] as const) {
      const solid = resistanceAt(s, 'Cu', 75);
      const stranded = strandedResistanceAt(s, 'Cu', 75);
      assert.ok(solid !== null && stranded !== null);
      const more = stranded / solid - 1;
      assert.ok(more > 0 && more < 0.04, `${s}: ${more}`);
    }
  });

  it("answers the page's examples: 1,000 ft of 12 AWG, and back to 20 °C", () => {
    const run = resistanceRun('12', 'Cu', 1000, 75, 'stranded');
    assert.ok(run);
    near(run.conductor, 1.98, 1e-9, '12 AWG, 1,000 ft');
    near(run.loop, 3.96, 1e-9, 'out and back');
    // 1.98 ÷ (1 + 0.00393 × 55) = 1.628
    near(strandedResistanceAt('12', 'Cu', 20) ?? 0, 1.98 / atTemperature(1, 'Cu', 75), 1e-9, '20 °C');
    near(strandedResistanceAt('12', 'Cu', 20) ?? 0, 1.628, 0.001, '20 °C by hand');
  });

  it('offers only the sizes the table lists', () => {
    const cu = toolSizes('Cu', 'stranded');
    assert.deepEqual([...cu].sort(), [...STRANDED_SIZES].sort());
    assert.equal(strandedResistanceAt('24', 'Cu', 75), null);
    assert.equal(nearestSizeForMm2(0.2, 'Cu', 'stranded'), STRANDED_SIZES[0]);
  });
});

describe('ampacity problems on the Table 310.16 page', () => {
  it('match the arithmetic by hand', () => {
    // 3 AWG THWN-2 is 115 A at 90 °C; 110 °F takes 0.87
    assert.deepEqual([HOT.tableA, HOT.factor], [115, 0.87]);
    near(HOT.ampacity, 100.05, 1e-9, 'heat');
    // 8 AWG THHN is 55 A; seven to nine conductors take 70 percent
    assert.deepEqual([BUNDLED.tableA, BUNDLED.percent], [55, 70]);
    near(BUNDLED.ampacity, 38.5, 1e-9, 'bundling');
    // 12 AWG THWN is 25 A at 75 °C; 100 °F takes 0.88, ten to twenty conductors take 50 percent
    assert.deepEqual([HOT_AND_BUNDLED.tableA, HOT_AND_BUNDLED.factor, HOT_AND_BUNDLED.percent], [25, 0.88, 50]);
    near(HOT_AND_BUNDLED.ampacity, 11, 1e-9, 'both');
  });

  it('stop at the terminals', () => {
    assert.deepEqual([ON_BREAKER.tableA, atTerminals(ON_BREAKER, 60), atTerminals(ON_BREAKER, 75)], [95, 70, 85]);
    assert.deepEqual([LARGE.tableA, atTerminals(LARGE, 75)], [230, 205]);
  });

  it('go from a current to a size, with the size before it too small', () => {
    assert.deepEqual([FOR_LOAD.cu.size, FOR_LOAD.cu.a, FOR_LOAD.cu.below.a], ['1/0', 150, 130]);
    assert.deepEqual([FOR_LOAD.al.size, FOR_LOAD.al.a, FOR_LOAD.al.below.a], ['3/0', 155, 135]);
  });
});

describe('which wires count as current-carrying', () => {
  it('is 310.15(C)(1), (E) and (F) as the 2023 cycle left them', () => {
    const data = JSON.parse(read('data/verified/nec-310-15-counting-2023.json'));
    assert.match(data.source.document, /First Revision No\. 8336-NFPA 70-2021/);
    assert.deepEqual(
      COUNTING_ROWS.map((r) => [r.id, r.counts, r.ref]),
      [
        ['hot', true, '310.15(C)(1)'],
        ['neutral-two-wire', true, '310.15(E)(1)'],
        ['neutral-unbalanced', false, '310.15(E)(1)'],
        ['neutral-two-of-wye', true, '310.15(E)(2)'],
        ['neutral-nonlinear', true, '310.15(E)(3)'],
        ['ground', false, '310.15(F)'],
        ['spare', true, 'Table 310.15(C)(1), note'],
        ['not-together', false, 'Table 310.15(C)(1), note'],
      ],
    );
    assert.deepEqual([SHORT_RACEWAY.in, SHORT_RACEWAY.mm], [24, 600]);
  });

  it('reads the band of a count', () => {
    assert.deepEqual(['4–6', '7–9', '10–20', '41 and above'].map(bandRange), [{ from: 4, to: 6 }, { from: 7, to: 9 }, { from: 10, to: 20 }, { from: 41, to: null }]);
    assert.deepEqual([4, 6, 7, 20, 21, 41, 90].map((n) => bandOf(n).percent), [80, 80, 70, 50, 45, 35, 35]);
    assert.throws(() => bandOf(3), 'three or fewer take no adjustment');
  });

  it('nine 12 or 14 AWG wires keep their usual breaker, a tenth does not', () => {
    // 30 A × 70 % = 21 A ≥ 20 A, 30 × 50 % = 15 A; 25 A × 70 % = 17.5 A ≥ 15 A, 25 × 50 % = 12.5 A
    const twelve = sharedConduit('12');
    assert.deepEqual([twelve.breakerA, twelve.tableA, twelve.most.count, twelve.next.count], [20, 30, 9, 10]);
    near(twelve.most.ampacity, 21, 1e-9, 'nine 12 AWG');
    near(twelve.next.ampacity, 15, 1e-9, 'ten 12 AWG');
    const fourteen = sharedConduit('14');
    assert.deepEqual([fourteen.breakerA, fourteen.tableA, fourteen.most.count], [15, 25, 9]);
    near(fourteen.most.ampacity, 17.5, 1e-9, 'nine 14 AWG');
  });

  it('no page says the rule is missing any more', () => {
    for (const f of ['src/app/guides/nec-table-310-16/page.tsx', 'src/components/calculators/AmpacityTool.tsx', 'src/app/methodology/page.tsx']) {
      assert.doesNotMatch(read(f), /ground wires\s+count (are|is) not covered|not yet verified the rules for which conductors/, f);
    }
  });
});

describe('IndexNow', () => {
  it('sends the key the site serves', () => {
    const script = read('scripts/indexnow.mjs');
    const key = script.match(/const KEY = '([0-9a-f]{32})';/)?.[1];
    assert.ok(key, 'a 32-character key');
    assert.equal(read(`public/${key}.txt`).trim(), key);
    const keyFiles = readdirSync(join(repoRoot, 'public')).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
    assert.deepEqual(keyFiles, [`${key}.txt`]);
  });
});

describe('the byline (D-52)', () => {
  it('is the last thing in the article, after the sources', () => {
    const pages = [
      ...readdirSync(join(repoRoot, 'src/app/calculators')).filter((d) => d.endsWith('-calculator')).map((d) => `src/app/calculators/${d}/page.tsx`),
      ...readdirSync(join(repoRoot, 'src/app/guides'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `src/app/guides/${d.name}/page.tsx`),
    ];
    let n = 0;
    for (const file of pages) {
      const src = read(file);
      const at = src.indexOf('<Byline ');
      if (at === -1) continue; // the withdrawn pool pump page and the guides index's own
      n++;
      assert.ok(src.lastIndexOf('<Sources') < at, `${file}: after the sources`);
      assert.match(src.slice(at), /^<Byline route=\{\w+\} className=\{LOOK_BYLINE\} linkClassName=\{LOOK_BYLINE_LINK\} \/>\s*<\/LookGuideBody>/, file);
    }
    assert.equal(n, 56); // 45 at WSZ-049, the two voltage drop guides since WSZ-050, three more since WSZ-052, two calculators since WSZ-053, two guides since WSZ-056, one each since WSZ-057 and WSZ-058
  });
});
