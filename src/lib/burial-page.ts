// What /guides/conduit-burial-depth shows (WSZ-056): the choices of its tool, Table 300.5(A) as rows, and the trench for each
// conduit size. Depths from src/lib/calculations/burial-depth.ts and src/lib/verified/nec-300-5.ts. Pure data, no JSX.
import { digDepth, runCover, runOutside } from './calculations/burial-depth';
import type { RunCircuit, RunMethod, RunPlace } from './calculations/burial-depth';
import { conduitDiameters } from './verified/conduit-dimensions';
import { buryCover } from './verified/nec-300-5';
import type { BuryCover, BuryWhat, BuryWhere } from './verified/nec-300-5';

/** From the house outward, the order of the drawing. */
export const RUN_PLACES: RunPlace[] = ['building', 'slab', 'dwelling-driveway', 'general', 'trench-concrete', 'street'];
/** The same places by how often a run meets them, for the select. */
export const PICK_PLACES: RunPlace[] = ['general', 'dwelling-driveway', 'street', 'slab', 'trench-concrete', 'building'];
export const RUN_METHODS: RunMethod[] = ['nonmetallic', 'direct', 'rmc', 'emt'];
export const RUN_CIRCUITS: RunCircuit[] = ['any', 'gfci', 'low-voltage'];

export const BURY_START: { method: RunMethod; circuit: RunCircuit; place: RunPlace; trade: string } = {
  method: 'nonmetallic',
  circuit: 'any',
  place: 'general',
  trade: '3/4',
};

export const METHOD_NAMES: Record<RunMethod, { pick: string; head: string }> = {
  nonmetallic: { pick: 'PVC conduit', head: 'PVC conduit' },
  direct: { pick: 'Cable, no conduit', head: 'Cable without conduit' },
  rmc: { pick: 'Rigid or IMC', head: 'Rigid metal conduit or IMC' },
  emt: { pick: 'EMT', head: 'EMT' },
};
export const CIRCUIT_NAMES: Record<RunCircuit, string> = {
  any: 'Any circuit',
  gfci: 'GFCI circuit, 120 V, 20 A',
  'low-voltage': 'Low-voltage lights, 30 V',
};
export const PLACE_NAMES: Record<RunPlace, { pick: string; head: string }> = {
  general: { pick: 'Lawn, garden', head: 'under a lawn' },
  'dwelling-driveway': { pick: 'Home driveway', head: 'under a home driveway' },
  street: { pick: 'Street, parking lot', head: 'under a street' },
  slab: { pick: 'Patio slab, 4 in thick', head: 'under a patio slab' },
  'trench-concrete': { pick: 'Concrete cap, 2 in thick', head: 'under a concrete cap' },
  building: { pick: 'Under a building', head: 'under a building' },
};

/** The trade sizes of the size select and of the trench table: those all three conduits come in. */
export const BURY_TRADES = ['1/2', '3/4', '1', '1-1/4', '1-1/2', '2', '2-1/2', '3', '3-1/2', '4'];

/** Minimum cover of a method and circuit in each place of the drawing, in. */
export function coversOf(method: RunMethod, circuit: RunCircuit): Record<RunPlace, number> {
  return Object.fromEntries(RUN_PLACES.map((p) => [p, runCover(method, circuit, p).cover.inches])) as Record<RunPlace, number>;
}

/** The drawn conduit: outside and inside diameter, in; null for cable. */
export function boreOf(method: RunMethod, trade: string): { od: number; inside: number } | null {
  if (method === 'direct') return null;
  const d = conduitDiameters(method === 'nonmetallic' ? 'pvc-40' : method, trade);
  if (!d) throw new Error(`burial page: no diameters for ${method} ${trade}`);
  return { od: d.od, inside: d.id };
}

// ── Table 300.5(A) ───────────────────────────────────────────────────────────────────────────────────────────────

/** The table's columns in the reader's words. */
export const COVER_COLUMNS: BuryWhat[] = ['direct', 'rmc', 'nonmetallic', 'gfci', 'low-voltage'];
export const COVER_PLACES: BuryWhere[] = ['general', 'trench-concrete', 'building', 'slab', 'street', 'dwelling-driveway', 'runway'];
export const COVER_TABLE: { where: BuryWhere; cells: { what: BuryWhat; c: BuryCover }[] }[] = COVER_PLACES.map((where) => ({
  where,
  cells: COVER_COLUMNS.map((what) => ({ what, c: buryCover(what, where) })),
}));
// EMT shares the plastic conduits' column in every row: one column stands for both
for (const where of COVER_PLACES) {
  if (buryCover('emt', where).cover.inches !== buryCover('nonmetallic', where).cover.inches) throw new Error('burial page: EMT left column 3');
}

// ── The trench ───────────────────────────────────────────────────────────────────────────────────────────────────

export interface TrenchRow {
  trade: string;
  /** Outside diameter of PVC and of rigid metal conduit, the same at every trade size, in. */
  od: number;
  pvcLawn: number;
  rmcLawn: number;
  /** Any conduit under a home driveway, and under a street. */
  driveway: number;
  street: number;
}

const depthOf = (method: RunMethod, place: RunPlace, od: number) => digDepth(runCover(method, 'any', place).cover.inches, od);

export const TRENCH_ROWS: TrenchRow[] = BURY_TRADES.map((trade) => {
  const pvc = runOutside('nonmetallic', trade);
  const rmc = runOutside('rmc', trade);
  if (!pvc || !rmc || pvc.inches !== rmc.inches) throw new Error(`burial page: PVC and rigid conduit differ outside at ${trade}`);
  for (const place of ['dwelling-driveway', 'street'] as const) {
    if (runCover('nonmetallic', 'any', place).cover.inches !== runCover('rmc', 'any', place).cover.inches) throw new Error(`burial page: the conduits differ in cover ${place}`);
  }
  return {
    trade,
    od: pvc.inches,
    pvcLawn: depthOf('nonmetallic', 'general', pvc.inches),
    rmcLawn: depthOf('rmc', 'general', pvc.inches),
    driveway: depthOf('nonmetallic', 'dwelling-driveway', pvc.inches),
    street: depthOf('nonmetallic', 'street', pvc.inches),
  };
});
