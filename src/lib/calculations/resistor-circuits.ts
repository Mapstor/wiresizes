// Resistors in series and in parallel, the voltage divider and the dropping resistor (WSZ-053, moved from
// voltagedropcalculator.org): V = I × R across every resistor; in series one current and drops that add up to the source
// (Kirchhoff's voltage law), in parallel one voltage and currents that add up (Kirchhoff's current law). A dropping resistor is
// (supply − load) ÷ current, with its neighbours in the E24 series. Volts, amperes, ohms and watts throughout; siValue picks
// the prefix a value is shown with. Resistor lists are read the way people write them: "100, 4.7k, 1M".
import { E24 } from '../verified/e-series';
import type { UnitSymbol, ValueFormat } from './format';

export const ENGINE_ID = 'resistor-circuits';
export const DOMAINS = ['doe-electrical-science', 'e-series'];

export const CIRCUIT_LIMITS = {
  volts: [0.1, 1000],
  ohms: [0.1, 1e7],
  amps: [1e-6, 100],
  resistors: 10,
} as const;
/** Results show three significant figures; voltages from 1 V up show two decimals. */
export const CIRCUIT_SIG = 3;

/** Float noise off (12 − 1.7 × … ends where it does on paper). */
const clean = (value: number) => Number(value.toPrecision(12));
const inside = (value: number, [lo, hi]: readonly [number, number]) => Number.isFinite(value) && value >= lo && value <= hi;
export const voltsOk = (v: number) => inside(v, CIRCUIT_LIMITS.volts);
export const ohmsOk = (r: number) => inside(r, CIRCUIT_LIMITS.ohms);
export const ampsOk = (a: number) => inside(a, CIRCUIT_LIMITS.amps);

// ── Circuits ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface ResistorResult {
  ohms: number;
  /** The voltage across it, the current through it and the heat it gives off. */
  volts: number;
  amps: number;
  watts: number;
  /** Series: the voltage left after it, measured from the source's negative terminal. */
  afterV: number;
}

export interface CircuitResult {
  kind: 'series' | 'parallel';
  volts: number;
  /** All the resistors as one. */
  totalOhms: number;
  totalAmps: number;
  totalWatts: number;
  each: ResistorResult[];
}

function listOk(volts: number, ohms: readonly number[]): boolean {
  return voltsOk(volts) && ohms.length >= 1 && ohms.length <= CIRCUIT_LIMITS.resistors && ohms.every(ohmsOk);
}

/** One path: the same current through every resistor, and drops in proportion to the resistances. */
export function seriesCircuit(volts: number, ohms: readonly number[]): CircuitResult | null {
  if (!listOk(volts, ohms)) return null;
  const totalOhms = clean(ohms.reduce((sum, r) => sum + r, 0));
  const totalAmps = volts / totalOhms;
  let passed = 0;
  const each = ohms.map((r) => {
    passed += r;
    return {
      ohms: r,
      volts: clean((volts * r) / totalOhms),
      amps: totalAmps,
      watts: totalAmps * totalAmps * r,
      afterV: clean(volts - (volts * clean(passed)) / totalOhms),
    };
  });
  return { kind: 'series', volts, totalOhms, totalAmps, totalWatts: volts * totalAmps, each };
}

/** Every resistor straight across the source: the same voltage, and currents in inverse proportion to the resistances. */
export function parallelCircuit(volts: number, ohms: readonly number[]): CircuitResult | null {
  if (!listOk(volts, ohms)) return null;
  const totalOhms = clean(1 / ohms.reduce((sum, r) => sum + 1 / r, 0));
  const totalAmps = volts / totalOhms;
  const each = ohms.map((r) => ({ ohms: r, volts, amps: volts / r, watts: (volts * volts) / r, afterV: 0 }));
  return { kind: 'parallel', volts, totalOhms, totalAmps, totalWatts: volts * totalAmps, each };
}

