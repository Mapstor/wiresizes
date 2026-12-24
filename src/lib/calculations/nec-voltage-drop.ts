// Voltage drop from NEC Chapter 9 (WSZ-050, moved from voltagedropcalculator.org): Table 8's DC resistance on DC, and on AC
// the effective impedance Z = R × PF + X × sin(arccos PF) of Table 9, note 2, with Table 9's reactance and the larger of
// Table 9's AC resistance and Table 8's DC resistance (Table 9 rounds small sizes to two figures, and AC resistance cannot
// be below DC resistance). VD = k × I × Z × L ÷ (1000 × sets): k = 2 for DC and single-phase, √3 for a balanced three-phase
// circuit on its line-to-line voltage; L one way in ft. A power factor of 'worst' takes the largest value Z can have,
// √(R² + X²). Resistances are for 75 °C and move with Table 8's temperature note. The ampacity check reads Table 310.16
// and 240.4(D). voltage-drop.ts is the same calculation as the wire size tools and the circuit pages call it (WSZ-059).
import { columnKey, table31016 } from '../verified/nec-310-16';
import type { AmpacityColumn } from '../verified/nec-310-16';
import { max240_4D } from '../verified/nec-240-4-d';
import { TERMINATION_RULES } from '../verified/nec-110-14c';
import { MIN_ALUMINUM, TABLE_8_ALPHA, TABLE_8_ROWS, TABLE_8_TEMP_C, listedSolid, table8R } from '../verified/nec-ch9-table8';
import { TABLE_9_ROWS, table9R, table9X } from '../verified/nec-ch9-table9';
import type { Raceway } from '../verified/nec-ch9-table9';
import { PARALLEL_MIN_SIZE } from '../verified/nec-voltage-drop-rules';
import type { Material, SizeKey } from '../verified/awg';

export const ENGINE_ID = 'nec-voltage-drop';
export const DOMAINS = ['nec-ch9-t8-t9', 'nec-310-16', 'nec-240-4-d', 'nec-110-14c', 'nec-2017-vd-rules'];

export type NecCircuit = 'single' | 'three' | 'dc';
/** A power factor from 0.5 to 1, or the largest drop any power factor can give. */
export type NecPf = number | 'worst';

/** Results show three significant figures, the figures Table 8 prints. */
export const NEC_SIG = 3;
export const NEC_PF_MIN = 0.5;
export const NEC_SETS = [1, 2, 3, 4, 5, 6] as const;
/** Conductors run in parallel from this size up (2017 NEC 310.10(H)(1)), narrow exceptions apart. */
export const NEC_PARALLEL_MIN: SizeKey = PARALLEL_MIN_SIZE;
/** Table 9 is for 600-volt cables, so an AC supply goes up to 600 V; Table 8's DC resistance holds at any voltage. */
export const NEC_VOLTS_MAX: Record<NecCircuit, number> = { single: 600, three: 600, dc: 1000 };
/** The voltages offered as buttons: nominal system voltages (277 V is the line to neutral of 480Y/277 V), and batteries. */
export const NEC_QUICK_VOLTS: Record<NecCircuit, readonly number[]> = { single: [120, 208, 240, 277], three: [208, 240, 480, 600], dc: [12, 24, 48] };
/** The power factor of Table 9's effective Z columns, where the known-power-factor field starts. */
export const NEC_PF_DEFAULT = 0.85;
export const NEC_AMPS_MAX = 10000;
export const NEC_LENGTH_MIN_FT = 1;
export const NEC_LENGTH_MAX_FT = 5000;
export const NEC_TEMP_MIN_C = -40;
export const NEC_TEMP_MAX_C = 90;
export const NEC_TARGET_MIN_PCT = 0.1;
export const NEC_TARGET_MAX_PCT = 20;

const ORDER = TABLE_8_ROWS.map((row) => row.size);

