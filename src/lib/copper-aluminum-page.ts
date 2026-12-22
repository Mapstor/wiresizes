// Data of the copper and aluminum guide (WSZ-052): the pairs of sizes with the same rating, how the two metals compare in one
// size on DC and on AC, a run worked in both, and what the metal in a foot of each is worth. Server only.
import { MATCH_SIZES, metalCentsPerFt, metalMatch } from './calculations/metal-match';
import type { MetalMatch } from './calculations/metal-match';
import { necDrop, necMinSize } from './calculations/nec-voltage-drop';
import type { NecDrop, NecDropInput } from './calculations/nec-voltage-drop';
import type { Material, SizeKey } from './verified/awg';
import { TABLE_310_16_SIZES, table31016 } from './verified/nec-310-16';
import { TABLE_8_ROWS } from './verified/nec-ch9-table8';
import { NOTES } from './verified/nec-voltage-drop-rules';

function pair(size: SizeKey): MetalMatch {
  const m = metalMatch(size);
  if (!m) throw new Error(`copper and aluminum guide: no aluminum for ${size}`);
  return m;
}
function run(input: NecDropInput): NecDrop {
  const r = necDrop(input);
  if (!r) throw new Error(`copper and aluminum guide: no result for ${input.size}`);
  return r;
}

// ── Pairs with the same rating ──────────────────────────────────────────────────────────────────────────────────────

export const PAIRS: MetalMatch[] = MATCH_SIZES.map(pair);
/** 12 AWG to 2/0 AWG: the aluminum is two gauge numbers larger in every pair. */
export const AWG_PAIRS = PAIRS.slice(0, MATCH_SIZES.indexOf('2/0') + 1);
export const AWG_MORE = { min: Math.min(...AWG_PAIRS.map((p) => p.moreDropPct)), max: Math.max(...AWG_PAIRS.map((p) => p.moreDropPct)) };
/** The pair of a 200 A house service, and one of a 60 A circuit. */
export const SERVICE = pair('2/0');
export const SIX = pair('6');
export const THREE_ZERO = pair('3/0');
export const FOUR_ZERO = pair('4/0');

const ALUMINUM_SIZES = TABLE_310_16_SIZES.slice(TABLE_310_16_SIZES.indexOf('12'));
/** The 60 °C and 90 °C columns pair the sizes the same way (the page says so; the build stops if they ever don't). */
for (const column of ['60', '90'] as const) {
  for (const p of PAIRS) {
    const need = table31016(p.copper.size, `cu_${column}`) as number;
    const size = ALUMINUM_SIZES.find((s) => (table31016(s, `al_${column}`) ?? 0) >= need);
    if (size !== p.byAmpacity.size) throw new Error(`copper and aluminum guide: the ${column} °C column pairs ${p.copper.size} with ${size}`);
  }
}

// ── One size, two metals ────────────────────────────────────────────────────────────────────────────────────────────

const ratios = TABLE_8_ROWS.map((row) => row.al / row.cu);
/** Aluminum's resistance over copper's in the same size, over all of Table 8. */
export const RATIO = { min: Math.min(...ratios), max: Math.max(...ratios) };

/** How many times copper's drop aluminum of the same size has on AC, in PVC conduit. */
function acRatio(size: SizeKey, pf: number): number {
  const z = (material: Material) => run({ circuit: 'single', material, raceway: 'pvc', pf, volts: 480, amps: 1, lengthFt: 1, size }).z;
  return z('Al') / z('Cu');
}
export const AC_SIZE: SizeKey = '500';
export const AC_PF = 0.85;
export const AC_RATIO = { heater: acRatio(AC_SIZE, 1), motor: acRatio(AC_SIZE, AC_PF) };

// ── The same run in both ────────────────────────────────────────────────────────────────────────────────────────────

const FEED = { circuit: 'single', raceway: 'pvc', pf: 1, volts: 240, amps: 100, lengthFt: 160 } as const;
const fit = (material: Material) => necMinSize({ ...FEED, material }, NOTES.onePct, 75)?.found as NecDrop;
export const RUN = {
  copper: run({ ...FEED, material: 'Cu', size: '3' }),
  aluminum: run({ ...FEED, material: 'Al', size: pair('3').byAmpacity.size }),
  copperFit: fit('Cu'),
  aluminumFit: fit('Al'),
};

// ── The metal ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** Cents of metal in a foot of the service pair's conductors. */
export const CENTS_PER_FT = { copper: metalCentsPerFt(SERVICE.copper.size, 'Cu'), aluminum: metalCentsPerFt(SERVICE.byAmpacity.size, 'Al') };
