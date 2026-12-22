// Page values for /calculators/conduit-fill-calculator (WSZ-039; wires of different sizes since WSZ-056): the conduit size
// chart, the feeders with a smaller ground wire, the worked sum, the wire areas and the cables. Trade sizes come from Annex C
// (src/lib/calculations/conduit-fill.ts) where the wires are one size and from the areas (pull-size.ts) where they are not;
// nothing is typed by hand but the choice of rows. The page renders these, so a changed data file changes the page or fails
// the build. The counts by trade size are the chart guide's (conduit-chart-page.ts).
import { annexCCount, sizesFor } from './calculations/conduit-fill';
import { minimumConductor } from './calculations/conductor-sizing';
import { insideDiameter, shownPercent, tableArea, tableFill, wireDiameter } from './calculations/fill-areas';
import { egcFor, isEgcError } from './calculations/grounding';
import { isPullError, pullSize, roomOf } from './calculations/pull-size';
import type { PullCell, PullResult, PullWires } from './calculations/pull-size';
import type { SizeKey } from './verified/awg';
import { FILL_NOTES, raceway } from './verified/nec-annex-c';
import { NM_CABLES } from './verified/nm-cable-southwire';

function pull(racewayId: string, wires: PullWires[]): PullResult {
  const r = pullSize({ raceway: racewayId, wires });
  if (isPullError(r)) throw new Error(`conduit fill page: ${racewayId} ${JSON.stringify(wires)} gave ${r.error}`);
  return r;
}
function smallest(racewayId: string, wires: PullWires[]): PullCell {
  const { smallest: s } = pull(racewayId, wires);
  if (!s) throw new Error(`conduit fill page: no ${racewayId} holds ${JSON.stringify(wires)}`);
  return s;
}
const tradeOf = (racewayId: string, wires: PullWires[]): string => smallest(racewayId, wires).trade.trade;
const thhn = (n: number, size: string): PullWires => ({ n, type: 'thhn', size });

// ── The conduit size chart ──────────────────────────────────────────────────────────────────────────────────────────

/** The smallest trade size for 2 to 8 THHN wires of one size, in EMT and in Schedule 40 PVC. */
export const SIZE_COUNTS = [2, 3, 4, 5, 6, 8] as const;
export const SIZE_ROWS: SizeKey[] = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0'];
export const SIZE_CHART = (['emt', 'pvc-40'] as const).map((id) => ({
  raceway: raceway(id),
  rows: SIZE_ROWS.map((size) => ({ size, trades: SIZE_COUNTS.map((n) => tradeOf(id, [thhn(n, size)])) })),
}));
/** The chart's cells where Schedule 40 PVC takes another trade size than EMT. */
const DIFFERENT = SIZE_ROWS.flatMap((size, i) =>
  SIZE_COUNTS.flatMap((n, k) => {
    const [emt, pvc] = SIZE_CHART.map((c) => c.rows[i].trades[k]);
    return emt === pvc ? [] : [{ size, n, emt, pvc }];
  }),
);
export const SIZE_CELLS = SIZE_ROWS.length * SIZE_COUNTS.length;
export const SIZE_SAME = SIZE_CELLS - DIFFERENT.length;
if (DIFFERENT.some((d) => d.emt === d.pvc) || DIFFERENT.length === 0) throw new Error('conduit fill page: EMT and PVC no longer differ in the size chart');

// ── Feeders with a smaller ground ───────────────────────────────────────────────────────────────────────────────────

