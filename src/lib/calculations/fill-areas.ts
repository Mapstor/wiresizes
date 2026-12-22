// The room each insulated wire takes and the room inside each raceway, worked back from the NEC's own counts (WSZ-056).
// Annex C counts wires of one size; it does not print the wire's area, which stands in Chapter 9 Table 5, and no NFPA
// record we have read prints that table. The counts fix the areas all the same: each is the 40 % area of Table 4 divided by the wire's
// area, rounded by Note 7, so each count allows only a narrow range of areas. The overlap of the ranges from every trade
// size of the five raceways with a verified Table 4 row is the wire's area, to within about a tenth of a percent on
// common sizes; one area reproduces every one of those counts (tests/wsz056-conduit-and-burial.test.ts). From 1 AWG up the range is
// wider than the tables' precision, but the counts also show that insulation is equally thick on every size of a group (1 AWG to
// 4/0, 250 to 500 kcmil and so on): one thickness over Table 8's bare diameters fits them all, and that fixes each wire's diameter to
// a thousandth of an inch. The inside areas of the other raceways follow from the wire areas. Pure; nothing typed by hand.
import { FILL_NOTES, FILL_PERCENT, RACEWAYS, TRADE_SIZES, CONDUCTOR_TYPES, annexCRows } from '../verified/nec-annex-c';
import { TABLE_4_RACEWAYS, TABLE_4_ROUNDING, table4Area } from '../verified/nec-ch9-table4';
import { table8Row } from '../verified/nec-ch9-table8';
import type { SizeKey } from '../verified/awg';

export const ENGINE_ID = 'fill-areas';
export const DOMAINS = ['nec-ch9-fill', 'nec-ch9-table4', 'nec-ch9-t8-t9'];
export const FILL_AREA_CALC = `calc:${ENGINE_ID}`;

/** An area known to lie between two values, in². */
export interface AreaRange {
  lo: number;
  hi: number;
}
export const middle = (r: AreaRange): number => (r.lo + r.hi) / 2;

/** Note 7: a decimal of 0.8 or more counts as the next whole wire. */
const SHORT = 1 - FILL_NOTES.roundUpDecimal;
/** How much more room one wire alone may take, and how much less two may, against the 40 % of three and more. */
const ONE = FILL_PERCENT.one / FILL_PERCENT.overTwo;
const TWO = FILL_PERCENT.two / FILL_PERCENT.overTwo;
/** Table 1's three limits as Annex C applies them, on q = the 40 % area ÷ one wire's area: where a count of 1, 2 and 3 begins. */
const FROM_1 = (1 - SHORT) / ONE;
const FROM_2 = (2 - SHORT) / TWO;
const FROM_3 = 3 - SHORT;

/** The count Annex C gives for q = 40 % area ÷ wire area. */
export function countFor(q: number): number {
  const e = 1e-9;
  if (q >= FROM_3 - e) return Math.floor(q + SHORT + e);
  return q >= FROM_2 - e ? 2 : q >= FROM_1 - e ? 1 : 0;
}
/** The span of q that gives a count. */
function spanOf(n: number): [number, number] {
  if (n > 2) return [n - SHORT, n + 1 - SHORT];
  return n === 2 ? [FROM_2, FROM_3] : n === 1 ? [FROM_1, FROM_2] : [0, FROM_1];
}

function overlap(a: AreaRange, b: AreaRange): AreaRange {
  return { lo: Math.max(a.lo, b.lo), hi: Math.min(a.hi, b.hi) };
}

/** What one count says about a wire: the span of areas, in², that give it in a trade size whose 40 % area is known. */
export function areaFromCount(racewayId: string, trade: string, typeId: string, size: string, compact = false): { n: number; fill: number; range: AreaRange } | null {
  const k = TRADE_SIZES.findIndex((t) => t.trade === trade);
  const n = annexCRows(racewayId, typeId, compact).find((r) => r.size === size)?.counts[k];
  const fill = table4Area(racewayId, trade);
  if (n === null || n === undefined || fill === null) return null;
  const [from, to] = spanOf(n);
  return { n, fill, range: { lo: (fill - TABLE_4_ROUNDING) / to, hi: from > 0 ? (fill + TABLE_4_ROUNDING) / from : Infinity } };
}

const wires = new Map<string, AreaRange | null>();

/**
 * The area of one insulated conductor, in²: the range that reproduces every Annex C count of its type and size in the
 * raceways of Table 4. Null when Annex C lists no such row; throws when no area fits (a changed data file).
 */
