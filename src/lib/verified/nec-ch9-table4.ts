// data/verified/nec-ch9-table4.json: NEC 2023 Chapter 9 Table 4, the area that more than two wires may fill (40 %) in
// EMT, IMC, RMC and rigid PVC, Schedule 40 (with HDPE) and Schedule 80, by trade size (WSZ-056). Four cells are on hold and stay
// out: trade sizes 5 and 6 of EMT and of IMC, whose printed areas and Annex C counts do not agree.
import data from '../../../data/verified/nec-ch9-table4.json';

const block = data.over_2_wires_40;
if (block.status !== 'VERIFIED-2023') throw new Error('data/verified/nec-ch9-table4.json: the 40 % column is not verified as 2023');

/** The printed areas carry three decimals: the value behind one may lie this far to either side. */
export const TABLE_4_ROUNDING = 0.0005;

const areas = block.raceways as Record<string, { in2: (number | null)[]; id_in?: (number | null)[] }>;
/** The raceways whose rows are read, by the ids of src/lib/verified/nec-annex-c.ts. */
export const TABLE_4_RACEWAYS: string[] = Object.keys(areas);

function at(list: (number | null)[] | undefined, trade: string): number | null {
  const k = block.trade_sizes.indexOf(trade);
  return list && k >= 0 ? (list[k] ?? null) : null;
}

/** Table 4's 40 % area, in², for a raceway and a trade size ("1/2", "1-1/4"), or null where the file has none. */
export function table4Area(racewayId: string, trade: string): number | null {
  return at(areas[racewayId]?.in2, trade);
}

/** EMT's nominal internal diameter, in, as Table 4 prints it. */
export function emtInsideDiameter(trade: string): number | null {
  return at(areas.emt.id_in, trade);
}
