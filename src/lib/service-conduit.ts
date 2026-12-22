// The conduit for a service's own wires (WSZ-049): the smallest trade size whose NEC 2023 Annex C count reaches three
// conductors of one size, the two hots and a neutral counted as large as they are (conduit fill engine). Copper as
// THHN/THWN-2, aluminum as XHHW-2 with compact stranding (Tables C.x(A)) unless the caller asks for concentric. Annex C
// has no mixed sizes, so a feeder's smaller ground wire is not added in; the pages say so. Throws, and fails the build,
// where Annex C has no size that holds them.
import { CONDUIT_FILL_CALC, conduitFill, isConduitFillError } from './calculations/conduit-fill';
import { SERVICE_RATINGS, serviceLookup } from './calculations/service-lookup';
import type { ServiceLookupResult } from './calculations/service-lookup';
import { CONDUIT_FILL_DOMAIN } from './verified/nec-annex-c';
import type { TradeSize } from './verified/nec-annex-c';

export { CONDUIT_FILL_CALC, CONDUIT_FILL_DOMAIN };

export const SERVICE_RACEWAYS = [
  { id: 'emt', label: 'EMT' },
  { id: 'rmc', label: 'RMC' },
  { id: 'pvc-40', label: 'PVC 40' },
  { id: 'pvc-80', label: 'PVC 80' },
] as const;
export type ServiceRaceway = (typeof SERVICE_RACEWAYS)[number]['id'];

export interface ServiceWire {
  material: 'cu' | 'al';
  size: string;
  /** Aluminum only: compact stranding (the default) or concentric. */
  concentric?: boolean;
}

/** The smallest trade size that holds `n` of these wires. */
export function tradeFor(raceway: ServiceRaceway, wire: ServiceWire, n = 3): TradeSize {
  const r = conduitFill({
    raceway,
    type: wire.material === 'cu' ? 'thhn' : 'xhhw',
    compact: wire.material === 'al' && !wire.concentric,
    size: wire.size,
    mode: 'size',
    conductors: n,
  });
  if (isConduitFillError(r) || !r.smallest) throw new Error(`service conduit: no ${raceway} trade size holds ${n} of ${wire.size} ${wire.material}`);
  return r.smallest.trade;
}

/**
 * The conduit for a circuit of two hots, a neutral and a smaller ground wire, copper THWN-2, where Annex C's one-size
 * counts settle it: `common` holds four of the size and the next smaller trade size does not hold three, in EMT, RMC and
 * Schedule 40 PVC; `pvc80` holds four in Schedule 80. Throws where three and four need different trade sizes.
 */
export function circuitConduit(size: string): { common: TradeSize; pvc80: TradeSize } {
  const wire: ServiceWire = { material: 'cu', size };
  const common = tradeFor('emt', wire, 4);
  for (const r of ['emt', 'rmc', 'pvc-40'] as const) {
    if (tradeFor(r, wire, 3).trade !== common.trade || tradeFor(r, wire, 4).trade !== common.trade) {
      throw new Error(`service conduit: ${size} AWG copper has no single trade size for three and four wires in ${r}`);
    }
  }
  return { common, pvc80: tradeFor('pvc-80', wire, 4) };
}

export interface ServiceConduitRow {
  service: ServiceLookupResult;
  cu: Record<ServiceRaceway, TradeSize>;
  al: Record<ServiceRaceway, TradeSize>;
}

function trades(wire: ServiceWire): Record<ServiceRaceway, TradeSize> {
  return Object.fromEntries(SERVICE_RACEWAYS.map((r) => [r.id, tradeFor(r.id, wire)])) as Record<ServiceRaceway, TradeSize>;
}

/** Every Table 310.12 rating with the conduit its three conductors take. */
export const SERVICE_CONDUIT_ROWS: ServiceConduitRow[] = SERVICE_RATINGS.map((ratingA) => {
  const service = serviceLookup(ratingA);
  if (!service) throw new Error(`service conduit: no Table 310.12 row for ${ratingA} A`);
  return { service, cu: trades({ material: 'cu', size: service.cu }), al: trades({ material: 'al', size: service.alCca }) };
});

/** The largest of a rating's trade sizes in EMT, RMC and Schedule 40 PVC: it holds the three wires in all of them. */
export function commonTrade(m: ServiceConduitRow['cu']): TradeSize {
  return [m.emt, m.rmc, m['pvc-40']].reduce((a, b) => (b.metric > a.metric ? b : a));
}

export function serviceConduit(ratingA: number): ServiceConduitRow {
  const row = SERVICE_CONDUIT_ROWS.find((r) => r.service.ratingA === ratingA);
  if (!row) throw new Error(`service conduit: no row for ${ratingA} A`);
  return row;
}

/** Rigid metal conduit and Schedule 40 PVC need the same trade size in every row, so the chart gives them one column. */
if (SERVICE_CONDUIT_ROWS.some((r) => r.cu.rmc.trade !== r.cu['pvc-40'].trade || r.al.rmc.trade !== r.al['pvc-40'].trade)) {
  throw new Error('service conduit: RMC and Schedule 40 PVC no longer share a trade size in every row');
}
