// The voltage drop of the circuits the guides and calculators size (WSZ-059), on the basis of the voltage drop calculator
// and its chart (D-55, src/lib/calculations/nec-voltage-drop.ts): NEC Chapter 9 Table 9's resistance and reactance for
// wires in PVC conduit at 75 °C, joined at the power factor that drops the most, so the figure holds for any load.
// VD = k × I × Z × L ÷ 1000 (k = 2 single-phase, √3 three-phase; Z in Ω per 1000 ft; L one way in ft), % = VD ÷ volts
// × 100. Table 9 runs from 14 AWG (aluminum 12 AWG) to 1000 kcmil and skips 700, 800 and 900 kcmil: a size without a row
// takes the next smaller row, whose drop is a little higher. Size search: up through Table 9 until the drop meets the
// target. Before WSZ-059 these circuits took the DC resistance of solid wire, which is low on every size.
import { partsText } from './format';
import type { TextPart, ValueFormat } from './format';
import { areaCmil, formatSize } from '../verified/awg';
import type { Material, SizeKey } from '../verified/awg';
import { TABLE_8_TEMP_C } from '../verified/nec-ch9-table8';
import { smallestSizeWithArea } from '../verified/nec-310-16';
import { voltsValid } from './inputs';
import type { Phase } from './inputs';
import { necDrop, necDropSizes, necFactor, necImpedance, necLongestRun } from './nec-voltage-drop';

export const ENGINE_ID = 'voltage-drop';
export const DOMAINS = ['nec-ch9-t8-t9', 'nec-310-16', 'awg-geometry'];

/** Shown in place of the aluminum result when 14 AWG is selected (also on the ampacity calculator), in parts. */
export const NO_14_AWG_ALUMINUM_NOTE_PARTS: TextPart[] = [
  'NEC Table 310.16 lists aluminum from ',
  { size: '12' },
  ', so there is no ',
  { size: '14' },
  ' aluminum result.',
];
export const NO_14_AWG_ALUMINUM_NOTE = partsText(NO_14_AWG_ALUMINUM_NOTE_PARTS, formatSize);
export const MEETS_TARGET_TITLE = 'Meets your voltage-drop target';
export const ABOVE_TARGET_TITLE = 'Above your voltage-drop target';

/** The conductor temperature of Table 9's values, °C. */
export const RESISTANCE_TEMP_C = TABLE_8_TEMP_C;

export const VD_TARGET_OPTIONS = [1, 2, 3, 4, 5];
export const DEFAULT_VD_TARGET_PCT = 3;
export const LENGTH_MIN_FT = 0;
export const LENGTH_MAX_FT = 2000;

export function targetTitle(meetsTarget: boolean): string {
  return meetsTarget ? MEETS_TARGET_TITLE : ABOVE_TARGET_TITLE;
}

/** Voltage drop in volts and percent as the result panels show it: two decimals. */
export const VD_FORMAT: ValueFormat = { fixed: 2 };

/** The drop meets the target when the percent the reader sees does: 3.004 % shows as 3.00 % and meets 3 %. */
export function meetsDropTarget(vdPct: number, targetPct: number): boolean {
  return Number(vdPct.toFixed(2)) <= targetPct;
}

/** The conduit and power factor of every circuit here: PVC, and the power factor that drops the most. */
const BASIS = { raceway: 'pvc', pf: 'worst' } as const;

/** The sizes with a row in Table 9: copper from 14 AWG, aluminum from 12 AWG, up to 1000 kcmil. */
export function voltageDropSizes(material: Material): SizeKey[] {
  return necDropSizes('single', material);
}

/** The Table 9 row a size takes: its own, or the next smaller one where the table skips it; null where there is none. */
export function dropRow(size: SizeKey, material: Material): SizeKey | null {
  const rows = voltageDropSizes(material);
  if (rows.includes(size)) return size;
  const smaller = rows.filter((row) => areaCmil(row) < areaCmil(size));
  return smaller.length > 0 ? smaller[smaller.length - 1] : null;
}