/** The voltage across r2 of a divider, alone or with a load across it, V. */
export function dividerVolts(volts: number, r1: number, r2: number, loadOhms?: number): number {
  const lower = loadOhms === undefined ? r2 : 1 / (1 / r2 + 1 / loadOhms);
  return clean((volts * lower) / (r1 + lower));
}

// ── The dropping resistor ───────────────────────────────────────────────────────────────────────────────────────────

/** A device that draws a set current, or an LED, whose voltage is its forward voltage. */
export type LoadKind = 'device' | 'led';

export interface StandardValue {
  ohms: number;
  /** Device: the voltage it gets at its current. LED: its forward voltage. */
  loadV: number;
  /** LED: the current this value lets through. Device: its current. */
  amps: number;
  watts: number;
}

export interface DroppingResistor {
  kind: LoadKind;
  supplyV: number;
  loadV: number;
  amps: number;
  /** What the resistor takes, V. */
  dropV: number;
  ohms: number;
  watts: number;
  /** The E24 values next to it, one when it is a standard value itself, else the one below and the one above. */
  nearest: StandardValue[];
  /** Device: the voltage it gets with this resistor at none, half and one and a half times its current. */
  curve: { share: number; amps: number; loadV: number }[];
}

/** Null when an input is out of range or the load needs the whole supply or more. */
export function droppingResistor(input: { kind: LoadKind; supplyV: number; loadV: number; amps: number }): DroppingResistor | null {
  const { kind, supplyV, loadV, amps } = input;
  if (!voltsOk(supplyV) || !voltsOk(loadV) || !ampsOk(amps) || loadV >= supplyV) return null;
  const dropV = clean(supplyV - loadV);
  const ohms = clean(dropV / amps);
  const nearest = e24Neighbours(ohms).map((r) =>
    kind === 'led'
      ? { ohms: r, loadV, amps: dropV / r, watts: (dropV * dropV) / r }
      : { ohms: r, loadV: clean(supplyV - amps * r), amps, watts: amps * amps * r },
  );
  const curve =
    kind === 'device' ? [0, 0.5, 1, 1.5].map((share) => ({ share, amps: share * amps, loadV: Math.max(0, clean(supplyV - share * dropV)) })) : [];
  return { kind, supplyV, loadV, amps, dropV, ohms, watts: dropV * amps, nearest, curve };
}

/** The E24 values next to a resistance: itself when it is one, else the one below and the one above. */
export function e24Neighbours(ohms: number): number[] {
  const decade = Math.floor(Math.log10(ohms)) - 1;
  const values: number[] = [];
  for (let e = decade - 1; e <= decade + 1; e++) for (const m of E24) values.push(Number(`${m}e${e}`));
  const same = values.find((v) => Math.abs(v / ohms - 1) < 1e-9);
  if (same !== undefined) return [same];
  return [Math.max(...values.filter((v) => v < ohms)), Math.min(...values.filter((v) => v > ohms))];
}

// ── Reading a list of resistors ─────────────────────────────────────────────────────────────────────────────────────

/** "100", "4.7k", "4k7", "1M", "330R", "2.2 kΩ": the ohms, or NaN. A small m would be milliohms and is refused. */
export function readOhms(text: string): number {
  const m = /^(\d+(?:\.\d+)?|\.\d+)\s*(k|K|M|R|r)?(\d+)?\s*(?:Ω|Ω|ohms?)?$/u.exec(text.trim());
  if (!m) return Number.NaN;
  const [, whole, letter, tail] = m;
  if (tail !== undefined && (!letter || whole.includes('.'))) return Number.NaN;
  const factor = letter === 'M' ? 1e6 : letter === 'k' || letter === 'K' ? 1e3 : 1;
  return clean(Number(tail === undefined ? whole : `${whole}.${tail}`) * factor);
}

