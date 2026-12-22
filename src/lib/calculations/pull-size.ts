// The conduit for a pull of wires that need not be one size (WSZ-056): each wire's area added up (Chapter 9, Note 6) against the
// share of the conduit's inside that Table 1 allows for that many wires. Areas of insulated wire and of the conduits outside
// Table 4's verified rows are worked back from Annex C's counts (fill-areas.ts); where more than one value fits, the largest wire
// and the smallest conduit, so a doubt never lets a wire too many in. A bare ground wire takes its Table 8 diameter (Note 8), a cable a
// circle as wide as its wider side (Note 9): NM-B cable at the maker's width, any other at the width entered. Wires that are
// all one size keep Annex C's own count, which rounds up from 0.8 of a wire (Note 7). Pure.
import { conduitFill, isConduitFillError, racewayInSentence } from './conduit-fill';
import { FILL_AREA_CALC, percentOf, shownPercent, tableArea, tableFill, wireDiameter } from './fill-areas';
import type { TextPart } from './format';
import { areaCmil } from '../verified/awg';
import type { SizeKey } from '../verified/awg';
import { TABLE_8_ROWS, table8Row } from '../verified/nec-ch9-table8';
import { CONDUCTOR_TYPES, CONDUIT_FILL_DOMAIN, FILL_PERCENT, RACEWAYS, TRADE_SIZES, annexCRows, raceway, racewayTradeIndexes } from '../verified/nec-annex-c';
import type { Raceway, TradeSize } from '../verified/nec-annex-c';
import { NM_CABLES, NM_DOMAIN, nmCable } from '../verified/nm-cable-southwire';

export const ENGINE_ID = 'pull-size';
export const DOMAINS = [CONDUIT_FILL_DOMAIN, 'nec-ch9-table4', 'nec-ch9-t8-t9', NM_DOMAIN];
export const PULL_CALC = `calc:${ENGINE_ID}`;
const SRC = CONDUIT_FILL_DOMAIN;
const TABLE_8 = 'nec-ch9-t8-t9';

/** Wires of one kind. `type` is an Annex C type id, "<id>-compact", "bare", "nm" or "cable". */
export interface PullWires {
  n: number;
  type: string;
  /** "12" for a wire, "12/2" for NM-B cable; not for a cable by its width. */
  size?: string;
  /** A cable's wider side, in. */
  widthIn?: number;
}

export interface PullKind {
  id: string;
  /** In the list of insulations. */
  label: string;
  /** In a sentence, after the size: "THHN", "compact XHHW", "bare". */
  short: string;
}
const SHORT_NAMES: Record<string, string> = { thhn: 'THHN', xhhw: 'XHHW', thw: 'THW', rhh: 'RHH with a covering', 'rhh-bare': 'RHH', fep: 'FEP', pfa: 'PFA', z: 'Z' };

/** What a row of the list can hold, insulated wire first. */
export const PULL_KINDS: PullKind[] = [
  ...CONDUCTOR_TYPES.map((t) => {
    const short = SHORT_NAMES[t.id];
    if (!short) throw new Error(`pull size: no short name for ${t.id}`);
    return { id: t.id, label: t.label, short };
  }),
  { id: 'bare', label: 'Bare copper ground', short: 'bare copper' },
  { id: 'nm', label: 'NM-B cable (Romex)', short: 'NM-B cable' },
  { id: 'cable', label: 'Other cable, by its width', short: 'cable' },
  ...CONDUCTOR_TYPES.filter((t) => t.compactGroup !== null).map((t) => ({ id: `${t.id}-compact`, label: `${t.compactLabel ?? t.label}, compact`, short: `compact ${SHORT_NAMES[t.id]}` })),
];
export const pullKind = (id: string): PullKind => {
  const k = PULL_KINDS.find((x) => x.id === id);
  if (!k) throw new Error(`pull size: unknown wire ${id}`);
  return k;
};
const annexOf = (id: string) => ({ type: id.replace(/-compact$/, ''), compact: id.endsWith('-compact') });

const BARE_FROM = '14';
/** The sizes a kind comes in, smallest first; none for a cable. */
export function pullSizes(id: string): string[] {
  if (id === 'cable') return [];
  if (id === 'nm') return NM_CABLES.map((c) => c.name);
  if (id === 'bare') {
    const sizes = TABLE_8_ROWS.map((r) => r.size as string);
    return sizes.slice(sizes.indexOf(BARE_FROM));
  }
  const { type, compact } = annexOf(id);
  return annexCRows('rmc', type, compact).map((r) => r.size);
}

