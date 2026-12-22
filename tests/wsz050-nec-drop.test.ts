// WSZ-050: the NEC Chapter 9 voltage drop engine moved from voltagedropcalculator.org. The cases in
// research/nec-voltage-drop-cases.json are that site's reference cases (its own reference engine, tolerance 0.1 %).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import cases from '../research/nec-voltage-drop-cases.json';
import {
  asShown,
  belowParallelMin,
  necAmpacity,
  necDrop,
  necDropSizes,
  necImpedance,
  necLongestRun,
  necMaxLength,
  necMinSize,
  necNeighbours,
  shownRun,
} from '../src/lib/calculations/nec-voltage-drop';
import type { NecCircuit, NecPf } from '../src/lib/calculations/nec-voltage-drop';
import { TABLE_8_ROWS, TABLE_8_SOLID } from '../src/lib/verified/nec-ch9-table8';
import { TABLE_9_ROWS } from '../src/lib/verified/nec-ch9-table9';
import type { Raceway } from '../src/lib/verified/nec-ch9-table9';
import { AWG_CONSTANTS } from '../src/lib/verified/awg';
import { table31016 } from '../src/lib/verified/nec-310-16';

interface CaseInput {
  id?: string;
  system: string;
  volts: number;
  amps: number;
  length_ft?: number;
  mat: string;
  size?: string;
  raceway?: string;
  pf?: number | string;
  t?: number;
  sets?: number;
  solid?: boolean;
  target_pct?: number;
  ampacity_col?: number;
}

const CIRCUIT: Record<string, NecCircuit> = { dc: 'dc', '1ph': 'single', '3ph': 'three' };
const near = (got: number, want: number, what: string) =>
  assert.ok(Math.abs(got - want) <= Math.max(Math.abs(want) * 0.001, 1e-9), `${what}: got ${got}, want ${want}`);

function inputOf(i: CaseInput) {
  return {
    circuit: CIRCUIT[i.system],
    volts: i.volts,
    amps: i.amps,
    lengthFt: i.length_ft ?? 1,
    material: i.mat === 'cu' ? ('Cu' as const) : ('Al' as const),
    size: i.size ?? '12',
    raceway: i.raceway as Raceway | undefined,
    pf: i.pf as NecPf | undefined,
    tempC: i.t,
    sets: i.sets,
    solid: i.solid,
  };
}

test('drop, percent, impedance and heat equal the moved site’s reference cases', () => {
  for (const c of [...cases.vd, ...cases.vd_worst_case_pf] as { input: CaseInput; expect: Record<string, number | string | null> }[]) {
    const r = necDrop(inputOf(c.input));
    const id = c.input.id ?? JSON.stringify(c.input);
    assert.ok(r, id);
    near(r.vdVolts, c.expect.vd_volts as number, `${id} volts`);
    near(r.vdPct, c.expect.vd_pct as number, `${id} percent`);
    if (c.expect.ze_ohm_per_kft != null) near(r.z, c.expect.ze_ohm_per_kft as number, `${id} Z`);
    if (c.expect.r_ohm_per_kft != null) near(r.r, c.expect.r_ohm_per_kft as number, `${id} R`);
    if (c.expect.xl_ohm_per_kft != null) near(r.x, c.expect.xl_ohm_per_kft as number, `${id} X`);
    if (c.expect.pf_at_max != null) near(r.pfAtMax as number, c.expect.pf_at_max as number, `${id} power factor of the worst case`);
    if (c.expect.loss_w != null) assert.ok(Math.abs(r.lossW - (c.expect.loss_w as number)) <= 0.006 + (c.expect.loss_w as number) * 0.001, `${id} heat ${r.lossW}`);
  }
});

test('the smallest size and the longest run equal the moved site’s cases', () => {
  const [m] = cases.min_size as { input: CaseInput; expect: { size: string; vd_pct: number } }[];
  const s = necMinSize(inputOf(m.input), m.input.target_pct as number, 75);
  assert.equal(s?.found?.input.size, m.expect.size);
  near(s?.found?.vdPct as number, m.expect.vd_pct, 'smallest size percent');
  const [l] = cases.max_length as { input: CaseInput; expect: { length_ft: number } }[];
  near(necMaxLength(inputOf(l.input), l.input.target_pct as number) as number, l.expect.length_ft, 'longest run');
});

test('ampacity: Table 310.16 and 240.4(D) both bind, and sets add', () => {
  const twelve = necAmpacity('12', 'Cu', 25, 75);
  assert.deepEqual([twelve.ratedA, twelve.limitA, twelve.allowedA, twelve.ok, twelve.over], [25, 20, 20, false, '240.4(D)']);
  assert.equal(necAmpacity('8', 'Cu', 50, 75).ok, true);
  assert.equal(necAmpacity('8', 'Cu', 50, 60).over, 'ampacity');
  assert.equal(necAmpacity('1/0', 'Cu', 300, 75, 2).ok, true);
  // 18 AWG has no ampacity in the 60 and 75 °C columns; only its overcurrent limit applies
  const eighteen = necAmpacity('18', 'Cu', 5, 75);
  assert.equal(eighteen.ratedA, null);
  assert.equal(eighteen.limitA, 7);
  assert.equal(eighteen.ok, true);
});