/** A value as the pages show it: three significant figures. Comparisons with a target use it, so words and figures agree. */
export function asShown(value: number): number {
  return Number(value.toPrecision(NEC_SIG));
}

/** DC: Table 8's sizes, 18 AWG to 2000 kcmil. AC: Table 9's, 14 AWG to 1000 kcmil. Aluminum starts at 12 AWG. */
export function necDropSizes(circuit: NecCircuit, material: Material): SizeKey[] {
  const from = material === 'Al' ? ORDER.indexOf(MIN_ALUMINUM) : 0;
  const listed = circuit === 'dc' ? ORDER : TABLE_9_ROWS.map((row) => row.size);
  return listed.filter((size) => ORDER.indexOf(size) >= from);
}

/** The return conductor on DC and single-phase, √3 on three-phase. */
export function necFactor(circuit: NecCircuit): number {
  return circuit === 'three' ? Math.sqrt(3) : 2;
}

export interface NecConductor {
  circuit: NecCircuit;
  size: SizeKey;
  material: Material;
  /** AC only: the conduit column of Table 9; PVC when left out. */
  raceway?: Raceway;
  /** AC only: the load's power factor; the worst case when left out. */
  pf?: NecPf;
  /** Conductor temperature, °C; 75 when left out. */
  tempC?: number;
  /** DC only: a solid conductor (Table 8 lists 18 to 8 AWG solid). */
  solid?: boolean;
}

export interface NecImpedance {
  /** Ω per 1000 ft at the conductor's temperature. */
  r: number;
  /** Ω per 1000 ft; 0 on DC. */
  x: number;
  /** The impedance the drop uses, Ω per 1000 ft: r on DC. */
  z: number;
  /** The resistance at 75 °C, before the temperature note. */
  r75: number;
  /** Which table gave r75. */
  rTable: 8 | 9;
  /** Table 8's DC and Table 9's AC resistance, Ω per 1000 ft at 75 °C (Table 9: null on DC). */
  r8: number;
  r9: number | null;
  /** The power factor at which the worst case occurs (r ÷ z), or null. */
  pfAtMax: number | null;
}

export function necImpedance(c: NecConductor): NecImpedance | null {
  const { circuit, size, material, raceway = 'pvc', pf = 'worst', tempC = TABLE_8_TEMP_C, solid = false } = c;
  if (!necDropSizes(circuit, material).includes(size)) return null;
  if (solid && (circuit !== 'dc' || !listedSolid(size))) return null;
  if (!(tempC >= NEC_TEMP_MIN_C && tempC <= NEC_TEMP_MAX_C)) return null;
  const atTemp = (r75: number) => r75 * (1 + TABLE_8_ALPHA[material] * (tempC - TABLE_8_TEMP_C));
  const r8 = table8R(size, material, solid);
  if (r8 === null) return null;
  if (circuit === 'dc') {
    const r = atTemp(r8);
    return { r, x: 0, z: r, r75: r8, rTable: 8, r8, r9: null, pfAtMax: null };
  }
  const r9 = table9R(size, material, raceway);
  const x = table9X(size, raceway);
  if (r9 === null || x === null) return null;
  if (pf !== 'worst' && !(pf >= NEC_PF_MIN && pf <= 1)) return null;
  const r75 = Math.max(r9, r8);
  const r = atTemp(r75);
  const z = pf === 'worst' ? Math.hypot(r, x) : r * pf + x * Math.sin(Math.acos(pf));
  return { r, x, z, r75, rTable: r9 >= r8 ? 9 : 8, r8, r9, pfAtMax: pf === 'worst' ? r / z : null };
}

export interface NecDropInput extends NecConductor {
  volts: number;
  amps: number;
  /** One way, ft. */
  lengthFt: number;
  /** Conductors in parallel per leg; 1 when left out. */
  sets?: number;
}