export interface VoltageDropInput {
  size: SizeKey;
  material: Material;
  amps: number;
  lengthFt: number;
  volts: number;
  phase: Phase;
}

export interface VoltageDropResult {
  /** Impedance of one conductor, Ω per 1000 ft. */
  ohmsPer1000ft: number;
  /** The Table 9 row it comes from: the size itself, or the next smaller one. */
  row: SizeKey;
  vdVolts: number;
  vdPct: number;
  loadVolts: number;
}

export function voltageDrop(input: VoltageDropInput): VoltageDropResult | null {
  const { size, material, amps, lengthFt, volts, phase } = input;
  const row = dropRow(size, material);
  if (row === null || !voltsValid(volts, phase) || !(amps >= 0) || !(lengthFt >= 0)) return null;
  const circuit = phase === 'three' ? 'three' : 'single';
  const z = necImpedance({ ...BASIS, circuit, size: row, material });
  if (!z) return null;
  const vdVolts = (necFactor(circuit) * amps * z.z * lengthFt) / 1000;
  return { ohmsPer1000ft: z.z, row, vdVolts, vdPct: (vdVolts / volts) * 100, loadVolts: volts - vdVolts };
}

export interface SizeForDrop {
  size: SizeKey;
  result: VoltageDropResult;
}

/**
 * From `input.size` up through Table 9 until the drop meets `targetPct`, or to 1000 kcmil: the last size tried and its
 * drop (above the target only when the largest size is too).
 */
export function sizeForDrop(input: VoltageDropInput, targetPct: number): SizeForDrop {
  const first = voltageDrop(input);
  if (!first) throw new Error(`No voltage drop for ${input.size} ${input.material}`);
  let best: SizeForDrop = { size: input.size, result: first };
  for (const size of voltageDropSizes(input.material)) {
    if (meetsDropTarget(best.result.vdPct, targetPct)) break;
    if (areaCmil(size) <= areaCmil(input.size)) continue;
    const result = voltageDrop({ ...input, size });
    if (!result) throw new Error(`No voltage drop for ${size} ${input.material}`);
    best = { size, result };
  }
  return best;
}

export interface ParallelEquivalent {
  /** Total area of the sets, in cmil. */
  totalCmil: number;
  /** The smallest single Table 310.16 size with at least that area, or null. */
  smallestSingleSize: SizeKey | null;
}

/** `sets` conductors of one size in parallel: their areas add (awg.json areas). */
export function parallelEquivalent(size: SizeKey, sets: number): ParallelEquivalent {
  const totalCmil = areaCmil(size) * sets;
  return { totalCmil, smallestSingleSize: smallestSizeWithArea(totalCmil) };
}

// ── The runs in the guides' text, tables and charts ──────────────────────────────────────────────────────────────────

export interface DropCircuit {
  size: SizeKey;
  material: Material;
  amps: number;
  /** Supply voltage; line to line on three-phase. */
  volts: number;
  /** Single-phase when left out. */
  phase?: Phase;
}

export interface DropRun extends DropCircuit {
  /** One way, ft. */
  lengthFt: number;
  vdVolts: number;
  vdPct: number;
}

const necCircuit = ({ size, material, amps, volts, phase }: DropCircuit) =>
  ({ ...BASIS, circuit: phase === 'three' ? 'three' : 'single', size, material, amps, volts }) as const;

/** The drop of one run, or null for a size without a row in Table 9 or an input out of range. */
export function dropRun(input: DropCircuit & { lengthFt: number }): DropRun | null {
  const d = necDrop({ ...necCircuit(input), lengthFt: input.lengthFt });
  return d && { ...input, vdVolts: d.vdVolts, vdPct: d.vdPct };
}

/** The longest one-way run in whole feet whose drop, as shown, is at most `targetPct`, as the voltage drop chart gives it. */
export function lengthForDrop(input: DropCircuit, targetPct: number): number | null {
  return necLongestRun(necCircuit(input), targetPct);
}