export function wireArea(typeId: string, size: string, compact = false): AreaRange | null {
  const key = `${typeId}|${size}|${compact}`;
  const known = wires.get(key);
  if (known !== undefined) return known;
  let range: AreaRange = { lo: 0, hi: Infinity };
  let cells = 0;
  for (const id of TABLE_4_RACEWAYS) {
    for (const { trade } of TRADE_SIZES) {
      const one = areaFromCount(id, trade, typeId, size, compact);
      if (!one) continue;
      range = overlap(range, one.range);
      cells++;
    }
  }
  if (cells > 0 && !(range.lo <= range.hi)) throw new Error(`fill areas: no area gives every Annex C count of ${key}`);
  const result = cells > 0 && Number.isFinite(range.hi) ? range : null;
  wires.set(key, result);
  return result;
}

/** The diameter of a circle of that area, in. */
export const diameterOf = (area: number): number => Math.sqrt((4 * area) / Math.PI);

const insides = new Map<string, AreaRange | null>();

/**
 * The area that more than two wires may fill (40 %) in a raceway, in²: Table 4's where it is verified, otherwise the range that
 * reproduces the raceway's Annex C counts. Null for a trade size without a count, and where no area reproduces them all
 * (IMC trade sizes 5 and 6).
 */
export function fillArea(racewayId: string, trade: string): AreaRange | null {
  const key = `${racewayId}|${trade}`;
  const known = insides.get(key);
  if (known !== undefined) return known;
  const printed = table4Area(racewayId, trade);
  let result: AreaRange | null = null;
  if (printed !== null) {
    result = { lo: printed - TABLE_4_ROUNDING, hi: printed + TABLE_4_ROUNDING };
  } else {
    const k = TRADE_SIZES.findIndex((t) => t.trade === trade);
    let range: AreaRange = { lo: 0, hi: Infinity };
    for (const t of CONDUCTOR_TYPES) {
      for (const row of annexCRows(racewayId, t.id, false)) {
        const n = row.counts[k];
        const wire = wireArea(t.id, row.size);
        if (n === null || n === undefined || !wire) continue;
        const [from, to] = spanOf(n);
        range = overlap(range, { lo: from * wire.lo, hi: to * wire.hi });
      }
    }
    if (Number.isFinite(range.hi) && range.lo <= range.hi) result = range;
  }
  insides.set(key, result);
  return result;
}

/** The sizes with equally thick insulation; below 1 AWG the counts alone fix the area. */
export const INSULATED_ALIKE: string[][] = [
  ['1', '1/0', '2/0', '3/0', '4/0'],
  ['250', '300', '350', '400', '500'],
  ['600', '700', '750', '800', '900', '1000'],
  ['1250', '1500', '1750', '2000'],
];
const TABLE_5_ROUNDING = 5e-5;

const thickness = new Map<string, number | null>();
/**
 * What the insulation adds to a wire's bare diameter, in: the thousandth that fits every size of its group, the largest where
 * more than one does. Null for wire below 1 AWG and for a type the annex does not list in the group; throws when no one
 * thickness fits (a changed data file).
 */
export function insulationAdds(typeId: string, size: string): number | null {
  const group = INSULATED_ALIKE.find((g) => g.includes(size));
  if (!group) return null;
  const key = `${typeId}|${group[0]}`;
  const known = thickness.get(key);
  if (known !== undefined) return known;
  let lo = 0;
  let hi = Infinity;
  for (const g of group) {
    const wire = wireArea(typeId, g);
    const bare = table8Row(g as SizeKey);
    if (!wire || !bare) continue;
    lo = Math.max(lo, diameterOf(wire.lo - TABLE_5_ROUNDING) - bare.od_in);
    hi = Math.min(hi, diameterOf(wire.hi + TABLE_5_ROUNDING) - bare.od_in);
  }
  const best = Number.isFinite(hi) ? Math.floor(hi * 1000 + 1e-6) / 1000 : null;
  if (best !== null && best < lo - 1e-9) throw new Error(`fill areas: no one insulation thickness fits ${key}`);
  thickness.set(key, best);
  return best;
}

// The areas a sum is made with: the NEC's tables print a wire's diameter to three decimals, its area to four and a conduit's area
// to three, and the counts were made with those. A range can miss its table value by a rounding in Table 4's own areas, a few
// parts in 100,000 at most: SLACK takes it back in.
const SLACK = 1e-6;

