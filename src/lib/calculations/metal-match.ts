// Copper beside aluminum (WSZ-052): the aluminum size that carries what a copper size carries (Table 310.16, 75 °C), the
// one with no more resistance (Chapter 9 Table 8), and the weight of the bare metal: the table's area × NIST's density over
// 1,000 ft, with NIST's inch-pound factors. The worth of the metal is the weight × the year's average price (USGS).
import { table31016 } from '../verified/nec-310-16';
import { AWG_CONSTANTS } from '../verified/awg';
import type { Material, SizeKey } from '../verified/awg';
import { ALUMINUM_PRICE_DOMAIN, COPPER_PRICE_DOMAIN, aluminumPriceShare, metalCentsPerLb } from '../verified/metal-prices';
import { MIN_ALUMINUM, TABLE_8_ROWS, table8R, table8Row } from '../verified/nec-ch9-table8';

export const ENGINE_ID = 'metal-match';
export const DOMAINS = ['nec-ch9-t8-t9', 'nec-310-16', 'conductor-resistance-20c', 'nist-sp811-conversions', COPPER_PRICE_DOMAIN, ALUMINUM_PRICE_DOMAIN];

/** NIST SP 811, Appendix B.8: 1 circular mil = 5.067 075 E-04 mm², 1 ft = 0.3048 m, 1 lb = 0.453 592 4 kg. */
export const MM2_PER_CMIL = 5.067075e-4;
export const M_PER_FT = 0.3048;
export const KG_PER_LB = 0.4535924;

const DENSITY: Record<Material, number> = {
  Cu: AWG_CONSTANTS.copper_density_g_cm3,
  Al: AWG_CONSTANTS.aluminum_ECH19_density_g_cm3,
};

const ORDER = TABLE_8_ROWS.map((row) => row.size);
const ALUMINUM = ORDER.slice(ORDER.indexOf(MIN_ALUMINUM));

/** Pounds of bare metal in 1,000 ft of one conductor. */
export function metalLbPerKft(size: SizeKey, material: Material): number {
  const row = table8Row(size);
  if (!row) throw new Error(`metal-match: ${size} is not in Table 8`);
  // cm² × cm × g/cm³, in pounds
  return ((row.cmil * MM2_PER_CMIL) / 100) * (1000 * M_PER_FT * 100) * (DENSITY[material] / (1000 * KG_PER_LB));
}

/** Cents' worth of bare metal in one foot of a conductor, at the year's average price. */
export function metalCentsPerFt(size: SizeKey, material: Material): number {
  return (metalLbPerKft(size, material) * metalCentsPerLb(material)) / 1000;
}

export interface MatchedSize {
  size: SizeKey;
  /** Table 310.16, 75 °C column, A. */
  ratedA: number;
  /** Table 8, Ω per 1,000 ft at 75 °C. */
  ohms: number;
  /** Overall diameter of the stranded conductor, in, and its number of strands (Table 8). */
  diameterIn: number;
  strands: number;
  /** Bare metal, lb per 1,000 ft. */
  lb: number;
}

export interface MetalMatch {
  copper: MatchedSize;
  /** The smallest aluminum size rated for at least the copper's 75 °C ampacity. */
  byAmpacity: MatchedSize;
  /** The smallest aluminum size with no more resistance than the copper. */
  byResistance: MatchedSize;
  /** How much more voltage the ampacity match drops on DC, percent. */
  moreDropPct: number;
}

/** An aluminum conductor against the copper it stands in for, each figure as a percent of the copper's. */
export function shareOfCopper(match: MatchedSize, copper: MatchedSize): { drop: number; weight: number; worth: number } {
  const weight = (match.lb / copper.lb) * 100;
  return { drop: (match.ohms / copper.ohms) * 100, weight, worth: weight * (aluminumPriceShare() / 100) };
}

function sized(size: SizeKey, material: Material): MatchedSize | null {
  const row = table8Row(size);
  const ratedA = table31016(size, material === 'Cu' ? 'cu_75' : 'al_75');
  const ohms = table8R(size, material);
  if (!row || ratedA === null || ohms === null) return null;
  return { size, ratedA, ohms, diameterIn: row.od_in, strands: row.strands, lb: metalLbPerKft(size, material) };
}

/** The aluminum that matches a copper size, or null where the tables have no copper or no matching aluminum. */
export function metalMatch(size: SizeKey): MetalMatch | null {
  const copper = sized(size, 'Cu');
  if (!copper) return null;
  const aluminum = ALUMINUM.map((s) => sized(s, 'Al')).filter((s): s is MatchedSize => s !== null);
  const byAmpacity = aluminum.find((s) => s.ratedA >= copper.ratedA);
  const byResistance = aluminum.find((s) => s.ohms <= copper.ohms);
  if (!byAmpacity || !byResistance) return null;
  return {
    copper,
    byAmpacity,
    byResistance,
    moreDropPct: (byAmpacity.ohms / copper.ohms - 1) * 100,
  };
}

/** The copper sizes the guide's drawing and table offer, 12 AWG to 500 kcmil. */
export const MATCH_SIZES: SizeKey[] = ['12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '300', '350', '400', '500'];