/** "4,700" is one number, "100,220" two: a grouped number counts as one when it is a value resistors are made in. */
function groupedValue(token: string): number | null {
  if (!/^\d{1,3}(,\d{3})+$/.test(token)) return null;
  const value = Number(token.replace(/,/g, ''));
  return value > 0 && e24Neighbours(value).length === 1 ? value : null;
}

/** A list as typed: "100, 220, 330", "100 220 330", "4,700; 10k". A space before k, M or Ω belongs to its number. */
export function readResistors(text: string): number[] {
  return text
    .replace(/(\d)\s+(?=(?:[kKMR](?:Ω|Ω|ohms?)?|Ω|Ω|ohms?)(?![\p{L}\p{N}]))/gu, (_, digit: string) => digit)
    .split(/[;\s]+|,\s+/)
    .flatMap((token) => {
      const one = groupedValue(token);
      return one === null
        ? token
            .split(',')
            .filter((t) => t !== '')
            .map(readOhms)
        : [one];
    });
}

// ── Showing a value ─────────────────────────────────────────────────────────────────────────────────────────────────

export type Quantity = 'V' | 'A' | 'W' | 'Ω';

const PREFIXES: Record<Quantity, readonly (readonly [number, UnitSymbol])[]> = {
  V: [
    [1, 'V'],
    [1e-3, 'mV'],
    [1e-6, 'µV'],
    [1e-9, 'nV'],
    [1e-12, 'pV'],
  ],
  A: [
    [1, 'A'],
    [1e-3, 'mA'],
    [1e-6, 'µA'],
    [1e-9, 'nA'],
    [1e-12, 'pA'],
  ],
  W: [
    [1e3, 'kW'],
    [1, 'W'],
    [1e-3, 'mW'],
    [1e-6, 'µW'],
    [1e-9, 'nW'],
    [1e-12, 'pW'],
  ],
  Ω: [
    [1e6, 'MΩ'],
    [1e3, 'kΩ'],
    [1, 'Ω'],
  ],
};

export interface ShownValue {
  v: number;
  unit: UnitSymbol;
  format?: ValueFormat;
}

/**
 * A result with the prefix that suits it, chosen after rounding (0.9996 V is 1.00 V): three significant figures, and two
 * decimals for volts from 1 V up, so drops add up on the page. Below a billionth of a unit it is shown as 0.
 */
export function siValue(value: number, quantity: Quantity): ShownValue {
  const rounded = Math.abs(Number(value.toPrecision(CIRCUIT_SIG)));
  const list = PREFIXES[quantity];
  if (!(rounded >= 1e-12)) return { v: 0, unit: quantity };
  const [factor, unit] = list.find(([f]) => rounded >= f * (1 - 1e-12)) ?? list[list.length - 1];
  const v = clean(value / factor);
  if (quantity === 'V' && factor === 1) return { v, unit, format: { fixed: 2 } };
  return { v, unit, format: { sig: CIRCUIT_SIG } };
}

/** A value the reader entered, or a standard value: every figure it has ("4.7 kΩ", "12 V", "20 mA"). */
export function siEntered(value: number, quantity: Quantity): ShownValue {
  if (value === 0) return { v: 0, unit: quantity };
  const list = PREFIXES[quantity];
  const [factor, unit] = list.find(([f]) => Math.abs(value) >= f * (1 - 1e-12)) ?? list[list.length - 1];
  return { v: clean(value / factor), unit, format: { upTo: 6 } };
}

/** The number a shown value prints, back in base units: whether a line's printed terms give its printed result. */
export function shownNumber(value: number, quantity: Quantity): number {
  const s = siValue(value, quantity);
  const factor = PREFIXES[quantity].find(([, unit]) => unit === s.unit)?.[0] ?? 1;
  const printed = s.format && 'fixed' in s.format ? Number(s.v.toFixed(s.format.fixed)) : Number(s.v.toPrecision(CIRCUIT_SIG));
  return clean(printed * factor);
}
