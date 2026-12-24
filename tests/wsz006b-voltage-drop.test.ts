// The voltage drop of the circuits the guides and calculators size (src/lib/calculations/voltage-drop.ts): its drops, its
// lengths and its size search, on the basis of the voltage drop calculator and chart since WSZ-059. Golden values come
// from research/golden-cases.json, never typed here. (Until WSZ-059 this file covered the path of the older voltage drop
// calculator, which left the site in WSZ-050.)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import golden from '../research/golden-cases.json';
import type { Material, SizeKey } from '../src/lib/verified/awg';
import { areaCmil } from '../src/lib/verified/awg';
import { TABLE_310_16_SIZES } from '../src/lib/verified/nec-310-16';
import { decimalsAtSig } from '../src/lib/calculations/format';
import { fromRealPower, isPowerError } from '../src/lib/calculations/power';
import { asShown, necDrop, necDropSizes, necLongestRun } from '../src/lib/calculations/nec-voltage-drop';
import { chartReach, supplyOf } from '../src/lib/vd-chart-page';
import {
  RESISTANCE_TEMP_C,
  dropRow,
  dropRun,
  lengthForDrop,
  meetsDropTarget,
  parallelEquivalent,
  sizeForDrop,
  voltageDrop,
  voltageDropSizes,
} from '../src/lib/calculations/voltage-drop';
import { resistanceAt } from '../src/lib/calculations/resistance';
import { VOLTAGE_DROP_NOTE } from '../src/lib/verified/nec-continuous-load-2023';

interface VdCase {
  group: string;
  name: string;
  inputs: { size: SizeKey; material: Material; amps: number; length_ft_one_way: number; volts: number; phase: number; conductor_temp_c: number };
  expected: { vd_volts: number; vd_percent: number };
  tolerance: { vd_volts: number; vd_percent: number };
}

interface ParallelCase {
  group: string;
  name: string;
  inputs: { size: SizeKey; sets: number };
  expected: { total_cmil: number; smallest_single_size_at_least: SizeKey };
  tolerance: { total_cmil: number };
}

const all = golden.cases as unknown as { group: string }[];
const vdCases = all.filter((c) => c.group === 'voltage-drop') as unknown as VdCase[];
const parallelCases = all.filter((c) => c.group === 'parallel') as unknown as ParallelCase[];
const PCT = VOLTAGE_DROP_NOTE.feederPct;

const base = (c: VdCase) => ({
  size: c.inputs.size,
  material: c.inputs.material,
  amps: c.inputs.amps,
  lengthFt: c.inputs.length_ft_one_way,
  volts: c.inputs.volts,
  phase: c.inputs.phase === 3 ? ('three' as const) : ('single' as const),
});

describe('the drop of a circuit: golden cases', () => {
  it('the voltage-drop group has cases', () => assert.ok(vdCases.length >= 6, `${vdCases.length} cases`));
  for (const c of vdCases) {
    it(c.name, () => {
      assert.equal(c.inputs.conductor_temp_c, RESISTANCE_TEMP_C);
      const run = dropRun(base(c));
      const tool = voltageDrop(base(c));
      assert.ok(run && tool, 'a result');
      assert.ok(Math.abs(run.vdVolts - c.expected.vd_volts) <= c.tolerance.vd_volts, `${run.vdVolts} vs ${c.expected.vd_volts}`);
      assert.ok(Math.abs(run.vdPct - c.expected.vd_percent) <= c.tolerance.vd_percent, `${run.vdPct} vs ${c.expected.vd_percent}`);
      assert.ok(Math.abs(run.vdVolts - tool.vdVolts) < 1e-12, 'the guides and the calculators agree');
      assert.ok(Math.abs(tool.loadVolts - (c.inputs.volts - tool.vdVolts)) < 1e-12);
    });
  }
  it('it is the voltage drop calculator at its opening settings: PVC conduit, power factor not known, 75 °C', () => {
    for (const c of vdCases) {
      const { phase, ...rest } = base(c);
      const d = necDrop({ ...rest, circuit: phase === 'three' ? 'three' : 'single' });
      const run = dropRun(base(c));
      assert.ok(d && run);
      assert.equal(run.vdVolts, d.vdVolts);
    }
  });
  it('a drop is never below that of the solid wire it was worked out with before', () => {
    for (const material of ['Cu', 'Al'] as Material[]) {
      for (const size of voltageDropSizes(material)) {
        const z = voltageDrop({ size, material, amps: 1, lengthFt: 1000, volts: 240, phase: 'single' })?.ohmsPer1000ft as number;
        const solid = resistanceAt(size, material, RESISTANCE_TEMP_C) as number;
        assert.ok(z > solid, `${size} ${material}: ${z} Ω, solid ${solid} Ω`);
      }
    }
  });
});