/** One wire's area as the sums use it, in²: from its diameter where the insulation is known, else the four-decimal number in its range. */
export function tableArea(typeId: string, size: string, compact = false): number | null {
  const r = wireArea(typeId, size, compact);
  if (!r) return null;
  const adds = compact ? null : insulationAdds(typeId, size);
  const bare = table8Row(size as SizeKey);
  if (adds !== null && bare) {
    const v = Math.round((Math.PI / 4) * (bare.od_in + adds) ** 2 * 1e4) / 1e4;
    if (v < r.lo - TABLE_5_ROUNDING - SLACK || v > r.hi + TABLE_5_ROUNDING + SLACK) throw new Error(`fill areas: ${typeId} ${size} is out of its range`);
    return v;
  }
  const v = Math.floor((r.hi + SLACK) * 1e4) / 1e4;
  if (v < r.lo - SLACK) throw new Error(`fill areas: no four-decimal area in the range of ${typeId} ${size}${compact ? ' compact' : ''}`);
  return v;
}

/** A wire's diameter over its insulation, in, to the thousandth. */
export function wireDiameter(typeId: string, size: string, compact = false): number | null {
  const adds = compact ? null : insulationAdds(typeId, size);
  const bare = table8Row(size as SizeKey);
  if (adds !== null && bare) return Math.round((bare.od_in + adds) * 1000) / 1000;
  const area = tableArea(typeId, size, compact);
  return area === null ? null : Math.round(diameterOf(area) * 1000) / 1000;
}

/** The 40 % area of a raceway as the sums use it, in²: Table 4's where it is verified, else the smallest three-decimal number in its range. */
export function tableFill(racewayId: string, trade: string): number | null {
  const printed = table4Area(racewayId, trade);
  if (printed !== null) return printed;
  const r = fillArea(racewayId, trade);
  if (!r) return null;
  const v = Math.ceil((r.lo - SLACK) * 1e3) / 1e3;
  if (v > r.hi + SLACK) throw new Error(`fill areas: no three-decimal area in the range of ${racewayId} ${trade}`);
  return v;
}

/** The whole inside area of a raceway, in², from its 40 %. */
export function insideArea(racewayId: string, trade: string): AreaRange | null {
  const a = fillArea(racewayId, trade);
  return a && { lo: a.lo / (FILL_PERCENT.overTwo / 100), hi: a.hi / (FILL_PERCENT.overTwo / 100) };
}

/** The inside diameter the NEC's areas stand for, in. */
export function insideDiameter(racewayId: string, trade: string): number | null {
  const a = insideArea(racewayId, trade);
  return a && diameterOf(middle(a));
}

/** The percent of a raceway's inside that wires of `area` in² together take. */
export function percentOf(racewayId: string, trade: string, area: number): number | null {
  const fill = tableFill(racewayId, trade);
  return fill === null ? null : (FILL_PERCENT.overTwo * area) / fill;
}
/** The percent of a raceway's inside that `n` wires of one size take. */
export function fillPercent(racewayId: string, trade: string, typeId: string, size: string, n: number, compact = false): number | null {
  const wire = tableArea(typeId, size, compact);
  return wire === null ? null : percentOf(racewayId, trade, n * wire);
}
/** A percent as the pages show it: rounded up to a tenth, so a fill never reads as less than it is. */
export const shownPercent = (p: number): number => Math.ceil(p * 10 - 1e-6) / 10;

/** How many Annex C counts stand behind the wire areas: every filled cell of the five raceways, the four cells on hold left out. */
export function countsBehind(compact = false): number {
  const seen = new Set<string>();
  for (const id of TABLE_4_RACEWAYS) {
    if (!RACEWAYS.some((r) => r.id === id)) throw new Error(`fill areas: ${id} is not an Annex C raceway`);
    for (const t of CONDUCTOR_TYPES) {
      if (compact && t.compactGroup === null) continue;
      for (const row of annexCRows(id, t.id, compact)) {
        row.counts.forEach((n, k) => {
          if (n !== null && table4Area(id, TRADE_SIZES[k].trade) !== null) seen.add(`${id}|${rowKey(t.id, row.size, compact)}|${k}`);
        });
      }
    }
  }
  return seen.size;
}
/** THW and bare RHH share rows from 6 AWG up, and PFA its small sizes with FEP: one printed row, one key. */
function rowKey(typeId: string, size: string, compact: boolean): string {
  const t = CONDUCTOR_TYPES.find((x) => x.id === typeId);
  if (!t || compact) return `${typeId}|${size}`;
  const shared = (typeId === 'thw' || typeId === 'rhh-bare') && !['14', '12', '10', '8'].includes(size);
  const fep = typeId === 'pfa' && ['14', '12', '10', '8', '6', '4', '3', '2'].includes(size);
  return shared ? `thw-large|${size}` : fep ? `fep|${size}` : `${typeId}|${size}`;
}
