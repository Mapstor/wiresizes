// data/verified/conduit-dimensions.json: outside and inside diameters of steel and PVC conduit by trade size, from the
// makers' data sheets (WSZ-056): Wheatland Tube for EMT, RMC and IMC (registry domain mfr-steel-conduit), JM Eagle for rigid
// PVC, Schedule 40 and Schedule 80 (mfr-pvc-conduit). Trade sizes are names; these are the inches behind them.
import data from '../../../data/verified/conduit-dimensions.json';

if (data.status !== 'verified') throw new Error('data/verified/conduit-dimensions.json is not verified');

export interface ConduitDiameters {
  /** Outside diameter, in. */
  od: number;
  /** Inside diameter, in: nominal, or the average IMC's maker prints. */
  id: number;
}

const raceways = data.raceways as Record<string, { domain: string; standard: string; od_in: (number | null)[]; id_in: (number | null)[] }>;

/** The trade sizes of the file, smallest first. */
export const DIMENSION_TRADES: string[] = data.trade_sizes;
/** The raceways with diameters, by the ids of src/lib/verified/nec-annex-c.ts, steel first. */
export const DIMENSION_RACEWAYS: { id: string; domain: string; standard: string }[] = Object.entries(raceways).map(([id, r]) => ({ id, domain: r.domain, standard: r.standard }));

/** A conduit's diameters, or null where its maker lists no such trade size. */
export function conduitDiameters(racewayId: string, trade: string): ConduitDiameters | null {
  const r = raceways[racewayId];
  const k = DIMENSION_TRADES.indexOf(trade);
  const od = r?.od_in[k] ?? null;
  const id = r?.id_in[k] ?? null;
  return od === null || id === null ? null : { od, id };
}

/** The registry domain of a raceway's diameters. */
export function dimensionDomain(racewayId: string): string | null {
  return raceways[racewayId]?.domain ?? null;
}