export interface NecDrop extends NecImpedance {
  input: NecDropInput;
  sets: number;
  vdVolts: number;
  vdPct: number;
  loadVolts: number;
  /** Heat in the current-carrying conductors, W: 2 × I² × R × L ÷ 1000 (3 × on three-phase), R of the sets together. */
  lossW: number;
  /** The drop would be the whole supply or more, so the load cannot draw this current over this wire. */
  overSupply: boolean;
}

function runValid({ volts, amps, sets = 1 }: Pick<NecDropInput, 'volts' | 'amps' | 'sets'>): boolean {
  return volts > 0 && amps > 0 && Number.isFinite(volts) && Number.isFinite(amps) && (NEC_SETS as readonly number[]).includes(sets);
}

/** The drop of one run, or null for a size its table does not list or an input out of range. */
export function necDrop(input: NecDropInput): NecDrop | null {
  const z = necImpedance(input);
  const { circuit, volts, amps, lengthFt, sets = 1 } = input;
  if (!z || !runValid(input) || !(lengthFt > 0)) return null;
  const vdVolts = (necFactor(circuit) * amps * z.z * lengthFt) / (1000 * sets);
  return {
    ...z,
    input,
    sets,
    vdVolts,
    vdPct: (vdVolts / volts) * 100,
    loadVolts: volts - vdVolts,
    lossW: ((circuit === 'three' ? 3 : 2) * amps * amps * z.r * lengthFt) / (1000 * sets),
    overSupply: vdVolts >= volts,
  };
}

/** The one-way length, ft, at which the drop reaches `targetPct` of the supply; null for a size its table does not list. */
export function necMaxLength(input: Omit<NecDropInput, 'lengthFt'>, targetPct: number): number | null {
  const z = necImpedance(input);
  if (!z || !runValid(input) || !(targetPct > 0)) return null;
  return ((targetPct / 100) * input.volts * 1000 * (input.sets ?? 1)) / (necFactor(input.circuit) * input.amps * z.z);
}

/**
 * The longest one-way run in whole feet whose drop, as shown, is at most `targetPct`: 12 AWG copper at 20 A on 120 V gives
 * 45 ft, where the drop is 3.001 % and shows as 3.00 %. Null for a size its table does not list.
 */
export function necLongestRun(input: Omit<NecDropInput, 'lengthFt'>, targetPct: number): number | null {
  const max = necMaxLength(input, targetPct);
  if (max === null) return null;
  let ft = Math.floor(max);
  while (asShown(necDrop({ ...input, lengthFt: ft + 1 })?.vdPct ?? Infinity) <= targetPct) ft += 1;
  return ft;
}

/** The longest run within a mark in the reader's unit: whole feet, or meters to a tenth, rounded down like the feet. */
export function shownRun(input: Omit<NecDropInput, 'lengthFt'>, targetPct: number, unit: 'ft' | 'm'): number | null {
  if (unit === 'ft') return necLongestRun(input, targetPct);
  const max = necMaxLength(input, targetPct);
  if (max === null) return null;
  const feet = (tenths: number) => tenths / 10 / 0.3048;
  let tenths = Math.floor(max * 0.3048 * 10);
  while (asShown(necDrop({ ...input, lengthFt: feet(tenths + 1) })?.vdPct ?? Infinity) <= targetPct) tenths += 1;
  return tenths / 10;
}

/** Significant figures of the table a resistance came from: Table 8 prints three, Table 9 two. */
export function tableSig(rTable: 8 | 9): number {
  return rTable === 8 ? NEC_SIG : 2;
}

// ── Ampacity ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The terminal rating of the circuit's equipment, as the wire size calculator asks for it. */
export type Terminals = 'unknown' | '60' | '75';

/** The Table 310.16 column the terminals allow; not sure: 60 °C for a circuit up to 100 A and 75 °C above (110.14(C)). */
export function terminalColumn(terminals: Terminals, amps: number): AmpacityColumn {
  if (terminals !== 'unknown') return Number(terminals) as AmpacityColumn;
  return (amps <= TERMINATION_RULES.limitA ? TERMINATION_RULES.columnAtOrBelowLimit : TERMINATION_RULES.columnAboveLimit) as AmpacityColumn;
}

