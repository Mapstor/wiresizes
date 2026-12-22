// data/verified/utility-service-conduit.json: the conduit PG&E, Idaho Power and Puget Sound Energy ask for on a residential
// underground service whose cable they pull (registry domains utility-pge-063927, utility-idaho-power-conduit and
// utility-pse-1218; WSZ-049, read 2026-12-22). Examples of utility rules beside the NEC's minimum, never a rule of their own.
import data from '../../../data/verified/utility-service-conduit.json';

if (data.status !== 'VERIFIED-UTILITY-2026') throw new Error('utility-service-conduit.json: not the verified 2026 data');

export interface UtilityConduitRow {
  from_a: number;
  to_a: number;
  conduits: number;
  /** Trade size in inches. */
  trade: string;
  /** The size the utility may ask for instead. */
  exception_trade?: string;
  /** The document gives a minimum. */
  minimum?: boolean;
}
export interface UtilityConduit {
  id: string;
  domain: string;
  utility: string;
  region: string;
  rows: UtilityConduitRow[];
}
export const UTILITIES: UtilityConduit[] = data.utilities;
export const UTILITY_DOMAINS: string[] = UTILITIES.map((u) => u.domain);

export function utility(id: string): UtilityConduit {
  const u = UTILITIES.find((x) => x.id === id);
  if (!u) throw new Error(`utility-service-conduit.json: no "${id}"`);
  return u;
}

/** The row for a service rating, or null where the utility's document gives none. */
export function utilityRow(u: UtilityConduit, ratingA: number): UtilityConduitRow | null {
  return u.rows.find((r) => ratingA >= r.from_a && ratingA <= r.to_a) ?? null;
}