describe('the drop of a circuit: sizes', () => {
  it('Table 9’s sizes: copper from 14 AWG, aluminum from 12 AWG, to 1000 kcmil', () => {
    assert.deepEqual(voltageDropSizes('Cu'), necDropSizes('single', 'Cu'));
    assert.equal(voltageDropSizes('Cu')[0], '14');
    assert.equal(voltageDropSizes('Al')[0], '12');
    for (const m of ['Cu', 'Al'] as Material[]) assert.equal(voltageDropSizes(m).at(-1), '1000');
  });
  it('a size the table skips takes the next smaller row, so its drop is a little high, never low', () => {
    assert.equal(dropRow('700', 'Cu'), '600');
    assert.equal(dropRow('800', 'Al'), '750');
    assert.equal(dropRow('900', 'Al'), '750');
    assert.equal(dropRow('2000', 'Cu'), '1000');
    assert.equal(dropRow('14', 'Al'), null);
    assert.equal(dropRow('16', 'Cu'), null);
    for (const m of ['Cu', 'Al'] as Material[]) {
      for (const size of TABLE_310_16_SIZES) {
        const row = dropRow(size, m);
        if (row !== null) assert.ok(areaCmil(row) <= areaCmil(size), `${size} ${m} takes the ${row} row`);
      }
    }
  });
  it('the search finds the first size that meets the target, and none below it does', () => {
    const input = { material: 'Cu' as Material, amps: 20, lengthFt: 100, volts: 120, phase: 'single' as const };
    const found = sizeForDrop({ ...input, size: '12' }, PCT);
    assert.ok(meetsDropTarget(found.result.vdPct, PCT));
    const sizes = voltageDropSizes('Cu');
    for (const size of sizes.slice(sizes.indexOf('12'), sizes.indexOf(found.size))) {
      assert.ok(!meetsDropTarget((voltageDrop({ ...input, size }) as NonNullable<ReturnType<typeof voltageDrop>>).vdPct, PCT), size);
    }
    // nothing meets this one: the search ends at the table's last size
    const none = sizeForDrop({ ...input, size: '12', amps: 400, lengthFt: 2000 }, 1);
    assert.equal(none.size, '1000');
    assert.ok(!meetsDropTarget(none.result.vdPct, 1));
    // a start above the last size stays where it is
    assert.equal(sizeForDrop({ ...input, size: '1250', amps: 400, lengthFt: 2000 }, 1).size, '1250');
    assert.equal(sizeForDrop({ ...input, size: '12' }, Infinity).size, '12');
  });
  it('a target is met when the shown percent meets it', () => {
    assert.ok(meetsDropTarget(3.004, 3));
    assert.ok(!meetsDropTarget(3.006, 3));
  });
  it('the parallel group has cases', () => assert.ok(parallelCases.length >= 3));
  for (const c of parallelCases) {
    it(c.name, () => {
      const eq = parallelEquivalent(c.inputs.size, c.inputs.sets);
      assert.ok(Math.abs(eq.totalCmil - c.expected.total_cmil) <= c.tolerance.total_cmil);
      assert.equal(eq.smallestSingleSize, c.expected.smallest_single_size_at_least);
    });
  }
});

describe('the drop of a circuit: lengths', () => {
  it('the guides’ lengths are the voltage drop chart’s, to the foot', () => {
    const s240 = supplyOf('s240');
    const s120 = supplyOf('s120');
    const rows = [
      ['6', 50, 240, s240],
      ['8', 50, 240, s240],
      ['10', 30, 240, s240],
      ['12', 20, 120, s120],
      ['14', 15, 120, s120],
      ['4', 60, 240, s240],
    ] as const;
    for (const [size, amps, volts, supply] of rows) {
      assert.equal(lengthForDrop({ size, material: 'Cu', amps, volts }, PCT), chartReach(supply, 'Cu', size, amps), `${size} AWG at ${amps} A`);
    }
  });
  it('a length is in whole feet, and one foot more is above the target', () => {
    for (const c of vdCases) {
      const { lengthFt: _l, ...rest } = base(c);
      void _l;
      const ft = lengthForDrop(rest, PCT) as number;
      assert.ok(Number.isInteger(ft));
      assert.ok(asShown((dropRun({ ...rest, lengthFt: ft }) as { vdPct: number }).vdPct) <= PCT);
      assert.ok(asShown((dropRun({ ...rest, lengthFt: ft + 1 }) as { vdPct: number }).vdPct) > PCT);
      const { phase, ...circuit } = rest;
      assert.equal(ft, necLongestRun({ ...circuit, circuit: phase === 'three' ? 'three' : 'single' }, PCT));
    }
  });
  it('the informational note reads 3 % and 5 % from the data file', () => {
    assert.equal(VOLTAGE_DROP_NOTE.feederPct, 3);
    assert.equal(VOLTAGE_DROP_NOTE.totalPct, 5);
  });
});

describe('figures shared with other calculators', () => {
  it('decimalsAtSig: the load voltage keeps the drop\'s decimals', () => {
    assert.equal(decimalsAtSig(3.094, 3), 2);
    assert.equal(decimalsAtSig(3.0073, 4), 3);
    assert.equal(decimalsAtSig(0.0123, 3), 3);
    assert.equal(decimalsAtSig(0, 3), 0);
    assert.equal(decimalsAtSig(123.4, 3), 0);
  });
  it('a load in watts becomes a current through the power engine', () => {
    const r = fromRealPower({ watts: 1500, volts: 120, circuit: 'single', pf: 1 });
    assert.ok(!isPowerError(r));
    assert.equal(r.amps, 12.5);
  });
});
