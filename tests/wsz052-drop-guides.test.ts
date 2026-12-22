// WSZ-052: the voltage drop formula, three-phase voltage drop and copper vs aluminum guides. The numbers they state, worked
// again from the tables, and the pages in every list they belong to.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import { DOMAINS as MATCH_DOMAINS, MATCH_SIZES, metalCentsPerFt, metalLbPerKft, metalMatch, shareOfCopper } from '../src/lib/calculations/metal-match';
import { asShown, necDrop } from '../src/lib/calculations/nec-voltage-drop';
import { AC_RATIO, AWG_MORE, AWG_PAIRS, CENTS_PER_FT, PAIRS, RATIO, RUN } from '../src/lib/copper-aluminum-page';
import { METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';
import { AT_208, AT_208_FIT, COMPARED, FEEDER, FEEDER_FAR, FEEDER_LINE_V, LIGHTING, MOTOR_PF, MOTOR_ROWS } from '../src/lib/three-phase-page';
import { AWG_CONSTANTS } from '../src/lib/verified/awg';
import { PRICE_YEAR, PRICE_YEARS, aluminumPriceShare, metalCentsPerLb } from '../src/lib/verified/metal-prices';
import { ALLOY_2017, DEVICES_2017, MOTOR_CONDUCTOR } from '../src/lib/verified/nec-2017-rules';
import { TABLE_310_16_SIZES, table31016 } from '../src/lib/verified/nec-310-16';
import { TABLE_8_ROWS, table8R, table8Row } from '../src/lib/verified/nec-ch9-table8';
import { DC, DC_FIT, HEATER, HEATER_FIT, K, K_ROWS, K_WORST_PCT, MOTOR, MOTOR_ANY_PF, SHORTCUT_ROWS, SHORTCUT_SIZES, SOLVE, THREE, dropByK, shortcutLowPct } from '../src/lib/voltage-formula-page';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const registry = parseCsv(read('../research/data-sources.csv')) as Record<string, string>[];
const near = (a: number, b: number, tol: number, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} against ${b}`);

describe('the formula guide', () => {
  it('its worked examples, as voltagedropcalculator.org published them', () => {
    near(HEATER.vdVolts, 8, 1e-9);
    near(HEATER.vdPct, 3.333, 0.001);
    assert.equal(HEATER_FIT.input.size, '10');
    near(HEATER_FIT.vdPct, 2.07, 0.005);
    near(DC.vdPct, 9.3, 0.005);
    assert.equal(DC_FIT.input.size, '4');
    near(MOTOR.vdVolts, 3.26, 0.005);
    near(MOTOR_ANY_PF.vdPct, 3.1, 0.005);
    near(THREE.vdVolts, 6.5, 0.005);
    near(THREE.vdPct, 1.35, 0.005);
  });

  it('12.9 and 21.2 stand for K to within 0.6 % at every size of the table', () => {
    assert.equal(K.Cu.k, 12.9);
    assert.equal(K.Al.k, 21.2);
    assert.equal(K.sizes, 30);
    for (const row of TABLE_8_ROWS) {
      near((row.cu * row.cmil) / 1000, 12.9, 12.9 * 0.006, row.size);
      near((row.al * row.cmil) / 1000, 21.2, 21.2 * 0.006, row.size);
    }
    assert.ok(K_WORST_PCT < 0.6 && K_WORST_PCT > 0.5, String(K_WORST_PCT));
    for (const row of K_ROWS) near(row.cu, ((table8R(row.size, 'Cu') as number) * row.cmil) / 1000, 1e-9);
    near(dropByK('12', 'Cu', 20, 100), 7.9, 0.005);
  });

  it('the formula turned round: 8 AWG for 14,333 cmil, and 45 ft on 12 AWG', () => {
    near(SOLVE.cmil, 14333.3, 0.1);
    assert.equal(SOLVE.size, '8');
    assert.ok((table8Row(SOLVE.below) as { cmil: number }).cmil < SOLVE.cmil);
    near(SOLVE.reachTwelve, 45, 1e-9);
    const at45 = necDrop({ circuit: 'single', material: 'Cu', raceway: 'pvc', pf: 1, volts: 120, amps: 20, lengthFt: 45, size: '12' });
    near(at45?.vdPct as number, 3, 1e-9);
  });

  it('resistance × power factor is low at every size, and more so on larger wire', () => {
    for (const raceway of ['pvc', 'steel'] as const) {
      const low = SHORTCUT_SIZES.map((s) => shortcutLowPct(s, raceway));
      assert.ok(Math.min(...low) > 0);
      assert.ok(low[low.length - 1] > 60);
      // the tables round to two figures, so a step may fall back by a point at most
      for (let i = 1; i < low.length; i++) assert.ok(low[i] > low[i - 1] - 1, `${SHORTCUT_SIZES[i]} ${raceway}`);
    }
    const four0 = SHORTCUT_ROWS.find((r) => r.size === '4/0');
    near(four0?.lowPvc as number, 30.4, 0.05);
    near(four0?.lowSteel as number, 35.7, 0.05);
  });
});

describe('the three-phase guide', () => {
  it('the motor feeder', () => {
    assert.equal(FEEDER.input.amps, 34);
    assert.equal(FEEDER.input.size, '8');
    near(FEEDER.vdVolts, 12.32, 0.005);
    near(FEEDER.vdPct, 2.57, 0.005);
    // the drop between two lines from the two drops, 120° apart, by the law of cosines
    near(Math.sqrt(2 * FEEDER_LINE_V ** 2 * (1 - Math.cos((2 * Math.PI) / 3))), FEEDER.vdVolts, 1e-9);
    assert.equal(FEEDER_FAR.input.size, '6');
    near(FEEDER_FAR.vdPct, 2.77, 0.005);
  });

  it('the other examples', () => {
    near(AT_208.vdPct, 3.91, 0.005);
    assert.equal(AT_208_FIT.input.size, '6');
    near(LIGHTING.vdPct, 2.15, 0.005);
    near(COMPARED.samePower.vdVolts / COMPARED.single.vdVolts, 0.5, 1e-9);
    near(COMPARED.sameAmps.vdVolts / COMPARED.single.vdVolts, Math.sqrt(3) / 2, 1e-9);
  });

  it('each motor size carries 125 % of the table current, the size below does not, and the run stops at 3 %', () => {
    for (const row of MOTOR_ROWS) {
      for (const [m, volts] of [[row.at480, 480], [row.at208, 208]] as const) {
        const need = (MOTOR_CONDUCTOR.pct / 100) * m.amps;
        const sizes = TABLE_310_16_SIZES.slice(TABLE_310_16_SIZES.indexOf('14'));
        assert.ok((table31016(m.size, 'cu_75') as number) >= need, `${row.hp} hp at ${volts}`);
        assert.ok((table31016(sizes[sizes.indexOf(m.size) - 1], 'cu_75') as number) < need, `${row.hp} hp at ${volts}: one size less`);
        // the percent as the page shows it, to three figures, decides (D-55)
        const at = (lengthFt: number) => asShown(necDrop({ circuit: 'three', material: 'Cu', raceway: 'steel', pf: MOTOR_PF, volts, amps: m.amps, lengthFt, size: m.size })?.vdPct as number);
        assert.ok(at(m.reachFt) <= 3 && at(m.reachFt + 1) > 3, `${row.hp} hp at ${volts}: ${m.reachFt} ft`);
      }
    }
  });
});

describe('the copper and aluminum guide', () => {
  it('each aluminum is the first with the rating, and the first with no more resistance', () => {
    const al = TABLE_8_ROWS.map((r) => r.size).slice(TABLE_8_ROWS.findIndex((r) => r.size === '12'));
    for (const p of PAIRS) {
      const before = al[al.indexOf(p.byAmpacity.size) - 1];
      assert.ok(p.byAmpacity.ratedA >= p.copper.ratedA, p.copper.size);
      // Table 310.16 has no aluminum rating for a size Table 8 lists and it does not
      if (before) assert.ok((table31016(before, 'al_75') ?? 0) < p.copper.ratedA, p.copper.size);
      assert.ok(p.byResistance.ohms <= p.copper.ohms, p.copper.size);
      assert.ok((table8R(al[al.indexOf(p.byResistance.size) - 1], 'Al') as number) > p.copper.ohms, p.copper.size);
    }
  });

  it('two gauge numbers up to 2/0 AWG, with 3.0 to 3.9 % more drop at 48 % of the weight', () => {
    const awg = ['12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0'];
    assert.deepEqual(AWG_PAIRS.map((p) => awg.indexOf(p.byAmpacity.size) - awg.indexOf(p.copper.size)), AWG_PAIRS.map(() => 2));
    near(AWG_MORE.min, 3.0, 0.05);
    near(AWG_MORE.max, 3.9, 0.05);
    for (const p of AWG_PAIRS) assert.equal(Math.round(shareOfCopper(p.byAmpacity, p.copper).weight), 48, p.copper.size);
  });

  it('the weights: 4/0 AWG copper 640 lb in 1,000 ft, as NIST lists it', () => {
    near(metalLbPerKft('4/0', 'Cu'), 640.5, 1);
    near(metalLbPerKft('4/0', 'Al') / metalLbPerKft('4/0', 'Cu'), AWG_CONSTANTS.aluminum_ECH19_density_g_cm3 / AWG_CONSTANTS.copper_density_g_cm3, 1e-12);
    assert.equal(MATCH_SIZES.length, 17);
    assert.equal(metalMatch('2000'), null);
  });

  it('the same size on DC and on AC', () => {
    near(RATIO.min, 1.641, 0.001);
    near(RATIO.max, 1.65, 0.001);
    near(AC_RATIO.heater, 1.59, 0.01);
    near(AC_RATIO.motor, 1.31, 0.01);
  });

  it('the feeder in both metals', () => {
    assert.deepEqual([RUN.copper, RUN.aluminum, RUN.copperFit, RUN.aluminumFit].map((r) => r.input.size), ['3', '1', '2', '1/0']);
    assert.deepEqual([RUN.copper, RUN.aluminum, RUN.copperFit, RUN.aluminumFit].map((r) => Math.round(r.vdPct * 100) / 100), [3.33, 3.37, 2.59, 2.68]);
  });

  it('the prices are the ones of the registry rows, and the last year is the estimate', () => {
    assert.equal(PRICE_YEAR, 2025);
    for (const [material, domain] of [['Cu', 'usgs-copper-price'], ['Al', 'usgs-aluminum-price']] as const) {
      const row = registry.find((r) => r.domain === domain);
      assert.equal(row?.status, 'verified');
      for (const year of PRICE_YEARS) assert.ok(row?.coverage.includes(`${year} ${metalCentsPerLb(material, year)}`), `${domain} ${year}`);
      assert.match(row?.coverage ?? '', /2025 \d+ \(estimated\)/);
      assert.ok(MATCH_DOMAINS.includes(domain));
    }
    near(aluminumPriceShare(), 36.7, 0.05);
    near(CENTS_PER_FT.copper, 197.4, 0.1);
    near(CENTS_PER_FT.aluminum, 35.05, 0.1);
    near(metalCentsPerFt('2/0', 'Cu'), CENTS_PER_FT.copper, 1e-12);
  });

  it('the 2017 rules, as read', () => {
    assert.deepEqual([ALLOY_2017.series, ALLOY_2017.solid, ALLOY_2017.strandedFrom, ALLOY_2017.strandedTo], ['AA-8000', ['12', '10', '8'], '8', '1000']);
    assert.deepEqual([DEVICES_2017.ratedToA, DEVICES_2017.marking, MOTOR_CONDUCTOR.pct], [20, 'CO/ALR', 125]);
  });
});

describe('the pages', () => {
  const added = ['/guides/voltage-drop-formula', '/guides/three-phase-voltage-drop', '/guides/copper-vs-aluminum-wire'];

  it('are on the route list, in the look, in the footer and in llms.txt', () => {
    for (const route of added) {
      assert.ok(ROUTES.some((r) => r.path === route), route);
      assert.ok(read('../src/components/layout/GuidesFrame.tsx').includes(`'${route}'`), route);
      assert.ok(read('../src/components/layout/Footer.tsx').includes(route), route);
      assert.ok(read('../public/llms.txt').includes(route), route);
    }
  });

  it('list the same source domains in the page map, the registry and /methodology', () => {
    const map = parseCsv(read('../research/page-map.csv')) as Record<string, string>[];
    for (const route of added) {
      const domains = (map.find((r) => r.slug === route)?.data_sources_all ?? '').split(';').sort();
      assert.deepEqual(METHODOLOGY_SECTIONS.filter((s) => s.citedOn.includes(route)).map((s) => s.domain).sort(), domains, route);
      assert.deepEqual(registry.filter((r) => r.pages_served.split(';').includes(route)).map((r) => r.domain).sort(), domains, route);
    }
  });

  it('are linked from the pages that lead to them', () => {
    const from: Record<string, string[]> = {
      '/guides/voltage-drop-formula': ['calculators/voltage-drop-calculator', 'guides/voltage-drop-chart', 'guides/nec-voltage-drop', 'calculators/ohms-law-calculator', 'calculators/low-voltage-calculator'],
      '/guides/three-phase-voltage-drop': ['calculators/voltage-drop-calculator', 'calculators/three-phase-calculator', 'guides/single-vs-three-phase', 'calculators/horsepower-to-amps-calculator', 'guides/voltage-drop-formula'],
      '/guides/copper-vs-aluminum-wire': ['calculators/voltage-drop-calculator', 'calculators/wire-resistance-calculator', 'guides/awg-wire-size-chart', 'guides/nec-table-310-16', 'guides/wire-size-for-200-amp', 'guides/wire-size-for-100-amp', 'calculators/service-entrance-calculator', 'guides/voltage-drop-formula'],
    };
    for (const [route, pages] of Object.entries(from)) for (const page of pages) assert.ok(read(`../src/app/${page}/page.tsx`).includes(`href="${route}`), `${page} links to ${route}`);
  });
});
