// Data of the three-phase voltage drop guide (WSZ-052): the worked feeders, single-phase beside three-phase, and how far a
// motor's conductors run before the drop asks for a larger size than 430.22 does. Drops from
// src/lib/calculations/nec-voltage-drop.ts, full-load currents from Table 430.250 (2023), 125 % from 430.22 (2017).
import { necDrop, necLongestRun, necMinSize } from './calculations/nec-voltage-drop';
import type { NecDrop, NecDropInput } from './calculations/nec-voltage-drop';
import { fromRealPower, isPowerError } from './calculations/power';
import type { SizeKey } from './verified/awg';
import { max240_4D } from './verified/nec-240-4-d';
import { MOTOR_CONDUCTOR } from './verified/nec-2017-rules';
import { table31016 } from './verified/nec-310-16';
import { columnForSystemVolts, flcTable } from './verified/nec-430-440-2023';
import { TABLE_9_ROWS } from './verified/nec-ch9-table9';
import { NOTES } from './verified/nec-voltage-drop-rules';

function run(input: NecDropInput): NecDrop {
  const r = necDrop(input);
  if (!r) throw new Error(`three-phase voltage drop guide: no result for ${input.size}`);
  return r;
}

/** The power factor of the motor examples, the one of Table 9's effective Z columns. */
export const MOTOR_PF = 0.85;

// ── Motors ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A three-phase motor's full-load current from Table 430.250, for the system voltage its column covers. */
export function motorAmps(hp: string, systemVolts: number): number {
  const column = columnForSystemVolts(systemVolts);
  const row = flcTable('430.250').rows.find((r) => r.hp === hp);
  const amps = column && row ? (row.amps as Record<string, number | null>)[column] : null;
  if (typeof amps !== 'number') throw new Error(`three-phase voltage drop guide: Table 430.250 has no ${hp} hp at ${systemVolts} V`);
  return amps;
}

const SIZES: SizeKey[] = TABLE_9_ROWS.map((row) => row.size);
/**
 * The smallest copper size whose 75 °C ampacity is at least 125 % of the full-load current. The guide lists only motors for
 * which the breaker limits of 240.4(D) would give the same size, so the reader needn't know whether they apply (240.4(G)).
 */
export function motorSize(amps: number): SizeKey {
  const need = (MOTOR_CONDUCTOR.pct / 100) * amps;
  const size = SIZES.find((s) => (table31016(s, 'cu_75') ?? 0) >= need);
  if (!size) throw new Error(`three-phase voltage drop guide: no size for ${amps} A`);
  const limit = max240_4D(size, 'Cu')?.max_ocpd_a;
  if (limit !== undefined && limit < need) throw new Error(`three-phase voltage drop guide: 240.4(D) would change the size for ${amps} A`);
  return size;
}

export interface MotorRun {
  amps: number;
  size: SizeKey;
  /** The longest one-way run in ft at which `size` stays within 3 % at full load, in steel conduit. */
  reachFt: number;
}
function motorRun(hp: string, volts: number): MotorRun {
  const amps = motorAmps(hp, volts);
  const size = motorSize(amps);
  const reachFt = necLongestRun({ circuit: 'three', material: 'Cu', raceway: 'steel', pf: MOTOR_PF, volts, amps, size }, NOTES.onePct) as number;
  return { amps, size, reachFt };
}
export const MOTOR_HP = ['15', '25', '40', '50', '60', '75', '100'];
export const MOTOR_ROWS = MOTOR_HP.map((hp) => ({ hp, at480: motorRun(hp, 480), at208: motorRun(hp, 208) }));

/** The worked feeder: a 25 hp motor on 480 V, 300 ft away in steel conduit. */
export const FEEDER_HP = '25';
export const FEEDER = run({ circuit: 'three', material: 'Cu', raceway: 'steel', pf: MOTOR_PF, volts: 480, amps: motorAmps(FEEDER_HP, 480), lengthFt: 300, size: motorSize(motorAmps(FEEDER_HP, 480)) });
/** The drop along one line conductor, V. */
export const FEEDER_LINE_V = FEEDER.vdVolts / Math.sqrt(3);
/** The same motor on 500 ft: the size that stays within 3 %. */
export const FEEDER_FAR = necMinSize({ ...FEEDER.input, lengthFt: 500 }, NOTES.onePct, 75)?.found as NecDrop;

// ── 208 V, the power factor unknown ─────────────────────────────────────────────────────────────────────────────────

const LOAD_208 = { circuit: 'three', material: 'Cu', raceway: 'pvc', pf: 'worst', volts: 208, amps: 40, lengthFt: 150 } as const;
export const AT_208 = run({ ...LOAD_208, size: '8' });
export const AT_208_FIT = necMinSize(LOAD_208, NOTES.onePct, 75)?.found as NecDrop;

/** 277 V lighting, one line and the neutral of a 480Y/277 V system: a single-phase circuit. */
export const LIGHTING = run({ circuit: 'single', material: 'Cu', raceway: 'pvc', pf: 1, volts: 277, amps: 16, lengthFt: 150, size: '10' });

// ── Single-phase beside three-phase ─────────────────────────────────────────────────────────────────────────────────

export const COMPARE_KW = 24;
const COMPARE = { material: 'Cu', raceway: 'pvc', pf: 1, volts: 240, lengthFt: 150, size: '1/0' } as const;
const amps = (circuit: 'single' | 'three') => {
  const r = fromRealPower({ watts: COMPARE_KW * 1000, volts: COMPARE.volts, circuit, pf: 1 });
  if (isPowerError(r)) throw new Error('three-phase voltage drop guide: the comparison has no current');
  return r.amps;
};
export const COMPARED = {
  single: run({ ...COMPARE, circuit: 'single', amps: amps('single') }),
  /** Three-phase with the single-phase current, and with the same power. */
  sameAmps: run({ ...COMPARE, circuit: 'three', amps: amps('single') }),
  samePower: run({ ...COMPARE, circuit: 'three', amps: amps('three') }),
};
