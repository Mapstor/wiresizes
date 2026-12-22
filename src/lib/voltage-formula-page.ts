// Data of the voltage drop formula guide (WSZ-052), all from src/lib/calculations/nec-voltage-drop.ts and Table 8: the worked
// examples, the formula solved for a wire size and for a length, K for every size of the table, and how far resistance ×
// power factor falls short of Table 9's formula. Server only: the page and its drawing import it.
import { asShown, necDrop, necMinSize } from './calculations/nec-voltage-drop';
import type { NecDrop, NecDropInput } from './calculations/nec-voltage-drop';
import { fromRealPower, isPowerError } from './calculations/power';
import type { Material, SizeKey } from './verified/awg';
import { TABLE_8_ROWS, table8R, table8Row } from './verified/nec-ch9-table8';
import { NOTES } from './verified/nec-voltage-drop-rules';

function run(input: NecDropInput): NecDrop {
  const r = necDrop(input);
  if (!r) throw new Error(`voltage drop formula guide: no result for ${input.size}`);
  return r;
}
function fit(input: Omit<NecDropInput, 'size'>): NecDrop {
  const found = necMinSize(input, NOTES.onePct, 60)?.found;
  if (!found) throw new Error('voltage drop formula guide: no size keeps the example within 3 %');
  return found;
}

// ── Worked examples ─────────────────────────────────────────────────────────────────────────────────────────────────

/** A 4,800 W water heater on 240 V, 100 ft from the panel: resistive, so the power factor is 1. */
export const HEATER_W = 4800;
const heaterAmps = fromRealPower({ watts: HEATER_W, volts: 240, circuit: 'single', pf: 1 });
if (isPowerError(heaterAmps)) throw new Error('voltage drop formula guide: the heater example has no current');
const HEATER_RUN = { circuit: 'single', material: 'Cu', raceway: 'pvc', pf: 1, volts: 240, amps: heaterAmps.amps, lengthFt: 100 } as const;
export const HEATER = run({ ...HEATER_RUN, size: '12' });
export const HEATER_FIT = fit(HEATER_RUN);

/** A 12 V load 30 ft from its battery. */
const DC_RUN = { circuit: 'dc', material: 'Cu', volts: 12, amps: 15, lengthFt: 30 } as const;
export const DC = run({ ...DC_RUN, size: '10' });
export const DC_FIT = fit(DC_RUN);

/** A 120 V motor in steel conduit, at the power factor of Table 9's Z columns and with the power factor unknown. */
const MOTOR_RUN = { circuit: 'single', material: 'Cu', raceway: 'steel', volts: 120, amps: 15, lengthFt: 100, size: '10' } as const;
export const MOTOR = run({ ...MOTOR_RUN, pf: 0.85 });
export const MOTOR_ANY_PF = run({ ...MOTOR_RUN, pf: 'worst' });

/** A 480 V three-phase motor feeder. */
export const THREE = run({ circuit: 'three', material: 'Cu', raceway: 'pvc', pf: 0.85, volts: 480, amps: 65, lengthFt: 200, size: '4' });

// ── K, the resistance of a circular mil-foot ────────────────────────────────────────────────────────────────────────

/** Table 8's resistance × the conductor's area: Ω for one foot of a conductor one circular mil in area, at 75 °C. */
export function kOf(size: SizeKey, material: Material): number {
  const row = table8Row(size);
  const r = table8R(size, material);
  if (!row || r === null) throw new Error(`voltage drop formula guide: no Table 8 row for ${size}`);
  return (r * row.cmil) / 1000;
}

function kRange(material: Material): { min: number; max: number; k: number } {
  const all = TABLE_8_ROWS.map((row) => kOf(row.size, material));
  const mean = all.reduce((a, b) => a + b, 0) / all.length;
  return { min: Math.min(...all), max: Math.max(...all), k: asShown(mean) };
}
/** Across the table's stranded sizes: the smallest and largest K, and the figure the trade rounds it to. */
export const K = { Cu: kRange('Cu'), Al: kRange('Al'), sizes: TABLE_8_ROWS.length };

/** The drop by the circular mil formula, V: k × K × I × L ÷ cmil. */
export function dropByK(size: SizeKey, material: Material, amps: number, lengthFt: number): number {
  return (2 * K[material].k * amps * lengthFt) / (table8Row(size) as { cmil: number }).cmil;
}
/** The largest difference between the two methods over the table's sizes, percent. */
export const K_WORST_PCT = Math.max(
  ...(['Cu', 'Al'] as const).flatMap((m) => TABLE_8_ROWS.map((row) => Math.abs(K[m].k / kOf(row.size, m) - 1) * 100)),
);
export const K_ROWS = ['14', '12', '10', '8', '6', '4', '2', '1/0', '2/0', '4/0', '250', '500'].map((size) => ({
  size,
  cmil: (table8Row(size) as { cmil: number }).cmil,
  cu: kOf(size, 'Cu'),
  al: kOf(size, 'Al'),
}));

// ── The formula turned round ────────────────────────────────────────────────────────────────────────────────────────

/** 20 A over 100 ft on 120 V, at most 3 %: the area the wire needs, the size that has it, and the reach of 12 AWG. */
export const SOLVE = (() => {
  const volts = 120;
  const amps = 20;
  const lengthFt = 100;
  const allowed = (NOTES.onePct / 100) * volts;
  const cmil = (2 * K.Cu.k * amps * lengthFt) / allowed;
  const size = TABLE_8_ROWS.find((row) => row.cmil >= cmil)?.size as SizeKey;
  const below = TABLE_8_ROWS[TABLE_8_ROWS.findIndex((row) => row.size === size) - 1].size;
  const twelve = run({ circuit: 'single', material: 'Cu', raceway: 'pvc', pf: 1, volts, amps, lengthFt, size: '12' });
  return { volts, amps, lengthFt, allowed, cmil, size, below, rTwelve: twelve.r, reachTwelve: (allowed * 1000) / (2 * amps * twelve.r) };
})();

// ── Resistance × power factor against Table 9's formula ─────────────────────────────────────────────────────────────

export const SHORTCUT_PF = 0.85;
export const SHORTCUT_SIZES: SizeKey[] = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '300', '350', '400', '500', '600', '750', '1000'];
/** How far Table 8's resistance × the power factor falls below Table 9's impedance, percent. */
export function shortcutLowPct(size: SizeKey, raceway: 'pvc' | 'steel'): number {
  const z = run({ circuit: 'single', material: 'Cu', raceway, pf: SHORTCUT_PF, volts: 480, amps: 1, lengthFt: 1, size }).z;
  return (1 - ((table8R(size, 'Cu') as number) * SHORTCUT_PF) / z) * 100;
}
export const SHORTCUT_ROWS = ['12', '8', '4', '1/0', '4/0', '500'].map((size) => {
  const z = (raceway: 'pvc' | 'steel') => run({ circuit: 'single', material: 'Cu', raceway, pf: SHORTCUT_PF, volts: 480, amps: 1, lengthFt: 1, size }).z;
  return { size, rpf: (table8R(size, 'Cu') as number) * SHORTCUT_PF, zPvc: z('pvc'), zSteel: z('steel'), lowPvc: shortcutLowPct(size, 'pvc'), lowSteel: shortcutLowPct(size, 'steel') };
});
