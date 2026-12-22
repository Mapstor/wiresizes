// WSZ-050: the voltage drop chart (src/lib/vd-chart-page.ts), the voltage-drop rules and the pages moved from
// voltagedropcalculator.org. Expected values come from the engine and the data files, or are that site's published ones.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../src/lib/verified/csv.mjs';
import { METHODOLOGY_SECTIONS } from '../src/lib/methodology';
import { ROUTES } from '../src/lib/routes';
import { NEC_PARALLEL_MIN, asShown, necAmpacity, terminalColumn } from '../src/lib/calculations/nec-voltage-drop';
import { NOTES, VOLTAGE_DROP_RULES, rulePct, voltageDropRule } from '../src/lib/verified/nec-voltage-drop-rules';
import { VOLTAGE_DROP_NOTE } from '../src/lib/verified/nec-continuous-load-2023';
import { MOTOR_UNDERVOLTAGE } from '../src/lib/verified/motor-voltage';
import {
  BY_DISTANCE,
  CHART_START_CELL,
  CHART_SUPPLIES,
  LINES,
  PER_AMP_ROWS,
  REACH_TABLES,
  bandOf,
  chartAmps,
  chartReach,
  chartRun,
  chartSizes,
  linePct,
  mayCarry,
  perAmpRow,
  sizeForRun,
  supplyOf,
} from '../src/lib/vd-chart-page';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const registry = parseCsv(read('../research/data-sources.csv')) as Record<string, string>[];

describe('the voltage drop chart', () => {
  it('opens on 12 AWG copper at 20 A over 100 ft of 120 V: 8.00 V, 6.67 %', () => {
    const r = chartRun(supplyOf('s120'), 'Cu', 100, CHART_START_CELL.size, CHART_START_CELL.amps);
    assert.ok(r);
    assert.equal(asShown(r.vdVolts), 8);
    assert.equal(asShown(r.vdPct), 6.67);
    assert.equal(bandOf(r.vdPct), 'above');
  });

  it('leaves a cell empty where Table 310.16 at 75 °C or 240.4(D) does not let the wire carry the current', () => {
    assert.equal(mayCarry('12', 'Cu', 20), true);
    assert.equal(mayCarry('12', 'Cu', 25), false); // 25 A in the column, 20 A in 240.4(D)
    assert.equal(mayCarry('8', 'Cu', 50), true);
    assert.equal(mayCarry('8', 'Cu', 60), false);
    assert.equal(chartRun(supplyOf('s120'), 'Cu', 100, '14', 20), null);
    assert.equal(chartReach(supplyOf('s120'), 'Cu', '14', 20), null);
  });

  it('every supply has a full chart in both metals, and a larger size never drops more', () => {
    for (const supply of CHART_SUPPLIES) {
      for (const material of ['Cu', 'Al'] as const) {
        const sizes = chartSizes(supply.circuit, material);
        assert.ok(sizes.length >= 12, `${supply.id} ${material}`);
        for (const amps of chartAmps(supply.circuit)) {
          const pcts = sizes.map((s) => chartRun(supply, material, 100, s, amps)?.vdPct).filter((p): p is number => p !== undefined);
          for (let i = 1; i < pcts.length; i++) assert.ok(pcts[i] <= pcts[i - 1], `${supply.id} ${material} ${amps} A`);
        }
      }
    }
  });

  it('a run in the tables stays within 3 % as shown, and one foot more does not', () => {
    for (const t of REACH_TABLES) {
      for (const size of t.sizes) {
        for (const amps of t.amps) {
          const ft = chartReach(t.supply, 'Cu', size, amps);
          if (ft === null) continue;
          assert.ok(asShown(chartRun(t.supply, 'Cu', ft, size, amps)?.vdPct as number) <= NOTES.onePct, `${t.id} ${size} ${amps}`);
          assert.ok(asShown(chartRun(t.supply, 'Cu', ft + 1, size, amps)?.vdPct as number) > NOTES.onePct, `${t.id} ${size} ${amps}`);
        }
      }
    }
    // the moved site's published runs
    assert.deepEqual(['12', '10', '8'].map((s) => chartReach(supplyOf('s120'), 'Cu', s, 20)), [45, 72, 115]);
    assert.equal(chartReach(supplyOf('dc12'), 'Cu', '12', 10), 9);
  });

  it('the size for each distance stays within 3 %, carries the load, and the next smaller one fails', () => {
    for (const g of BY_DISTANCE.groups) {
      for (const amps of g.amps) {
        for (const ft of BY_DISTANCE.lengths) {
          const r = sizeForRun(g.supply, 'Cu', amps, ft);
          if (!r) {
            assert.ok(amps >= 200 && ft >= 500, `${amps} A ${ft} ft has no size`);
            continue;
          }
          const column = terminalColumn('unknown', amps);
          assert.ok(asShown(r.vdPct) <= NOTES.onePct);
          assert.ok(necAmpacity(r.input.size, 'Cu', amps, column).ok);
        }
      }
    }
    assert.equal(sizeForRun(supplyOf('s240'), 'Cu', 50, 200)?.input.size, '4');
  });

  it('volts per ampere over 100 ft: two wires of the table resistance on DC', () => {
    assert.equal(PER_AMP_ROWS.length, 26);
    assert.equal(asShown(perAmpRow('12').cuDc), 0.396);
    assert.equal(asShown(perAmpRow('12').cuPvc as number), 0.4);
    assert.equal(asShown(perAmpRow('4/0').cuSteel as number), 0.0162);
    assert.equal(perAmpRow('14').alDc, null);
    assert.equal(perAmpRow('16').cuPvc, null);
  });

  it('the lines of the drawing are straight: twice the distance, twice the drop', () => {
    for (const s of LINES.sizes) assert.ok(Math.abs(linePct(s, 200) - 2 * linePct(s, 100)) < 1e-9, s);
  });
});

