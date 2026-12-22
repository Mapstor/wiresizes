// How deep a run lies and how deep to dig for it (WSZ-056, /guides/conduit-burial-depth): NEC 2023 Table 300.5(A) read with
// its Note 4, by which a wiring method that carries one of the two small circuits of columns 4 and 5 may take the
// shallower of the two depths, and the trench that leaves this cover once the conduit itself lies in it. Cover runs from the
// top of the run to the top of the surface (Note 1), so the trench is the cover plus the conduit's outside diameter, rounded
// up to the next quarter inch. Nothing else is rounded.
import { conduitDiameters, dimensionDomain } from '../verified/conduit-dimensions';
import { NEC_300_5_DOMAIN, buryCover } from '../verified/nec-300-5';
import type { BuryWhat, BuryWhere, Cover } from '../verified/nec-300-5';

export const ENGINE_ID = 'burial-depth';
export const DOMAINS = [NEC_300_5_DOMAIN, 'mfr-steel-conduit', 'mfr-pvc-conduit'];
export const BURIAL_DEPTH_CALC = `calc:${ENGINE_ID}`;

/** What lies in the ground: columns 1 to 3 of the table, EMT beside the other conduits of column 3. */
export type RunMethod = Exclude<BuryWhat, 'gfci' | 'low-voltage'>;
/** What it feeds: anything, or one of the two circuits of columns 4 and 5. */
export type RunCircuit = 'any' | 'gfci' | 'low-voltage';
/** Where it lies: every row of the table but the airport's. */
export type RunPlace = Exclude<BuryWhere, 'runway'>;

export interface RunCover {
  cover: Cover;
  /** The wiring method's own cover, columns 1 to 3. */
  method: Cover;
  /** The circuit's cover, columns 4 and 5, or null for any other circuit. */
  circuit: Cover | null;
  /** Which of the two the run takes: the circuit's only where it is less (Note 4). */
  by: 'method' | 'circuit';
  /** Cable or conductors under a building: only in a raceway, or as MC or MI cable made for burial. */
  onlyInRaceway: boolean;
}

/** The minimum cover of a run, Table 300.5(A) with Note 4. */
export function runCover(method: RunMethod, circuit: RunCircuit, place: RunPlace): RunCover {
  const own = buryCover(method, place);
  const small = circuit === 'any' ? null : buryCover(circuit, place);
  // under a slab, columns 4 and 5 give a raceway less cover than the cable by itself
  const forCircuit = small === null ? null : method !== 'direct' && small.inRaceway ? small.inRaceway : small.cover;
  const less = forCircuit !== null && forCircuit.inches < own.cover.inches;
  return {
    cover: less ? (forCircuit as Cover) : own.cover,
    method: own.cover,
    circuit: forCircuit,
    by: less ? 'circuit' : 'method',
    onlyInRaceway: own.onlyInRaceway === true,
  };
}

/** The raceway whose outside diameter stands for each method; RMC for metal conduit, since IMC is a little slimmer. */
const OUTSIDE: Record<Exclude<RunMethod, 'direct'>, string> = { nonmetallic: 'pvc-40', rmc: 'rmc', emt: 'emt' };

export interface Outside {
  inches: number;
  domain: string;
}

/** The conduit's outside diameter, or null for cable and for a trade size its maker doesn't list. */
export function runOutside(method: RunMethod, trade: string): Outside | null {
  if (method === 'direct') return null;
  const id = OUTSIDE[method];
  const d = conduitDiameters(id, trade);
  const domain = dimensionDomain(id);
  return d === null || domain === null ? null : { inches: d.od, domain };
}

const QUARTERS = 4;

/** The trench: cover plus conduit, up to the next quarter inch. */
export function digDepth(coverIn: number, outsideIn: number): number {
  return Math.ceil((coverIn + outsideIn) * QUARTERS - 1e-9) / QUARTERS;
}

/** Inches as a tape shows them: 19.25 → "19-1/4", 20.5 → "20-1/2", 6 → "6". */
export function tapeInches(v: number): string {
  const whole = Math.floor(v);
  const q = Math.round((v - whole) * QUARTERS);
  if (Math.abs(whole + q / QUARTERS - v) > 1e-9) throw new Error(`tapeInches: ${v} is not a whole number of quarter inches`);
  const part = ['', '1/4', '1/2', '3/4'][q];
  return part === '' ? String(whole) : whole === 0 ? part : `${whole}-${part}`;
}
