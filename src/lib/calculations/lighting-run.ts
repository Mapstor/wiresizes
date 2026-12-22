// Low-voltage lighting runs (WSZ-053, moved from voltagedropcalculator.org): the voltage at every light on a 12 V or 24 V
// cable. A light draws its rated watts (or volt-amperes) at the system voltage, held as a fixed current. Each stretch of cable
// carries the current of the lights beyond it (Kirchhoff's current law) and loses that current times the resistance of its two
// conductors, NEC Chapter 9 Table 8's stranded copper at 75 °C; the stretches' losses add up (Kirchhoff's voltage law).
// lightWirings compares five ways to feed the same lights with the same cable; lightsAtConstantPower gives the voltages when
// the drivers hold their watts instead of their current. A size also has to carry the current: Table 310.16's 60 °C column from
// 14 AWG up, 240.4(D)'s limits for continuous loads on 18 and 16 AWG, since lights burn for hours.
import { ROWS_240_4_D, conditions240_4D } from '../verified/nec-240-4-d';
import { columnKey, table31016 } from '../verified/nec-310-16';
import { LIGHTING_RULES } from '../verified/nec-411';
import { table8R } from '../verified/nec-ch9-table8';
import type { SizeKey } from '../verified/awg';

export const ENGINE_ID = 'lighting-run';
export const DOMAINS = ['nec-ch9-t8-t9', 'doe-electrical-science', 'nec-411', 'nec-310-16', 'nec-240-4-d'];

export type LightSystem = 12 | 24;
/** 'along': the first light at firstFt and the others gapFt apart; 'end': all of them at firstFt. */
export type LightPlacement = 'along' | 'end';

export const LIGHT_SYSTEMS: readonly LightSystem[] = [12, 24];
/** The copper sizes offered, thinnest first. */
export const LIGHT_SIZES: readonly SizeKey[] = ['18', '16', '14', '12', '10', '8'];
/** The supply ends at 411.3's highest AC voltage. */
export const LIGHT_LIMITS = {
  supplyV: [6, LIGHTING_RULES.acV],
  lights: [1, 40],
  watts: [0.1, 300],
  firstFt: [1, 1000],
  gapFt: [1, 500],
} as const;
/** Where the lowest voltage to accept starts: 10 % under the system voltage. */
export const LIGHT_MARGIN_PCT = 10;
/** Voltages show two decimals. */
export const LIGHT_DECIMALS = 2;

export interface LightInput {
  system: LightSystem;
  /** The voltage the transformer puts on the cable. */
  supplyV: number;
  size: SizeKey;
  placement: LightPlacement;
  lights: number;
  /** Watts or volt-amperes of one light. */
  watts: number;
  /** Feet of cable from the transformer to the first light, or to all of them. */
  firstFt: number;
  gapFt: number;
}

export interface LightStretch {
  fromFt: number;
  toFt: number;
  /** The lights fed through this stretch and their current, A. */
  feeds: number;
  amps: number;
  dropV: number;
}

export interface Light {
  ft: number;
  volts: number;
  dropV: number;
}

export interface LightRun {
  input: LightInput;
  /** One light's current, A. */
  ampsEach: number;
  totalAmps: number;
  totalWatts: number;
  /** Ω per 1000 ft of one conductor (Table 8), and per foot of cable, out and back. */
  ohmsPerKft: number;
  loopOhmsPerFt: number;
  stretches: LightStretch[];
  lights: Light[];
  first: Light;
  last: Light;
  cableFt: number;
  /** The lights' distances added up, ft. */
  lightFeet: number;
  dropV: number;
  /** The drop in percent of the supply. */
  dropPct: number;
  /** The supply that would give the last light the system voltage. */
  supplyNeededV: number;
  /** Heat in the cable, W. */
  lossW: number;
  /** The drop would use up the whole supply, so the lights cannot draw this current. */
  overSupply: boolean;
  /** The most this size may carry, A, and whether that covers the lights. */
  limitA: number;
  carries: boolean;
}

/** A voltage as the page shows it; comparisons with the reader's lowest voltage use it. */
export function lightShown(volts: number): number {
  return Number(volts.toFixed(LIGHT_DECIMALS));
}

/** Float noise off, so a sum of decimals that ends in a 5 rounds the way it does on paper (10.845 → 10.85). */
const clean = (value: number) => Number(value.toPrecision(12));

/** The most a copper cable of this size may carry: 60 °C column of Table 310.16, or 240.4(D)'s continuous load on 18 and 16 AWG. */
export function lightCableLimitA(size: SizeKey): number {
  const rated = table31016(size, columnKey('Cu', 60));
  if (rated !== null) return rated;
  const row = ROWS_240_4_D.find((r) => r.size === size && r.material === 'Cu');
  const conditions = row ? conditions240_4D(row) : null;
  if (!conditions) throw new Error(`lighting-run: no current limit for ${size} AWG`);
  return conditions.continuousMaxA;
}