export const FEEDER_RATINGS = [30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 200] as const;
export const FEEDER_RACEWAYS = [
  { id: 'emt', label: 'EMT' },
  { id: 'pvc-40', label: 'PVC, Sch 40' },
  { id: 'pvc-80', label: 'PVC, Sch 80' },
] as const;
/** Three copper THHN wires at 75 °C terminals and the copper ground of Table 250.122, for each breaker. */
export const FEEDERS = FEEDER_RATINGS.map((amps) => {
  const wire = minimumConductor({ ocpdA: amps, material: 'Cu', wiringMethod: 'conductors', termination: '75' });
  const ground = egcFor(amps, 'Cu');
  if (!wire || isEgcError(ground)) throw new Error(`conduit fill page: no feeder for ${amps} A`);
  const wires = [thhn(3, wire.size), thhn(1, ground.tableEgc)];
  return {
    amps,
    size: wire.size,
    ground: ground.tableEgc,
    trades: FEEDER_RACEWAYS.map((r) => tradeOf(r.id, wires)),
    /** The trade sizes with the ground counted as a fourth wire of the larger size. */
    asFour: FEEDER_RACEWAYS.map((r) => tradeOf(r.id, [thhn(4, wire.size)])),
  };
});
/** The breakers where counting the ground as a fourth full-size wire would cost a trade size in EMT. */
export const FOUR_COSTS = FEEDERS.filter((f) => f.asFour[0] !== f.trades[0]);
if (FOUR_COSTS.length === 0) throw new Error('conduit fill page: the smaller ground saves no trade size any more');
/** The breakers where Schedule 80 takes a larger trade size than Schedule 40. */
export const SCH80_COSTS = FEEDERS.filter((f) => f.trades[2] !== f.trades[1]);

// ── The worked sum: a 100 A feeder in EMT ───────────────────────────────────────────────────────────────────────────

const FEEDER_100 = FEEDERS.find((f) => f.amps === 100) as (typeof FEEDERS)[number];
export const MIX = (() => {
  const r = pull('emt', [thhn(3, FEEDER_100.size), thhn(1, FEEDER_100.ground)]);
  const at = r.smallest;
  const below = at && r.cells[r.cells.indexOf(at) - 1];
  if (!at || at.percent === null || !below || below.percent === null) throw new Error('conduit fill page: the worked sum has no answer');
  const fill = tableFill('emt', at.trade.trade);
  if (fill === null) throw new Error('conduit fill page: no area for the worked sum');
  if (FEEDER_100.size !== '3' || FEEDER_100.ground !== '8') throw new Error('conduit fill page: the sentences name 3 AWG with an 8 AWG ground');
  return { r, wireSize: FEEDER_100.size, groundSize: FEEDER_100.ground, trade: at.trade.trade, percent: shownPercent(at.percent), belowTrade: below.trade.trade, belowPercent: shownPercent(below.percent), fill, wire: r.rooms[0], ground: r.rooms[1] };
})();
/** The same ground wire bare: Table 8's diameter (Note 8). */
export const BARE_GROUND = (() => {
  const room = roomOf({ n: 1, type: 'bare', size: FEEDER_100.ground });
  if (!room) throw new Error('conduit fill page: no bare ground wire');
  return room.each;
})();

/** The wires' diameters and areas, insulation included. */
export const AREA_ROWS: SizeKey[] = [...SIZE_ROWS, '250', '300', '350', '400', '500'];
export const WIRE_AREAS = AREA_ROWS.map((size) => ({
  size,
  cells: (['thhn', 'xhhw'] as const).map((type) => {
    const d = wireDiameter(type, size);
    const a = tableArea(type, size);
    if (d === null || a === null) throw new Error(`conduit fill page: no area for ${type} ${size}`);
    return { type, d, a };
  }),
}));