export interface NecAmpacity {
  column: AmpacityColumn;
  /** Table 310.16's ampacity of the sets together, or null where the table has none (18 and 16 AWG in the 60 and 75 °C columns). */
  ratedA: number | null;
  /** 240.4(D)'s limit on the breaker or fuse of the sets together, or null where it sets none. */
  limitA: number | null;
  /** The smaller of the two. */
  allowedA: number | null;
  ok: boolean;
  /** Which of the two the load is over. */
  over: 'ampacity' | '240.4(D)' | null;
}

/** The load against Table 310.16's column and 240.4(D)'s small-conductor limits, before corrections for heat and bundling. */
export function necAmpacity(size: SizeKey, material: Material, amps: number, column: AmpacityColumn, sets = 1): NecAmpacity {
  const rated = table31016(size, columnKey(material, column));
  const limit = max240_4D(size, material)?.max_ocpd_a ?? null;
  const ratedA = rated === null ? null : rated * sets;
  const limitA = limit === null ? null : limit * sets;
  const over = ratedA !== null && amps > ratedA ? 'ampacity' : limitA !== null && amps > limitA ? '240.4(D)' : null;
  const both = [ratedA, limitA].filter((a): a is number => a !== null);
  return { column, ratedA, limitA, allowedA: both.length ? Math.min(...both) : null, ok: over === null && both.length > 0, over };
}

/** More than one set of a size below 1/0 AWG. */
export function belowParallelMin(size: SizeKey, sets: number): boolean {
  return sets > 1 && ORDER.indexOf(size) < ORDER.indexOf(NEC_PARALLEL_MIN);
}

// ── Searches ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface NecSizeSearch {
  /** The smallest size that keeps the drop within the target and carries the load; null when none does. */
  found: NecDrop | null;
  /** The next smaller size the search looked at, and why it fails: the drop, the ampacity or both. */
  smaller: { drop: NecDrop; ampacity: NecAmpacity } | null;
  /** The largest size of the table, for a search that finds none. */
  largest: NecDrop;
}

/**
 * The smallest size whose drop, as shown, is at most the target and whose ampacity carries the load. In parallel it starts
 * at 1/0 AWG. A solid choice holds for the sizes Table 8 lists solid and turns stranded above them.
 */
export function necMinSize(input: Omit<NecDropInput, 'size'>, targetPct: number, column: AmpacityColumn): NecSizeSearch | null {
  const sizes = necDropSizes(input.circuit, input.material).filter((size) => !belowParallelMin(size, input.sets ?? 1));
  let smaller: NecSizeSearch['smaller'] = null;
  let largest: NecDrop | null = null;
  for (const size of sizes) {
    const drop = necDrop({ ...input, size, solid: Boolean(input.solid) && listedSolid(size) });
    if (!drop) return null;
    const ampacity = necAmpacity(size, input.material, input.amps, column, input.sets);
    if (asShown(drop.vdPct) <= targetPct && ampacity.ok) return { found: drop, smaller, largest: drop };
    smaller = { drop, ampacity };
    largest = drop;
  }
  return largest ? { found: null, smaller: null, largest } : null;
}

/** The run in up to two smaller and two larger sizes of its table, smallest first, the given size among them. */
export function necNeighbours(input: NecDropInput): NecDrop[] {
  const sizes = necDropSizes(input.circuit, input.material);
  const i = sizes.indexOf(input.size);
  if (i === -1) return [];
  return sizes
    .slice(Math.max(0, i - 2), i + 3)
    .map((size) => necDrop({ ...input, size, solid: Boolean(input.solid) && listedSolid(size) }))
    .filter((d): d is NecDrop => d !== null);
}