const inside = (value: number, [lo, hi]: readonly [number, number]) => Number.isFinite(value) && value >= lo && value <= hi;

export function lightInputValid(input: LightInput): boolean {
  return (
    LIGHT_SYSTEMS.includes(input.system) &&
    LIGHT_SIZES.includes(input.size) &&
    inside(input.supplyV, LIGHT_LIMITS.supplyV) &&
    Number.isInteger(input.lights) &&
    inside(input.lights, LIGHT_LIMITS.lights) &&
    inside(input.watts, LIGHT_LIMITS.watts) &&
    inside(input.firstFt, LIGHT_LIMITS.firstFt) &&
    (input.placement === 'end' || input.lights === 1 || inside(input.gapFt, LIGHT_LIMITS.gapFt))
  );
}

/** Each light's distance from the transformer along the cable, ft. */
export function lightDistances(input: Pick<LightInput, 'placement' | 'lights' | 'firstFt' | 'gapFt'>): number[] {
  return Array.from({ length: input.lights }, (_, k) => (input.placement === 'along' ? input.firstFt + k * input.gapFt : input.firstFt));
}

/** The voltages along one cable that passes every light, or null for an input out of range. */
export function lightRun(input: LightInput): LightRun | null {
  const ohmsPerKft = table8R(input.size, 'Cu');
  if (!lightInputValid(input) || ohmsPerKft === null) return null;
  const ampsEach = input.watts / input.system;
  const loopOhmsPerFt = (2 * ohmsPerKft) / 1000;
  const at = lightDistances(input);
  const stretches: LightStretch[] = [];
  const lights: Light[] = [];
  let from = 0;
  let dropV = 0;
  let lossW = 0;
  at.forEach((ft, k) => {
    const length = ft - from;
    if (length > 0) {
      const feeds = input.lights - k;
      const amps = feeds * ampsEach;
      const lost = amps * loopOhmsPerFt * length;
      stretches.push({ fromFt: from, toFt: ft, feeds, amps, dropV: lost });
      dropV += lost;
      lossW += amps * lost;
    }
    lights.push({ ft, volts: clean(input.supplyV - dropV), dropV: clean(dropV) });
    from = ft;
  });
  const last = lights[lights.length - 1];
  dropV = last.dropV;
  const totalAmps = input.lights * ampsEach;
  const limitA = lightCableLimitA(input.size);
  return {
    input,
    ampsEach,
    totalAmps,
    totalWatts: input.lights * input.watts,
    ohmsPerKft,
    loopOhmsPerFt,
    stretches,
    lights,
    first: lights[0],
    last,
    cableFt: at[at.length - 1],
    lightFeet: at.reduce((sum, ft) => sum + ft, 0),
    dropV,
    dropPct: (dropV / input.supplyV) * 100,
    supplyNeededV: clean(input.system + dropV),
    lossW,
    overSupply: dropV >= input.supplyV,
    limitA,
    carries: clean(totalAmps) <= limitA,
  };
}

/** The same lights on every size offered, thinnest first. */
export function lightSizes(input: LightInput): LightRun[] {
  return LIGHT_SIZES.map((size) => lightRun({ ...input, size })).filter((run): run is LightRun => run !== null);
}

/** Whether a run keeps its last light at or above `lowestV`, as shown, on a cable that carries the current. */
export function lightRunOk(run: LightRun, lowestV: number): boolean {
  return run.carries && lightShown(run.last.volts) >= lowestV;
}

/** The thinnest size that does both, or null when none of those offered does. */
export function lightMinSize(input: LightInput, lowestV: number): LightRun | null {
  return lightSizes(input).find((run) => lightRunOk(run, lowestV)) ?? null;
}

/**
 * The voltages when every driver holds its watts, so its current rises as its voltage falls; null when no steady state is left
 * (the cable cannot deliver that power).
 */
export function lightsAtConstantPower(input: LightInput): number[] | null {
  const run = lightRun(input);
  if (!run) return null;
  const at = run.lights.map((l) => l.ft);
  let volts = run.lights.map(() => input.supplyV);
  for (let round = 0; round < 500; round++) {
    const amps = volts.map((v) => input.watts / v);
    const next: number[] = [];
    let from = 0;
    let level = input.supplyV;
    at.forEach((ft, k) => {
      const carried = amps.slice(k).reduce((sum, a) => sum + a, 0);
      level -= carried * run.loopOhmsPerFt * (ft - from);
      next.push(level);
      from = ft;
    });
    if (next.some((v) => !(v > 0))) return null;
    const moved = Math.max(...next.map((v, k) => Math.abs(v - volts[k])));
    volts = next;
    if (moved < 1e-9) return volts;
  }
  return null;
}

// ── Five ways to feed the same lights ───────────────────────────────────────────────────────────────────────────────

