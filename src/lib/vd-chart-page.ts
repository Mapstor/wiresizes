// Data of the voltage drop chart (WSZ-050), all from src/lib/calculations/nec-voltage-drop.ts: the chart's cells for a
// supply, a length and a metal, the longest runs within 3 %, the copper size each distance needs, the drop of one ampere
// over 100 ft, and the examples in the text. AC values are for PVC conduit at any power factor (the largest impedance);
// a current above the size's 75 °C ampacity in NEC Table 310.16, or above 240.4(D)'s limit, has no value. Pure data, no
// JSX: the tests, the page, the chart tool and the PDF script import it.
import { asShown, necAmpacity, necDrop, necDropSizes, necFactor, necImpedance, necLongestRun, necMinSize, terminalColumn } from './calculations/nec-voltage-drop';
import type { NecCircuit, NecDrop } from './calculations/nec-voltage-drop';
import type { Material, SizeKey } from './verified/awg';
import { NOTES } from './verified/nec-voltage-drop-rules';

export interface ChartSupply {
  id: string;
  circuit: NecCircuit;
  volts: number;
  /** After the voltage: "120 V single-phase". */
  name: string;
}

export const CHART_SUPPLIES: ChartSupply[] = [
  { id: 's120', circuit: 'single', volts: 120, name: 'single-phase' },
  { id: 's240', circuit: 'single', volts: 240, name: 'single-phase' },
  { id: 's277', circuit: 'single', volts: 277, name: 'single-phase' },
  { id: 't208', circuit: 'three', volts: 208, name: 'three-phase' },
  { id: 't480', circuit: 'three', volts: 480, name: 'three-phase' },
  { id: 'dc12', circuit: 'dc', volts: 12, name: 'DC' },
  { id: 'dc24', circuit: 'dc', volts: 24, name: 'DC' },
  { id: 'dc48', circuit: 'dc', volts: 48, name: 'DC' },
];

export function supplyOf(id: string): ChartSupply {
  const s = CHART_SUPPLIES.find((x) => x.id === id);
  if (!s) throw new Error(`voltage drop chart: no supply ${id}`);
  return s;
}

/** The chart opens on the circuit most readers have: 120 V, 100 ft of copper. */
export const CHART_START = { supply: 's120', lengthFt: 100, material: 'Cu' as Material };
/** The cell the text above the chart reads out at first: the circuit's most common wire at its full rating. */
export const CHART_START_CELL = { size: '12' as SizeKey, amps: 20 };

const AC_AMPS = [10, 15, 20, 30, 40, 50, 60, 80, 100, 125, 150, 200];
const DC_AMPS = [1, 2, 5, 10, 15, 20, 30, 40, 50, 60, 80, 100];
/** The largest sizes shown: 500 kcmil on AC, 4/0 AWG on DC. */
const LAST: Record<'ac' | 'dc', SizeKey> = { ac: '500', dc: '4/0' };
/** The ampacity column of the blanks. */
export const CHART_COLUMN = 75 as const;

export function chartAmps(circuit: NecCircuit): number[] {
  return circuit === 'dc' ? DC_AMPS : AC_AMPS;
}

export function chartSizes(circuit: NecCircuit, material: Material): SizeKey[] {
  const sizes = necDropSizes(circuit, material);
  return sizes.slice(0, sizes.indexOf(LAST[circuit === 'dc' ? 'dc' : 'ac']) + 1);
}

/** The wire may carry the current: Table 310.16's 75 °C column and 240.4(D). */
export function mayCarry(size: SizeKey, material: Material, amps: number): boolean {
  return necAmpacity(size, material, amps, CHART_COLUMN).ok;
}

const base = (circuit: NecCircuit, material: Material) => ({ circuit, material, raceway: 'pvc' as const, pf: 'worst' as const });

/** One cell's run, or null where the wire may not carry the current. */
export function chartRun(supply: ChartSupply, material: Material, lengthFt: number, size: SizeKey, amps: number): NecDrop | null {
  if (!mayCarry(size, material, amps)) return null;
  return necDrop({ ...base(supply.circuit, material), volts: supply.volts, size, amps, lengthFt });
}

/** The longest one-way run in whole feet within `targetPct`, or null where the wire may not carry the current. */
export function chartReach(supply: ChartSupply, material: Material, size: SizeKey, amps: number, targetPct = NOTES.onePct): number | null {
  if (!mayCarry(size, material, amps)) return null;
  return necLongestRun({ ...base(supply.circuit, material), volts: supply.volts, size, amps }, targetPct);
}

/** The band a percent falls in, judged as the chart shows it. */
export type Band = 'within' | 'between' | 'above';
export function bandOf(pct: number): Band {
  const shown = asShown(pct);
  return shown <= NOTES.onePct ? 'within' : shown <= NOTES.totalPct ? 'between' : 'above';
}

/** The smallest size for a run within `targetPct` that carries the load on terminals of unknown rating, or null. */
export function sizeForRun(supply: ChartSupply, material: Material, amps: number, lengthFt: number, targetPct = NOTES.onePct): NecDrop | null {
  const s = necMinSize({ ...base(supply.circuit, material), volts: supply.volts, amps, lengthFt }, targetPct, terminalColumn('unknown', amps));
  return s?.found ?? null;
}

// ── The page's tables ───────────────────────────────────────────────────────────────────────────────────────────────