// ── Cables ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const nm = (n: number, name: string): PullWires => ({ n, type: 'nm', size: name });
/** EMT for one, two and three NM-B cables of a kind. */
export const CABLES = NM_CABLES.map((c) => ({ ...c, trades: [1, 2, 3].map((n) => tradeOf('emt', [nm(n, c.name)])) }));
/** Two 12/2 cables in a trade size 1 EMT: over the limit for two. */
export const TWO_CABLES = (() => {
  const r = pull('emt', [nm(2, '12/2')]);
  const one = r.cells.find((c) => c.trade.trade === '1');
  if (!one || one.percent === null || one.fits || !r.smallest) throw new Error('conduit fill page: two 12/2 cables now fit in trade size 1');
  const { tradeIndex, trade } = r.smallest;
  let most = 2;
  while (smallest('emt', [nm(most + 1, '12/2')]).tradeIndex <= tradeIndex) most++;
  const fitPercent = r.smallest.percent;
  const pipes = [
    { trade: one.trade.trade, percent: shownPercent(one.percent), fits: false },
    { trade: trade.trade, percent: fitPercent === null ? NaN : shownPercent(fitPercent), fits: true },
  ];
  return { name: '12/2', widthIn: r.rooms[0].widthIn as number, percent: shownPercent(one.percent), limit: r.limit, trade: trade.trade, most, pipes };
})();
// ── Compact stranding: 4/0 XHHW in trade size 2 EMT, concentric (Table C.1) and compact (Table C.1(A)) ──────────────

export const COMPACT_EXAMPLE = {
  size: '4/0' as SizeKey,
  trade: '2',
  regular: annexCCount('emt', 'xhhw', '4/0', '2'),
  compact: annexCCount('emt', 'xhhw', '4/0', '2', true),
};
if (!(COMPACT_EXAMPLE.compact > COMPACT_EXAMPLE.regular)) throw new Error('conduit fill page: compact 4/0 XHHW no longer fits more than concentric');
/** Compact THHN's smallest size in the (A) tables (8 AWG prints as dashes). */
export const COMPACT_THHN_FIRST = sizesFor('emt', 'thhn', true)[0] as SizeKey;
/** The (A) tables' smallest size (XHHW and THW). */
export const COMPACT_FIRST = sizesFor('emt', 'xhhw', true)[0] as SizeKey;
if (sizesFor('emt', 'thw', true)[0] !== COMPACT_FIRST) throw new Error('conduit fill page: the compact tables start at different sizes');

// ── The questions ───────────────────────────────────────────────────────────────────────────────────────────────────

/** Three and four 6 AWG THHN, and three with a 10 AWG ground, in EMT and Schedule 40 PVC. */
const inBoth = (wires: PullWires[]) => (['emt', 'pvc-40'] as const).map((id) => tradeOf(id, wires));
export const SIX = { three: inBoth([thhn(3, '6')]), four: inBoth([thhn(4, '6')]), withGround: inBoth([thhn(3, '6'), thhn(1, '10')]) };
if (new Set([...SIX.three, ...SIX.four, ...SIX.withGround]).size !== 1) throw new Error('conduit fill page: the 6 AWG answers no longer share one trade size');
/** 2 AWG THHN in trade size 1, and the trade size for three of them with the ground of a feeder that size, 6 AWG. */
export const TWO_AWG = { n: annexCCount('emt', 'thhn', '2', '1'), withGround: inBoth([thhn(3, '2'), thhn(1, '6')])[0] };
if (annexCCount('pvc-40', 'thhn', '2', '1') !== TWO_AWG.n || TWO_AWG.n !== 3 || new Set(inBoth([thhn(3, '2'), thhn(1, '6')])).size !== 1) {
  throw new Error('conduit fill page: the 2 AWG answers no longer agree');
}
/** Three 3 AWG THHN alone in a trade size 1 EMT: between the widths at which three wires jam (Table 1's informational note). */
export const JAM = (() => {
  const inside = insideDiameter('emt', '1');
  const od = wireDiameter('thhn', '3');
  if (inside === null || od === null) throw new Error('conduit fill page: no diameters for 3 AWG in trade size 1');
  const ratio = inside / od;
  if (ratio < FILL_NOTES.jamLow || ratio > FILL_NOTES.jamHigh) throw new Error('conduit fill page: the jam example no longer holds');
  return { size: '3', trade: '1', ratio };
})();
