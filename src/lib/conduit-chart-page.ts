// Data of the conduit fill chart guide (WSZ-056): the chart's rows for a raceway and an insulation, what one cell means (how
// much of the conduit those wires take, how many of them may carry current), the static tables and the conduit diameters.
// Counts are Annex C's (src/lib/verified/nec-annex-c.ts); percents come from the areas behind them
// (src/lib/calculations/fill-areas.ts); ampacities from Tables 310.16 and 310.15(C)(1) and the limits of 240.4(D). Pure data,
// no JSX: the page, the chart, its picture and the tests import it.
import { annexCCount } from './calculations/conduit-fill';
import { displayedOcpdLimitA } from './calculations/ampacity';
import { fillPercent, insideDiameter, shownPercent, wireDiameter } from './calculations/fill-areas';
import type { SizeKey } from './verified/awg';
import { DIMENSION_RACEWAYS, DIMENSION_TRADES, conduitDiameters } from './verified/conduit-dimensions';
import { ADJUSTMENT_ROWS } from './verified/nec-310-15-C-1';
import { bandOf, bandRange } from './verified/nec-310-15-counting';
import { table31016 } from './verified/nec-310-16';
import { CONDUCTOR_TYPES, FILL_PERCENT, RACEWAYS, TRADE_SIZES, annexCRows, raceway, racewayTradeIndexes } from './verified/nec-annex-c';

/** The wire sizes the chart shows, 14 AWG to 500 kcmil; the calculator has the rest. */
export const CHART_SIZES: SizeKey[] = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '300', '350', '400', '500'];

/** The chart opens on the most searched of its cells: 12 AWG THHN in 3/4 EMT. */
export const CHART_START = { raceway: 'emt', type: 'thhn', size: '12' as SizeKey, trade: '3/4' };

/** Short names, for a select box, a table heading or a sentence. */
export const RACEWAY_NAMES: Record<string, { pick: string; short: string; prose: string }> = {
  emt: { pick: 'EMT', short: 'EMT', prose: 'EMT' },
  'pvc-40': { pick: 'PVC, Schedule 40 (and HDPE)', short: 'PVC, Schedule 40', prose: 'Schedule 40 PVC' },
  'pvc-80': { pick: 'PVC, Schedule 80', short: 'PVC, Schedule 80', prose: 'Schedule 80 PVC' },
  rmc: { pick: 'Rigid metal (RMC)', short: 'Rigid metal (RMC)', prose: 'rigid metal conduit' },
  imc: { pick: 'Intermediate metal (IMC)', short: 'Intermediate metal (IMC)', prose: 'IMC' },
  fmc: { pick: 'Flexible metal (FMC)', short: 'Flexible metal (FMC)', prose: 'flexible metal conduit' },
  lfmc: { pick: 'Liquidtight flexible metal (LFMC)', short: 'Liquidtight metal (LFMC)', prose: 'liquidtight flexible metal conduit' },
  ent: { pick: 'ENT (nonmetallic tubing)', short: 'ENT', prose: 'ENT' },
  'lfnc-a': { pick: 'Liquidtight nonmetallic, LFNC-A', short: 'LFNC-A', prose: 'LFNC-A' },
  'lfnc-b': { pick: 'Liquidtight nonmetallic, LFNC-B', short: 'LFNC-B', prose: 'LFNC-B' },
  'lfnc-c': { pick: 'Liquidtight nonmetallic, LFNC-C', short: 'LFNC-C', prose: 'LFNC-C' },
  'pvc-a': { pick: 'PVC, Type A', short: 'PVC, Type A', prose: 'Type A PVC' },
  'pvc-eb': { pick: 'PVC, Type EB', short: 'PVC, Type EB', prose: 'Type EB PVC' },
};
/** The order of the chart's select box: the common ones first. */
export const CHART_RACEWAYS: string[] = Object.keys(RACEWAY_NAMES);
if (CHART_RACEWAYS.length !== RACEWAYS.length || CHART_RACEWAYS.some((id) => !RACEWAYS.some((r) => r.id === id))) {
  throw new Error('conduit fill chart: a raceway of Annex C has no short name');
}

