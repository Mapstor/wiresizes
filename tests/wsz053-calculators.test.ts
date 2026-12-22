// WSZ-053: the landscape lighting and resistor calculators. The five ways to wire a row of lights are solved a second time here
// as resistor networks (node by node, Gauss elimination); the published figures of voltagedropcalculator.org are held; and the
// pages are in every list they belong to.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import {
  LIGHT_LIMITS,
  LIGHT_SIZES,
  lightCableLimitA,
  lightChartSize,
  lightLongestRun,
  lightMinSize,
  lightRun,
  lightRunOk,
  lightShown,
  lightSizes,
  lightSpreadShare,
  lightWirings,
  lightsAtConstantPower,
} from '../src/lib/calculations/lighting-run';
import type { LightInput, LightRun } from '../src/lib/calculations/lighting-run';
import {
  dividerVolts,
  droppingResistor,
  e24Neighbours,
  parallelCircuit,
  readOhms,
  readResistors,
  seriesCircuit,
  shownNumber,
  siEntered,
  siValue,
} from '../src/lib/calculations/resistor-circuits';
import type { Quantity } from '../src/lib/calculations/resistor-circuits';
import { withUnit } from '../src/lib/calculations/format';
import { CHART_FT, CHART_WATTS, CROWDED, EXAMPLE, EXAMPLE_24, LOWEST_12, REACH, WIRED, raisedFirst } from '../src/lib/landscape-lighting-page';
import { DIVIDER, LED, LOWER, METER, MISSING, MIXED, PARALLEL, SERIES, SINGLE } from '../src/lib/resistor-page';
import { METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';
import { E12, E24 } from '../src/lib/verified/e-series';
import { LIGHTING_RULES } from '../src/lib/verified/nec-411';
import { table8R } from '../src/lib/verified/nec-ch9-table8';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const registry = parseCsv(read('../research/data-sources.csv')) as Record<string, string>[];
const near = (a: number, b: number, tol: number, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} against ${b}`);
const run = (patch: Partial<LightInput> = {}) => lightRun({ ...EXAMPLE.input, ...patch }) as LightRun;
const START = EXAMPLE.input;

/**
 * Voltages of a cable network: node 0 is the transformer at `supply`, every other node draws `amps[node]`, and `edges` join two
 * nodes with a length of cable. Solves G × V = I by elimination.
 */
function solve(supply: number, amps: number[], edges: [number, number, number][], ohmsPerFt: number): number[] {
  const n = amps.length;
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  m[0][0] = 1;
  m[0][n] = supply;
  for (let k = 1; k < n; k++) m[k][n] = -amps[k];
  for (const [a, b, ft] of edges) {
    const g = 1 / (ohmsPerFt * ft);
    for (const [p, q] of [
      [a, b],
      [b, a],
    ]) {
      if (p === 0) continue;
      m[p][p] += g;
      m[p][q] -= g;
    }
  }
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[pivot][c])) pivot = r;
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, k) => row[n] / row[k]);
}

describe('the lighting run', () => {
  it('gives the figures voltagedropcalculator.org published', () => {
    assert.deepEqual(
      EXAMPLE.lights.map((l) => l.volts.toFixed(2)),
      ['11.74', '11.51', '11.31', '11.14', '11.01', '10.91', '10.85', '10.81'],
    );
    near(EXAMPLE.dropV, 1.188, 1e-9);
    near(EXAMPLE.dropPct, 9.9, 1e-9);
    near(EXAMPLE.supplyNeededV, 13.188, 1e-9);
    assert.equal(EXAMPLE.lightFeet, 720);
    assert.deepEqual(
      lightSizes(START).map((r) => [r.input.size, r.last.volts.toFixed(2)]),
      [
        ['18', '7.23'],
        ['16', '9.01'],
        ['14', '10.12'],
        ['12', '10.81'],
        ['10', '11.26'],
        ['8', '11.53'],
      ],
    );
    near(run({ placement: 'end', firstFt: 160 }).dropV, 2.112, 1e-9);
    near(EXAMPLE_24.dropV, 0.594, 1e-9);
    near(EXAMPLE_24.dropPct, 2.475, 1e-9);
    near(raisedFirst, 12.93, 0.005);
  });

  it('the last light loses one current times the loop resistance times the distances added up', () => {
    for (const lights of [1, 2, 7, 40]) {
      for (const size of LIGHT_SIZES) {
        const r = run({ lights, size, watts: 0.7, firstFt: 13.5, gapFt: 6.25 });
        const feet = Array.from({ length: lights }, (_, k) => 13.5 + 6.25 * k).reduce((a, b) => a + b, 0);
        near(r.dropV, (0.7 / 12) * 2 * ((table8R(size, 'Cu') as number) / 1000) * feet, 1e-9, `${lights} on ${size}`);
        near(
          r.lossW,
          r.stretches.reduce((sum, s) => sum + s.amps * s.dropV, 0),
          1e-12,
        );
      }
    }
    // spread evenly, n lights lose (n + 1) ÷ 2n of what they lose at the far end
    near(EXAMPLE.dropV / run({ placement: 'end', firstFt: 160 }).dropV, lightSpreadShare(8), 1e-12);
  });

  it('five ways to wire the lights agree with a node-by-node solution of each network', () => {
    for (const patch of [
      {},
      { lights: 3, watts: 12, firstFt: 35, gapFt: 9 },
      { lights: 7, watts: 4, firstFt: 60, gapFt: 15, size: '10' as const },
      { lights: 20, watts: 2, firstFt: 5, gapFt: 7, supplyV: 14 },
    ]) {
      const input = { ...START, ...patch };
      const r = lightRun(input) as LightRun;
      const n = input.lights;
      const x = r.lights.map((l) => l.ft);
      const near_ = Math.ceil(n / 2);
      const middle = (x[0] + x[n - 1]) / 2;
      const amps = [0, ...x.map(() => r.ampsEach)];
      const row = (from: number, to: number): [number, number, number][] =>
        Array.from({ length: to - from }, (_, k) => [from + k + 1, from + k + 2, x[from + k + 1] - x[from + k]]);
      const networks: Record<string, () => number[]> = {
        run: () => solve(input.supplyV, amps, [[0, 1, x[0]], ...row(0, n - 1)], r.loopOhmsPerFt).slice(1),
        two: () =>
          solve(input.supplyV, amps, [[0, 1, x[0]], ...row(0, near_ - 1), [0, near_ + 1, x[near_]], ...row(near_, n - 1)], r.loopOhmsPerFt).slice(1),
        // the feed meets the row between two lights, or at the middle light of an odd number
        tee: () => {
          if (n % 2) return solve(input.supplyV, amps, [[0, (n + 1) / 2, middle], ...row(0, n - 1)], r.loopOhmsPerFt).slice(1);
          const half = n / 2;
          const joined = row(0, n - 1).filter(([a]) => a !== half);
          return solve(
            input.supplyV,
            [...amps, 0],
            [[0, n + 1, middle], ...joined, [half, n + 1, middle - x[half - 1]], [half + 1, n + 1, x[half] - middle]],
            r.loopOhmsPerFt,
          ).slice(1, n + 1);
        },
        loop: () => solve(input.supplyV, amps, [[0, 1, x[0]], ...row(0, n - 1), [n, 0, x[n - 1]]], r.loopOhmsPerFt).slice(1),
        each: () =>
          solve(
            input.supplyV,
            amps,
            x.map((ft, k) => [0, k + 1, ft]),
            r.loopOhmsPerFt,
          ).slice(1),
      };
      for (const w of lightWirings(input) ?? []) {
        const solved = networks[w.wiring]();
        w.volts.forEach((v, k) => near(v, solved[k], 1e-8, `${w.wiring}, light ${k + 1} of ${n}`));
      }
      assert.equal(lightWirings(input)?.length, 5);
    }
    assert.deepEqual(
      Object.values(WIRED).map((w) => [w.wiring, w.lowestV.toFixed(2), w.spreadV.toFixed(2), w.cableFt]),
      [
        ['run', '10.81', '0.92', 160],
        ['two', '11.14', '0.73', 240],
        ['tee', '10.55', '0.20', 230],
        ['loop', '11.36', '0.45', 320],
        ['each', '11.74', '0.23', 720],
      ],
    );
    assert.equal(lightWirings({ ...START, lights: 2 }), null);
    assert.equal(lightWirings({ ...START, placement: 'end' }), null);
  });

  it('drivers that hold their watts settle where every light’s volts times amps is its watts', () => {
    const volts = lightsAtConstantPower(START) as number[];
    const again = solve(
      12,
      [0, ...volts.map((v) => 5 / v)],
      volts.map((_, k) => [k, k + 1, 20]),
      EXAMPLE.loopOhmsPerFt,
    ).slice(1);
    volts.forEach((v, k) => near(v, again[k], 1e-6));
    assert.ok(volts[7] < EXAMPLE.last.volts);
    assert.equal(lightsAtConstantPower({ ...START, watts: 30 }), null, 'no steady state left');
  });

  it('a size has to carry the current too', () => {
    assert.deepEqual(LIGHT_SIZES.map(lightCableLimitA), [5.6, 8, 15, 20, 30, 40]);
    const short = run({ lights: 1, watts: 100, firstFt: 5, size: '16' });
    assert.equal(short.carries, false);
    assert.ok(short.last.volts > 11.5);
    assert.equal(lightMinSize(short.input, 10.8)?.input.size, '14');
    assert.equal(run({ lights: 1, watts: 96, size: '16' }).carries, true, '8 A exactly');
    assert.ok(lightRunOk(EXAMPLE, 10.81) && !lightRunOk(EXAMPLE, 10.82), 'compared as shown');
  });

  it('refuses what the form refuses', () => {
    for (const patch of [
      { supplyV: 5.9 },
      { supplyV: 30.1 },
      { lights: 0 },
      { lights: 41 },
      { lights: 2.5 },
      { watts: 0 },
      { watts: 301 },
      { firstFt: 0.5 },
      { firstFt: 1001 },
      { gapFt: 501 },
      { size: '6' as const },
      { system: 48 as never },
      { firstFt: Number.NaN },
    ]) {
      assert.equal(lightRun({ ...START, ...patch }), null, JSON.stringify(patch));
    }
    assert.ok(lightRun({ ...START, lights: 1, gapFt: 0 }), 'one light needs no spacing');
    assert.equal(LIGHT_LIMITS.supplyV[1], LIGHTING_RULES.acV);
  });
});

describe('the lighting page', () => {
  it('its chart: the smallest size that works, and no smaller one', () => {
    for (const watts of CHART_WATTS) {
      for (const ft of CHART_FT) {
        const size = lightChartSize(12, watts, ft, LOWEST_12);
        for (const s of LIGHT_SIZES) {
          const r = lightRun({
            system: 12,
            supplyV: 12,
            size: s,
            placement: 'along',
            lights: 8,
            watts: watts / 8,
            firstFt: ft / 8,
            gapFt: ft / 8,
          }) as LightRun;
          const works = r.carries && lightShown(r.last.volts) >= LOWEST_12;
          if (size !== null && LIGHT_SIZES.indexOf(s) < LIGHT_SIZES.indexOf(size)) assert.ok(!works, `${watts} W, ${ft} ft, ${s}`);
          if (s === size) assert.ok(works, `${watts} W, ${ft} ft, ${s}`);
          if (size === null) assert.ok(!works);
        }
      }
    }
  });

  it('its reading rules err on the safe side', () => {
    for (const watts of [25, 50, 75, 100, 150]) {
      for (const ft of CHART_FT) {
        const twice = lightChartSize(12, watts * 2, ft, LOWEST_12);
        if (twice)
          assert.ok(
            lightRunOk(
              lightRun({ system: 12, supplyV: 12, size: twice, placement: 'end', lights: 8, watts: watts / 8, firstFt: ft, gapFt: 1 }) as LightRun,
              LOWEST_12,
            ),
            `${watts} W at ${ft} ft`,
          );
      }
    }
    for (const watts of CHART_WATTS) {
      for (const ft of CHART_FT) {
        const size = lightChartSize(12, watts, ft, LOWEST_12);
        const at24 = lightChartSize(24, watts, ft * 4, 21.6);
        if (size) assert.ok(at24 !== null && LIGHT_SIZES.indexOf(at24) <= LIGHT_SIZES.indexOf(size), `${watts} W, ${ft} ft`);
      }
    }
  });

  it('its sentences: reach, sizes, the crowded cell and Article 411', () => {
    assert.deepEqual([REACH.awg12, REACH.awg10, REACH.size100, REACH.size50], [64, 103, '10', '12']);
    assert.ok((lightLongestRun(12, 50, '12', LOWEST_12) as number) >= 2 * REACH.awg12);
    assert.ok((lightLongestRun(24, 100, '12', 21.6) as number) >= 4 * REACH.awg12);
    assert.deepEqual([CROWDED.size, CROWDED.thinner], ['14', '16']);
    assert.deepEqual(
      [LIGHTING_RULES.acV, LIGHTING_RULES.dcV, LIGHTING_RULES.wetAcV, LIGHTING_RULES.wetDcV, LIGHTING_RULES.outputA, LIGHTING_RULES.branchA],
      [30, 60, 15, 30, 25, 20],
    );
    const row = registry.find((r) => r.domain === 'nec-411');
    assert.match(row?.coverage ?? '', /30 V ac or 60 V dc.*15 V ac or 30 V dc.*25 A.*20 A/);
  });
});

const text = (v: number, q: Quantity) => {
  const s = siValue(v, q);
  return withUnit(s.v, s.unit, s.format);
};

describe('the resistor calculator', () => {
  it('gives the figures voltagedropcalculator.org published', () => {
    assert.deepEqual([text(SERIES.totalAmps, 'A'), ...SERIES.each.map((r) => text(r.volts, 'V'))], ['18.5 mA', '1.85 V', '4.06 V', '6.09 V']);
    assert.deepEqual(
      SERIES.each.map((r) => text(r.afterV, 'V')),
      ['10.15 V', '6.09 V', '0 V'],
    );
    const same = parallelCircuit(12, [100, 220, 330]);
    assert.ok(same);
    assert.deepEqual(
      [...same.each.map((r) => text(r.amps, 'A')), text(same.totalAmps, 'A'), text(same.totalOhms, 'Ω')],
      ['120 mA', '54.5 mA', '36.4 mA', '211 mA', '56.9 Ω'],
    );
    assert.deepEqual([...PARALLEL.each.map((r) => text(r.amps, 'A')), text(PARALLEL.totalOhms, 'Ω')], ['3.00 A', '2.00 A', '1.00 A', '2.00 Ω']);
    assert.deepEqual([MIXED.pairOhms, text(MIXED.amps, 'A'), text(MIXED.firstV, 'V'), text(MIXED.pairV, 'V')], [3, '2.40 A', '4.80 V', '7.20 V']);
    assert.deepEqual([DIVIDER.open, DIVIDER.loaded], [6, 4]);
    assert.deepEqual([text(LOWER.ohms, 'Ω'), text(LOWER.watts, 'W'), LOWER.nearest.map((n) => n.ohms)], ['85.0 Ω', '34.0 mW', [82, 91]]);
    assert.deepEqual(
      LOWER.curve.map((c) => text(c.loadV, 'V')),
      ['5.00 V', '4.15 V', '3.30 V', '2.45 V'],
    );
    assert.deepEqual([text(LED.ohms, 'Ω'), ...LED.nearest.map((n) => `${n.ohms} ${text(n.amps, 'A')}`)], ['440 Ω', '430 20.5 mA', '470 18.7 mA']);
    near(SINGLE.volts, 9.4, 1e-12);
    near(MISSING.ohms, 3300, 1e-6);
  });

  it('drops add up in series, currents in parallel, and the heat to what the source gives', () => {
    for (const list of [[1], [5, 7], [1e3, 2.2e3, 4.7e3, 10, 470], [0.1, 1e7], Array.from({ length: 10 }, (_, k) => (k + 1) ** 3)]) {
      const s = seriesCircuit(9, list);
      const p = parallelCircuit(9, list);
      assert.ok(s && p);
      near(
        s.each.reduce((sum, r) => sum + r.volts, 0),
        9,
        1e-9,
      );
      near(s.each[list.length - 1].afterV, 0, 1e-9);
      near(p.each.reduce((sum, r) => sum + r.amps, 0) / p.totalAmps, 1, 1e-9);
      assert.ok(list.length === 1 || p.totalOhms < Math.min(...list));
      for (const c of [s, p]) {
        near(c.each.reduce((sum, r) => sum + r.watts, 0) / c.totalWatts, 1, 1e-9);
        for (const r of c.each) near(r.volts, r.amps * r.ohms, 1e-9 * 9);
      }
    }
    for (const bad of [[], [0], [-5], [0.05], [1.1e7], [Number.NaN], new Array<number>(11).fill(1)])
      assert.equal(seriesCircuit(9, bad), null, JSON.stringify(bad));
    assert.equal(seriesCircuit(0, [1]), null);
    assert.equal(droppingResistor({ kind: 'device', supplyV: 5, loadV: 5, amps: 0.02 }), null);
  });

  it('reads resistor lists the way people type them', () => {
    const cases: [string, number[]][] = [
      ['100, 220, 330', [100, 220, 330]],
      ['100,220,330', [100, 220, 330]],
      ['100 220 330', [100, 220, 330]],
      ['4.7k, 1M; 330R', [4700, 1e6, 330]],
      ['4k7 2.2 kΩ 470 ohms', [4700, 2200, 470]],
      ['4,700', [4700]],
      ['10,000, 22,000', [10000, 22000]],
      ['0.47 M', [470000]],
      ['100,', [100]],
      ['', []],
    ];
    for (const [typed, want] of cases) assert.deepEqual(readResistors(typed), want, typed);
    for (const bad of ['5m', 'abc', '1.2.3', '4.7k7', '1e3', '-5']) assert.ok(Number.isNaN(readOhms(bad)), bad);
  });

  it('finds the E24 neighbours in every decade', () => {
    assert.equal(E24.length, 24);
    assert.ok(E12.every((v) => E24.includes(v)));
    for (const decade of [-1, 0, 1, 3, 5]) {
      E24.forEach((m, k) => {
        const v = Number(`${m}e${decade}`);
        assert.deepEqual(e24Neighbours(v), [v]);
        const next = k === 23 ? Number(`100e${decade}`) : Number(`${E24[k + 1]}e${decade}`);
        const [below, above] = e24Neighbours((v + next) / 2);
        near(below / v, 1, 1e-12);
        near(above / next, 1, 1e-12);
      });
    }
  });

  it('shows values with the prefix that suits them', () => {
    assert.deepEqual(
      [0.9996, 0.00999, 12, 1000].map((v) => text(v, 'V')),
      ['1.00 V', '9.99 mV', '12.00 V', '1,000.00 V'],
    );
    assert.deepEqual(
      [1e-9, 2.5e-7, 0.02, 3].map((v) => text(v, 'A')),
      ['1.00 nA', '250 nA', '20.0 mA', '3.00 A'],
    );
    assert.deepEqual(
      [0.05, 56.9, 999.7, 1.5e6].map((v) => text(v, 'Ω')),
      ['0.0500 Ω', '56.9 Ω', '1.00 kΩ', '1.50 MΩ'],
    );
    assert.deepEqual(
      [4700, 1e6, 0.5].map((v) => {
        const s = siEntered(v, 'Ω');
        return withUnit(s.v, s.unit, s.format);
      }),
      ['4.7 kΩ', '1 MΩ', '0.5 Ω'],
    );
    assert.equal(shownNumber(0.0184615, 'A'), 0.0185);
    assert.equal(text(1e-15, 'W'), '0 W');
  });

  it('the meter example is the handbook’s', () => {
    assert.equal(METER.stands, 110);
    near(METER.reads, 108.9, 0.2);
    near(dividerVolts(220, 1e5, 1e5, 1 / (1 / METER.meterOhms)), METER.reads, 1e-9);
    assert.match(registry.find((r) => r.domain === 'doe-test-instruments')?.coverage ?? '', /110 V stand, a 4\.4 megohm meter reads 108\.9 V/);
    const e = registry.find((r) => r.domain === 'e-series')?.coverage ?? '';
    assert.ok(e.includes(E24.join(' ')) && e.includes(E12.join(' ')));
  });
});

describe('the pages', () => {
  const added = ['/calculators/landscape-lighting-voltage-drop-calculator', '/calculators/resistor-voltage-drop-calculator'];

  it('are on the route list, in the footer and in llms.txt', () => {
    for (const route of added) {
      assert.ok(
        ROUTES.some((r) => r.path === route),
        route,
      );
      assert.ok(read('../src/components/layout/Footer.tsx').includes(route), route);
      assert.ok(read('../public/llms.txt').includes(route), route);
    }
  });

  it('list the same source domains in the page map, the registry and /methodology', () => {
    const map = parseCsv(read('../research/page-map.csv')) as Record<string, string>[];
    for (const route of added) {
      const domains = (map.find((r) => r.slug === route)?.data_sources_all ?? '').split(';').sort();
      assert.deepEqual(
        METHODOLOGY_SECTIONS.filter((s) => s.citedOn.includes(route))
          .map((s) => s.domain)
          .sort(),
        domains,
        route,
      );
      assert.deepEqual(
        registry
          .filter((r) => r.pages_served.split(';').includes(route))
          .map((r) => r.domain)
          .sort(),
        domains,
        route,
      );
    }
  });

  it('are linked from the pages that lead to them', () => {
    const from: Record<string, string[]> = {
      [added[0]]: [
        'calculators/voltage-drop-calculator',
        'calculators/low-voltage-calculator',
        'guides/nec-voltage-drop',
        'calculators/resistor-voltage-drop-calculator',
      ],
      [added[1]]: ['calculators/ohms-law-calculator', 'guides/voltage-drop-formula', 'methodology'],
    };
    for (const [route, pages] of Object.entries(from))
      for (const page of pages) assert.ok(read(`../src/app/${page}/page.tsx`).includes(`href="${route}"`), `${page} links to ${route}`);
  });

  it('their drawings hold still under reduced motion', () => {
    const css = read('../src/app/globals.css');
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.night-flow,\s*\.stairs-charge \{\s*display: none;/);
    const moving = css.slice(
      css.indexOf('@media (prefers-reduced-motion: no-preference) {\n  .viz-grow-once'),
      css.indexOf('/* The glints and the charge show movement only'),
    );
    for (const rule of ['.night-pop', '.night-light', '.night-cable', '.night-flow', '.stairs-charge']) assert.ok(moving.includes(`  ${rule}`), rule);
  });
});