export const PULL_LIMITS = { kinds: 6, wires: 2000, widthIn: [0.05, 6] } as const;

export interface PullRoom {
  n: number;
  kind: PullKind;
  size: string | null;
  widthIn: number | null;
  /** One wire's area, in². */
  each: number;
  /** All of this kind, in². */
  all: number;
  /** Across the insulation, in. */
  od: number;
  /** The metal inside it, in: Table 8's diameter, or for compact strands a solid circle of the same area; null for a cable. */
  metal: number | null;
}

export interface PullCell {
  tradeIndex: number;
  trade: TradeSize;
  /** The share of the inside the wires take, percent; null where the inside area is not known. */
  percent: number | null;
  /** Wires all of one size: the most Annex C lists. */
  most: number | null;
  fits: boolean;
}

export interface PullResult {
  raceway: Raceway;
  rooms: PullRoom[];
  wires: number;
  /** All wires together, in². */
  area: number;
  /** Table 1's limit for this many wires, percent. */
  limit: number;
  /** All of one size and kind: Annex C's count decides. */
  oneSize: boolean;
  /** Annex C's table, for wires of one size. */
  table: string | null;
  cells: PullCell[];
  smallest: PullCell | null;
  stepParts: TextPart[][];
}

export type PullError = 'count' | 'size' | 'width' | 'no-areas';
export const PULL_ERROR_MESSAGES: Record<PullError, string> = {
  count: 'Enter whole numbers of wires, 2,000 at most together.',
  size: 'Annex C does not list this size for this insulation.',
  width: 'Enter the cable’s width in inches.',
  'no-areas': 'Annex C’s counts for this conduit give no inside area, so it can only be sized for wires all of one size.',
};
export const isPullError = (r: PullResult | { error: PullError }): r is { error: PullError } => 'error' in r;

/** A circle's area, in², up to the next ten-thousandth, the precision of the tables. */
const round = (diameter: number): number => Math.ceil((Math.PI / 4) * diameter ** 2 * 1e4 - 1e-6) / 1e4;

/** The room one wire takes, or null where its size is not listed. */
export function roomOf(w: PullWires): Omit<PullRoom, 'n' | 'all'> | null {
  const kind = pullKind(w.type);
  if (kind.id === 'cable') {
    const width = w.widthIn ?? NaN;
    if (!(width >= PULL_LIMITS.widthIn[0] && width <= PULL_LIMITS.widthIn[1])) return null;
    return { kind, size: null, widthIn: width, each: round(width), od: width, metal: null };
  }
  const size = w.size ?? '';
  if (kind.id === 'nm') {
    const c = nmCable(size);
    return c && { kind, size, widthIn: c.widthIn, each: round(c.widthIn), od: c.widthIn, metal: null };
  }
  const row = table8Row(size as SizeKey);
  if (kind.id === 'bare') return row && { kind, size, widthIn: null, each: round(row.od_in), od: row.od_in, metal: row.od_in };
  const { type, compact } = annexOf(kind.id);
  const area = tableArea(type, size, compact);
  const metal = compact ? Math.sqrt(areaCmil(size as SizeKey)) / 1000 : (row?.od_in ?? null);
  return area === null ? null : { kind, size, widthIn: null, each: area, od: wireDiameter(type, size, compact) as number, metal };
}

/** Table 1: how much of the inside this many wires may take, percent. */
export const limitFor = (wires: number): number => (wires === 1 ? FILL_PERCENT.one : wires === 2 ? FILL_PERCENT.two : FILL_PERCENT.overTwo);

/** Raceways whose inside areas are known in at least one trade size: those a mixed pull can be sized for. */
export const MIXED_RACEWAYS: string[] = RACEWAYS.filter((r) => racewayTradeIndexes(r.id).some((k) => tableFill(r.id, TRADE_SIZES[k].trade) !== null)).map((r) => r.id);

const AREA = { fixed: 4 } as const;