/** The insulation types by the one name most wire carries. */
export const TYPE_NAMES: Record<string, string> = {
  thhn: 'THHN',
  xhhw: 'XHHW',
  thw: 'THW',
  rhh: 'RHH with an outer covering',
  'rhh-bare': 'RHH without an outer covering',
  fep: 'FEP',
  pfa: 'PFA',
  z: 'Z',
};
if (CONDUCTOR_TYPES.some((t) => !(t.id in TYPE_NAMES))) throw new Error('conduit fill chart: an insulation type has no short name');

export interface ChartRow {
  size: SizeKey;
  /** One count per trade size of chartTrades, null where Annex C prints a dash. */
  counts: (number | null)[];
}

/** The trade sizes a raceway's table lists, smallest first. */
export function chartTrades(racewayId: string): string[] {
  return racewayTradeIndexes(racewayId).map((k) => TRADE_SIZES[k].trade);
}

export function chartRows(racewayId: string, typeId: string): ChartRow[] {
  const at = racewayTradeIndexes(racewayId);
  return annexCRows(racewayId, typeId, false)
    .filter((r) => CHART_SIZES.includes(r.size))
    .map((r) => ({ size: r.size, counts: at.map((k) => r.counts[k]) }));
}

/** The largest count of current-carrying wires in each band of Table 310.15(C)(1), three and fewer first. */
const BANDS = [{ to: 3 as number | null, percent: 100 }, ...ADJUSTMENT_ROWS.map((r) => ({ to: bandRange(r.key).to, percent: r.percent }))];

/** The Table 310.16 column an insulation starts from where its ampacity is adjusted: 90 °C for THHN and XHHW in a dry place. */
export function startColumn(typeId: string): 90 | 75 | null {
  return typeId === 'thhn' || typeId === 'xhhw' ? 90 : typeId === 'thw' ? 75 : null;
}

export interface Carrying {
  column: 90 | 75;
  /** The Table 310.16 value the adjustment starts from, A. */
  base: number;
  /** 240.4(D)'s breaker for 14, 12 and 10 AWG copper, A; null for larger wire. */
  breaker: number | null;
  /** The most current-carrying wires that leave the wire good for that breaker; three for larger wire, where any cut counts. */
  most: number;
}

/** What Table 310.15(C)(1) leaves of a copper wire: how many may carry current together. */
export function carrying(size: SizeKey, typeId: string): Carrying | null {
  const column = startColumn(typeId);
  const base = column && table31016(size, column === 90 ? 'cu_90' : 'cu_75');
  if (!column || !base) return null;
  const breaker = displayedOcpdLimitA(size, 'Cu');
  if (breaker === null) return { column, base, breaker, most: 3 };
  let most = 0;
  for (const b of BANDS) if (b.to !== null && (base * b.percent) / 100 >= breaker) most = b.to;
  return { column, base, breaker, most };
}

/** One wire's ampacity with `n` of them carrying current in the same conduit, A, before the terminals' limit. */
export function ampsAmong(base: number, n: number): { percent: number; amps: number } {
  const percent = n <= 3 ? 100 : bandOf(n).percent;
  return { percent, amps: (base * percent) / 100 };
}

export interface Cell {
  n: number;
  /** Percent of the conduit's inside these wires take, null where its area is not known. */
  percent: number | null;
  /** Table 1's limit for that many wires, percent. */
  limit: number;
  /** The conduit's inside diameter as the NEC counts with it, in, and one wire's with its insulation. */
  insideIn: number | null;
  wireIn: number | null;
}