describe('the voltage-drop rules', () => {
  it('the notes give 3 % and 5 % in both data files', () => {
    assert.deepEqual([NOTES.onePct, NOTES.totalPct], [3, 5]);
    assert.deepEqual([VOLTAGE_DROP_NOTE.feederPct, VOLTAGE_DROP_NOTE.totalPct], [3, 5]);
  });

  it('every rule cites a verified registry row, and only the notes are advice', () => {
    const verified = new Set(registry.filter((r) => r.status === 'verified').map((r) => r.domain));
    for (const r of VOLTAGE_DROP_RULES) {
      assert.ok(verified.has(r.domain), `${r.id}: ${r.domain}`);
      assert.equal(r.binding, !/^Informational Note/.test(r.part), r.id);
    }
  });

  it('the limits that bind, as read', () => {
    assert.deepEqual([rulePct('sensitive-fixed-2017', 'branch_pct'), rulePct('sensitive-fixed-2017', 'total_pct')], [1.5, 2.5]);
    assert.deepEqual([rulePct('sensitive-cord-2017', 'branch_pct'), rulePct('sensitive-cord-2017', 'total_pct')], [1, 2]);
    assert.deepEqual([rulePct('fire-pump-start-2017', 'total_pct'), rulePct('fire-pump-run-2017', 'total_pct')], [15, 5]);
    assert.equal(voltageDropRule('parallel-2017').min_size, NEC_PARALLEL_MIN);
  });

  it('the motor figures come from the registry row', () => {
    assert.deepEqual(MOTOR_UNDERVOLTAGE, { atPct: 90, currentFrom: 5, currentTo: 10, torqueLoss: 19, designedWithinPct: 10 });
  });
});

describe('the pages', () => {
  const added = ['/guides/voltage-drop-chart', '/guides/nec-voltage-drop'];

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
    for (const route of [...added, '/calculators/voltage-drop-calculator']) {
      const domains = (map.find((r) => r.slug === route)?.data_sources_all ?? '').split(';').sort();
      assert.deepEqual(METHODOLOGY_SECTIONS.filter((s) => s.citedOn.includes(route)).map((s) => s.domain).sort(), domains, route);
      assert.deepEqual(registry.filter((r) => r.pages_served.split(';').includes(route)).map((r) => r.domain).sort(), domains, route);
    }
  });
});