export function pullSize(input: { raceway: string; wires: PullWires[] }): PullResult | { error: PullError } {
  const r = raceway(input.raceway);
  if (input.wires.length === 0 || input.wires.some((w) => !Number.isInteger(w.n) || w.n < 1)) return { error: 'count' };
  const wires = input.wires.reduce((s, w) => s + w.n, 0);
  if (wires > PULL_LIMITS.wires) return { error: 'count' };
  const rooms: PullRoom[] = [];
  for (const w of input.wires) {
    const room = roomOf(w);
    if (!room) return { error: w.type === 'cable' ? 'width' : 'size' };
    // the same wire entered twice is one kind
    const same = rooms.find((x) => x.kind.id === room.kind.id && x.size === room.size && x.widthIn === room.widthIn);
    if (same) {
      same.n += w.n;
      same.all = same.n * same.each;
    } else rooms.push({ ...room, n: w.n, all: w.n * room.each });
  }
  const area = rooms.reduce((s, x) => s + x.all, 0);
  const limit = limitFor(wires);
  const [first] = rooms;
  const oneSize = rooms.length === 1 && !['bare', 'nm', 'cable'].includes(first.kind.id);
  const listed = oneSize ? conduitFill({ raceway: r.id, ...annexOf(first.kind.id), size: first.size as string, mode: 'size', conductors: wires }) : null;
  if (listed && isConduitFillError(listed)) return { error: 'size' };
  const cells = racewayTradeIndexes(r.id).flatMap((k): PullCell[] => {
    const trade = TRADE_SIZES[k];
    const percent = percentOf(r.id, trade.trade, area);
    if (listed) {
      const cell = listed.row.find((c) => c.tradeIndex === k);
      return cell ? [{ tradeIndex: k, trade, percent, most: cell.max, fits: cell.max >= wires }] : [];
    }
    return [{ tradeIndex: k, trade, percent, most: null, fits: percent !== null && percent <= limit + 1e-9 }];
  });
  if (!listed && cells.every((c) => c.percent === null)) return { error: 'no-areas' };
  const smallest = cells.find((c) => c.fits) ?? null;
  return { raceway: r, rooms, wires, area, limit, oneSize, table: listed ? listed.table : null, cells, smallest, stepParts: listed ? listed.stepParts : steps(r, rooms, wires, area, limit, smallest) };
}

/** "6 AWG THHN", "12/2 NM-B cable, 0.422 in wide" as text parts. */
const named = (x: PullRoom): TextPart[] =>
  x.kind.id === 'nm'
    ? [`${x.size} ${x.kind.short}, `, { v: x.widthIn as number, unit: 'in', src: NM_DOMAIN }, ' wide,']
    : x.size === null
      ? [{ v: x.widthIn as number, unit: 'in', src: 'input' }, ' wide cable']
      : [{ size: x.size as SizeKey }, ` ${x.kind.short}`];

function steps(r: Raceway, rooms: PullRoom[], wires: number, area: number, limit: number, smallest: PullCell | null): TextPart[][] {
  const srcOf = (x: PullRoom) => (x.kind.id === 'bare' ? TABLE_8 : x.kind.id === 'cable' || x.kind.id === 'nm' ? PULL_CALC : FILL_AREA_CALC);
  const cables = rooms.some((x) => x.kind.id === 'cable' || x.kind.id === 'nm');
  const each: TextPart[] = [cables ? 'The room each takes, a cable counted as a circle as wide as it is (Note 9): ' : 'Each wire’s area, insulation included: '];
  rooms.forEach((x, i) => each.push(...(i > 0 ? ['; '] : []), ...named(x), ' ', { n: x.each, src: srcOf(x), format: AREA }, ' in²'));
  each.push('.');
  const sum: TextPart[] = ['Together: '];
  rooms.forEach((x, i) => sum.push(...(i > 0 ? [' + '] : []), { n: x.n, src: 'input' }, ' × ', { n: x.each, src: srcOf(x), format: AREA }));
  sum.push(' = ', { n: area, src: PULL_CALC, format: AREA }, ' in².');
  const rule: TextPart[] = [
    `${wires === 1 ? 'One' : wires === 2 ? 'Two' : 'More than two'} may fill `,
    { v: limit, unit: '%', src: SRC },
    ` of the inside (Chapter 9, Table 1). ${r.name.startsWith('Type ') ? r.name : `In ${racewayInSentence(r.name)}`}, `,
  ];
  if (smallest && smallest.percent !== null) rule.push(`trade size ${smallest.trade.trade} is the first where they stay within it: they take `, { v: shownPercent(smallest.percent), unit: '%', src: PULL_CALC, format: { fixed: 1 } }, '.');
  else rule.push('no trade size is large enough. Use two conduits.');
  return [each, sum, rule];
}