test('sizes: Table 8 on DC, Table 9 on AC, aluminum from 12 AWG', () => {
  assert.equal(TABLE_8_ROWS.length, 30);
  assert.equal(TABLE_8_SOLID.length, 6);
  assert.equal(TABLE_9_ROWS.length, 21);
  assert.equal(necDropSizes('dc', 'Cu')[0], '18');
  assert.equal(necDropSizes('dc', 'Al')[0], '12');
  assert.equal(necDropSizes('single', 'Cu')[0], '14');
  assert.equal(necDropSizes('three', 'Al')[0], '12');
  assert.equal(necDropSizes('single', 'Cu').at(-1), '1000');
  assert.equal(necDrop({ circuit: 'single', size: '14', material: 'Al', volts: 120, amps: 5, lengthFt: 10 }), null);
  assert.equal(necImpedance({ circuit: 'single', size: '12', material: 'Cu', solid: true }), null);
  assert.equal(necImpedance({ circuit: 'dc', size: '6', material: 'Cu', solid: true }), null);
});

test('AC resistance is never below DC resistance, and the worst case is the largest Z', () => {
  for (const material of ['Cu', 'Al'] as const) {
    for (const size of necDropSizes('single', material)) {
      for (const raceway of ['pvc', 'al', 'steel'] as const) {
        const worst = necImpedance({ circuit: 'single', size, material, raceway });
        assert.ok(worst && worst.r75 >= worst.r8 && worst.r75 >= (worst.r9 as number), `${size} ${material}`);
        for (let pf = 0.5; pf <= 1.0001; pf += 0.05) {
          const z = necImpedance({ circuit: 'single', size, material, raceway, pf: Math.min(1, pf) });
          assert.ok(z && z.z <= worst.z + 1e-12, `${size} ${material} ${raceway} at ${pf}`);
        }
      }
    }
  }
});

test('Table 8 agrees with the NIST constants the wire tables use, within 0.6 %', () => {
  // Ω per 1000 ft at 75 °C = ρ × (1 + α × 55) × 1000 ÷ cmil, 2 % more for stranding (research/sources/round9)
  const cu = AWG_CONSTANTS.copper_resistivity_ohm_cmil_per_ft_20C * (1 + AWG_CONSTANTS.copper_alpha_per_C_20C * 55) * 1000;
  const al = AWG_CONSTANTS.aluminum_ECH19_resistivity_ohm_cmil_per_ft_20C * (1 + AWG_CONSTANTS.aluminum_ECH19_alpha_per_C_20C * 55) * 1000;
  for (const row of TABLE_8_ROWS) {
    assert.ok(Math.abs((cu * 1.02) / row.cmil / row.cu - 1) < 0.006, `copper ${row.size}`);
    assert.ok(Math.abs((al * 1.02) / row.cmil / row.al - 1) < 0.006, `aluminum ${row.size}`);
  }
});

test('the search compares the percent as shown, and parallel sets start at 1/0 AWG', () => {
  assert.equal(asShown(3.004), 3);
  assert.equal(asShown(3.006), 3.01);
  assert.equal(belowParallelMin('2', 2), true);
  assert.equal(belowParallelMin('2', 1), false);
  const s = necMinSize({ circuit: 'single', material: 'Cu', volts: 120, amps: 20, lengthFt: 100, sets: 2 }, 3, 60);
  assert.equal(s?.found?.input.size, '1/0');
  const none = necMinSize({ circuit: 'single', material: 'Cu', volts: 12, amps: 200, lengthFt: 1000 }, 3, 75);
  assert.equal(none?.found, null);
  assert.equal(none?.largest.input.size, '1000');
  const n = necNeighbours({ circuit: 'single', size: '12', material: 'Cu', volts: 120, amps: 20, lengthFt: 100 });
  assert.deepEqual(n.map((d) => d.input.size), ['14', '12', '10', '8']);
});

test('the longest run in whole feet uses the percent as shown', () => {
  const twelve = { circuit: 'single' as const, size: '12', material: 'Cu' as const, volts: 120, amps: 20 };
  assert.equal(necLongestRun(twelve, 3), 45);
  assert.equal(necLongestRun({ ...twelve, pf: 1 }, 3), 45);
  for (const size of necDropSizes('single', 'Cu')) {
    const ft = necLongestRun({ ...twelve, size }, 3) as number;
    const at = necDrop({ ...twelve, size, lengthFt: ft });
    const past = necDrop({ ...twelve, size, lengthFt: ft + 1 });
    assert.ok(at && past && asShown(at.vdPct) <= 3 && asShown(past.vdPct) > 3, size);
  }
});

// the calculator page's sentence under "How far a wire size can run": from about 3/0 AWG up the distance stops growing
test('at its 60 °C ampacity copper gains no distance above 3/0 AWG', () => {
  const run = (size: string) =>
    necLongestRun(
      { circuit: 'single', size, material: 'Cu', raceway: 'pvc', pf: 'worst', volts: 120, amps: table31016(size, 'cu_60') as number },
      3,
    ) as number;
  assert.ok(run('2/0') < 0.95 * run('3/0'), `${run('2/0')} and ${run('3/0')} ft`);
  for (const size of ['4/0', '250', '300', '350', '400', '500']) assert.ok(run(size) <= 1.03 * run('3/0'), `${size}: ${run(size)} ft`);
});

// the answer's text and its drawing give one distance, rounded down in the reader's unit
test('a longest run is written in whole feet or in meters to a tenth', () => {
  const lamp = { circuit: 'dc', size: '14', material: 'Cu', solid: true, volts: 12, amps: 5 } as const; // 11.73 ft, 3.57 m
  assert.equal(shownRun(lamp, 3, 'ft'), 11);
  assert.equal(shownRun(lamp, 3, 'm'), 3.5);
  const branch = { circuit: 'single', size: '12', material: 'Cu', raceway: 'pvc', pf: 'worst', volts: 120, amps: 20 } as const;
  assert.equal(shownRun(branch, 3, 'ft'), 45);
  assert.equal(shownRun(branch, 3, 'm'), 13.7); // 44.98 ft; 13.8 m would show 3.02 %
});