export function chartCell(racewayId: string, typeId: string, size: SizeKey, trade: string): Cell {
  const n = annexCCount(racewayId, typeId, size, trade);
  const percent = n > 0 ? fillPercent(racewayId, trade, typeId, size, n) : null;
  return {
    n,
    percent: percent && shownPercent(percent),
    limit: n === 1 ? FILL_PERCENT.one : n === 2 ? FILL_PERCENT.two : FILL_PERCENT.overTwo,
    insideIn: insideDiameter(racewayId, trade),
    wireIn: wireDiameter(typeId, size),
  };
}

// ── The page's tables ───────────────────────────────────────────────────────────────────────────────────────────────

/** The static tables under the chart: THHN in the other common conduits, trade sizes 1/2 to 2. */
export const STATIC_RACEWAYS = ['pvc-40', 'pvc-80', 'rmc', 'imc', 'fmc', 'lfmc'] as const;
export const STATIC_TRADES = ['1/2', '3/4', '1', '1-1/4', '1-1/2', '2'] as const;
export const STATIC_SIZES: SizeKey[] = CHART_SIZES.slice(0, CHART_SIZES.indexOf('4/0') + 1);
export const STATIC_TABLES = STATIC_RACEWAYS.map((id) => ({
  id,
  table: raceway(id).table,
  name: RACEWAY_NAMES[id].short,
  rows: STATIC_SIZES.map((size) => ({ size, counts: STATIC_TRADES.map((t) => annexCCount(id, 'thhn', size, t)) })),
}));

/** What fits against what may carry current: 3/4 EMT, THHN, the three sizes 240.4(D) caps. */
export const WORKING_TRADE = '3/4';
export const WORKING = (['14', '12', '10'] as const).map((size) => {
  const c = carrying(size, 'thhn');
  if (!c || c.breaker === null) throw new Error(`conduit fill chart: no breaker for ${size}`);
  return { size, fit: annexCCount('emt', 'thhn', size, WORKING_TRADE), breaker: c.breaker, most: c.most, base: c.base };
});
/** The adjusted ampacity of those three sizes in each band, for the table beside the drawing. */
export const WORKING_BANDS = BANDS.slice(0, 5).map((b, i) => ({
  key: i === 0 ? 'up to 3' : ADJUSTMENT_ROWS[i - 1].key,
  percent: b.percent,
  cells: WORKING.map((w) => ({ size: w.size, amps: (w.base * b.percent) / 100, keeps: (w.base * b.percent) / 100 >= w.breaker })),
}));

/** Diameters by trade size, trade sizes 1/2 to 6. */
export const DIAMETERS = DIMENSION_TRADES.map((trade) => ({
  trade,
  metric: TRADE_SIZES.find((t) => t.trade === trade)?.metric ?? 0,
  cells: DIMENSION_RACEWAYS.map((r) => ({ id: r.id, d: conduitDiameters(r.id, trade) })),
}));

/** The chart picture's two tables: THHN in EMT and in Schedule 40 PVC. */
export const PICTURE_TABLES = (['emt', 'pvc-40'] as const).map((id) => ({
  raceway: raceway(id),
  rows: STATIC_SIZES.map((size) => ({ size, counts: STATIC_TRADES.map((trade) => annexCCount(id, 'thhn', size, trade)) })),
}));

/** The comparison bars: 12 AWG THHN in trade size 1 of every raceway whose table lists trade size 1, most first. */
const ONE = TRADE_SIZES.findIndex((t) => t.trade === '1');
export const COMPARE_SIZE = '12';
export const COMPARE_TRADE = '1';
export const COMPARE = RACEWAYS.filter((r) => racewayTradeIndexes(r.id).includes(ONE))
  .map((r) => ({ id: r.id, name: r.name, n: annexCCount(r.id, 'thhn', COMPARE_SIZE, COMPARE_TRADE) }))
  .sort((a, b) => b.n - a.n);
if (COMPARE.length < 10) throw new Error('conduit fill chart: fewer raceways list trade size 1 than expected');
/** Raceways whose tables do not list trade size 1 (Type EB PVC). */
export const NO_TRADE_ONE = RACEWAYS.filter((r) => !racewayTradeIndexes(r.id).includes(ONE));