/** One cable past them all, two cables, a cable to the middle of the row, a loop, or a cable to each light. */
export type LightWiring = 'run' | 'two' | 'tee' | 'loop' | 'each';
export const LIGHT_WIRINGS: readonly LightWiring[] = ['run', 'two', 'tee', 'loop', 'each'];
/** From this many lights up the five differ. */
export const LIGHT_WIRINGS_FROM = 3;

export interface WiringResult {
  wiring: LightWiring;
  volts: number[];
  lowestV: number;
  highestV: number;
  /** The difference between the best and the worst light. */
  spreadV: number;
  cableFt: number;
  /** The most current on one cable at the transformer, A. */
  cableAmps: number;
}

/**
 * The lights of an 'along' run fed five ways with the same cable, on a straight row away from the transformer. Two cables:
 * the nearer half of the lights on one, the rest on another that runs straight to them. Tee: one cable to the middle of the
 * row, feeding both ways from there. Loop: out past every light and straight back to the same terminals. Null for a run the five ways do not apply to.
 */
export function lightWirings(input: LightInput): WiringResult[] | null {
  const run = lightRun(input);
  if (!run || input.placement !== 'along' || input.lights < LIGHT_WIRINGS_FROM) return null;
  const x = run.lights.map((l) => l.ft);
  const n = x.length;
  const unit = run.ampsEach * run.loopOhmsPerFt;
  const end = x[n - 1];
  const near = Math.ceil(n / 2);
  const middle = (x[0] + end) / 2;
  const loop = 2 * end;
  // the drop at light k: one light's current times the cable both lights j and k share, summed over j
  const shared: Record<LightWiring, (j: number, k: number) => number> = {
    run: (j, k) => Math.min(x[j], x[k]),
    two: (j, k) => (j < near === k < near ? Math.min(x[j], x[k]) : 0),
    tee: (j, k) => {
      const a = x[j] - middle;
      const b = x[k] - middle;
      return middle + (a * b > 0 ? Math.min(Math.abs(a), Math.abs(b)) : 0);
    },
    loop: (j, k) => (Math.min(x[j], x[k]) * (loop - Math.max(x[j], x[k]))) / loop,
    each: (j, k) => (j === k ? x[k] : 0),
  };
  const cable: Record<LightWiring, number> = {
    run: end,
    two: x[near - 1] + end,
    tee: middle + (end - x[0]),
    loop,
    each: run.lightFeet,
  };
  const share: Record<LightWiring, number> = { run: n, two: near, tee: n, loop: loopShare(x, loop), each: 1 };
  return LIGHT_WIRINGS.map((wiring) => {
    const volts = x.map((_, k) => clean(input.supplyV - unit * x.reduce((sum, _x, j) => sum + shared[wiring](j, k), 0)));
    const lowestV = Math.min(...volts);
    const highestV = Math.max(...volts);
    return { wiring, volts, lowestV, highestV, spreadV: clean(highestV - lowestV), cableFt: cable[wiring], cableAmps: share[wiring] * run.ampsEach };
  });
}

/** How many lights' worth of current the busier end of a loop carries. */
function loopShare(x: number[], loop: number): number {
  const outbound = x.reduce((sum, ft) => sum + (loop - ft) / loop, 0);
  return Math.max(outbound, x.length - outbound);
}

// ── The wire size chart ─────────────────────────────────────────────────────────────────────────────────────────────

/** The chart's run: this many lights, evenly spaced, the first one spacing from the transformer. More lights drop less. */
export const LIGHT_CHART_LIGHTS = 8;

/** With n lights spaced evenly from the first on, the last loses this share of what all of them at the far end would. */
export function lightSpreadShare(lights: number): number {
  return (lights + 1) / (2 * lights);
}

/** `watts` as LIGHT_CHART_LIGHTS lights spread evenly over `lengthFt`. */
function chartInput(system: LightSystem, watts: number, lengthFt: number, size: SizeKey): LightInput {
  const gapFt = lengthFt / LIGHT_CHART_LIGHTS;
  return { system, supplyV: system, size, placement: 'along', lights: LIGHT_CHART_LIGHTS, watts: watts / LIGHT_CHART_LIGHTS, firstFt: gapFt, gapFt };
}

/** The thinnest size that keeps the last of the chart's lights at or above `lowestV` and carries them; null when none is enough. */
export function lightChartSize(system: LightSystem, watts: number, lengthFt: number, lowestV: number): SizeKey | null {
  return lightMinSize(chartInput(system, watts, lengthFt, '12'), lowestV)?.input.size ?? null;
}

/** The longest run in whole feet on which `size` does that; null when it can't carry the current. */
export function lightLongestRun(system: LightSystem, watts: number, size: SizeKey, lowestV: number): number | null {
  const ok = (ft: number) => {
    const run = lightRun(chartInput(system, watts, ft, size));
    return run !== null && lightRunOk(run, lowestV);
  };
  const shortest = LIGHT_CHART_LIGHTS;
  if (!ok(shortest)) return null;
  let ft = shortest;
  while (ok(ft + 1)) ft += 1;
  return ft;
}