export interface ReachTable {
  id: string;
  supply: ChartSupply;
  amps: number[];
  sizes: SizeKey[];
}

/** Longest copper run within 3 %, by size and current. */
export const REACH_TABLES: ReachTable[] = [
  { id: 'run-120v', supply: supplyOf('s120'), amps: [15, 20, 30, 40, 50, 60, 100], sizes: ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0'] },
  { id: 'run-240v', supply: supplyOf('s240'), amps: [15, 20, 30, 40, 50, 60, 100], sizes: ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0'] },
  { id: 'run-12v', supply: supplyOf('dc12'), amps: [2, 5, 10, 15, 20, 30, 50], sizes: ['18', '16', '14', '12', '10', '8', '6', '4', '2', '1/0', '2/0'] },
  { id: 'run-24v', supply: supplyOf('dc24'), amps: [2, 5, 10, 15, 20, 30, 50], sizes: ['18', '16', '14', '12', '10', '8', '6', '4', '2', '1/0', '2/0'] },
];

/** The copper size a run needs, by distance: 120 V and 240 V circuits, 3 %, terminals of unknown rating. */
export const BY_DISTANCE = {
  lengths: [25, 50, 75, 100, 150, 200, 250, 300, 400, 500],
  groups: [
    { supply: supplyOf('s120'), amps: [15, 20, 30] },
    { supply: supplyOf('s240'), amps: [20, 30, 40, 50, 60, 100, 200] },
  ],
};

export interface PerAmpRow {
  size: SizeKey;
  cuDc: number;
  cuPvc: number | null;
  cuSteel: number | null;
  alDc: number | null;
  alPvc: number | null;
  alSteel: number | null;
}

/** Volts lost by 1 A over 100 ft one way on a two-wire circuit: 2 × Z ÷ 10. */
function perAmp(circuit: NecCircuit, material: Material, size: SizeKey, raceway: 'pvc' | 'steel' = 'pvc'): number | null {
  const z = necImpedance({ circuit, size, material, raceway });
  return z ? (necFactor(circuit) * z.z * 100) / 1000 : null;
}

export const PER_AMP_ROWS: PerAmpRow[] = necDropSizes('dc', 'Cu')
  .slice(0, necDropSizes('dc', 'Cu').indexOf('1000') + 1)
  .map((size) => ({
    size,
    cuDc: perAmp('dc', 'Cu', size) as number,
    cuPvc: perAmp('single', 'Cu', size),
    cuSteel: perAmp('single', 'Cu', size, 'steel'),
    alDc: perAmp('dc', 'Al', size),
    alPvc: perAmp('single', 'Al', size),
    alSteel: perAmp('single', 'Al', size, 'steel'),
  }));

export function perAmpRow(size: SizeKey): PerAmpRow {
  const row = PER_AMP_ROWS.find((r) => r.size === size);
  if (!row) throw new Error(`voltage drop chart: no per-ampere row for ${size}`);
  return row;
}

/** Three-phase against two-wire: √3 ÷ 2 of the drop, 2 ÷ √3 of the run. */
export const THREE_PHASE_SHARE = Math.sqrt(3) / 2;

// ── The drop against distance: 20 A on 120 V ────────────────────────────────────────────────────────────────────────

export const LINES = {
  supply: supplyOf('s120'),
  amps: 20,
  maxFt: 300,
  sizes: ['12', '10', '8', '6', '4'] as SizeKey[],
};

export function linePct(size: SizeKey, ft: number): number {
  const r = necDrop({ ...base(LINES.supply.circuit, 'Cu'), volts: LINES.supply.volts, size, amps: LINES.amps, lengthFt: ft });
  if (!r) throw new Error(`voltage drop chart: no run for ${size}`);
  return r.vdPct;
}

// ── Examples in the text ────────────────────────────────────────────────────────────────────────────────────────────

function run(supply: ChartSupply, size: SizeKey, amps: number, lengthFt: number, extra: { sets?: number; tempC?: number; material?: Material } = {}): NecDrop {
  const { material = 'Cu', ...rest } = extra;
  const r = necDrop({ ...base(supply.circuit, material), volts: supply.volts, size, amps, lengthFt, ...rest });
  if (!r) throw new Error(`voltage drop chart: no run for ${size}`);
  return r;
}

const S120 = supplyOf('s120');
const S240 = supplyOf('s240');

/** 100 ft of 12 AWG copper at 20 A on 120 V, and the ways out of its drop. */
export const RUN_100 = run(S120, '12', 20, 100);
export const FIXES = {
  larger: run(S120, '10', 20, 100),
  higherVoltage: run(S240, '12', 10, 100),
  shorter: run(S120, '12', 20, 50),
  cooler: run(S120, '12', 20, 100, { tempC: 30 }),
  oneSet: run(S240, '4/0', 200, 100),
  twoSets: run(S240, '4/0', 200, 100, { sets: 2 }),
  aluminum: run(S120, '12', 20, 100, { material: 'Al' }),
};
/** 300 ft at 20 A on 120 V: the drop on 10 AWG, and the size that stays within 3 %. */
export const RUN_300 = run(S120, '10', 20, 300);
export const RUN_300_SIZE = sizeForRun(S120, 'Cu', 20, 300) as NecDrop;
/** 200 ft at 50 A on 240 V, a question readers bring. */
export const RUN_200_50 = sizeForRun(S240, 'Cu', 50, 200) as NecDrop;
