// The conduit fill calculator's inputs and share links (WSZ-056): the list of wires for "Conduit size", one kind of wire in one trade
// size for "How many fit", what is wrong with a typed list, and the address that restores either. Links from before the list
// (m, r, t, c, s, n, ts; WSZ-039) open the same pull. Pure: the form and the tests import it.
import { buildQuery, choiceParam, fieldNumber } from './calculations/fields';
import { sizesFor } from './calculations/conduit-fill';
import type { FillMode } from './calculations/conduit-fill';
import { PULL_KINDS, PULL_LIMITS, pullSizes } from './calculations/pull-size';
import { CONDUCTOR_TYPES, RACEWAYS, TRADE_SIZES, conductorType, racewayTradeIndexes } from './verified/nec-annex-c';

/** One line of the list, as typed. */
export interface WireRow {
  n: string;
  type: string;
  size: string;
  width: string;
}
export interface Inputs {
  mode: FillMode;
  raceway: string;
  wires: WireRow[];
  /** "How many fit": one kind of wire in one trade size. */
  type: string;
  compact: 'no' | 'yes';
  size: string;
  trade: string;
}
export const DEFAULTS: Inputs = {
  mode: 'size',
  raceway: 'emt',
  wires: [
    { n: '3', type: 'thhn', size: '3', width: '' },
    { n: '1', type: 'thhn', size: '8', width: '' },
  ],
  type: 'thhn',
  compact: 'no',
  size: '12',
  trade: '2',
};
if (TRADE_SIZES[Number(DEFAULTS.trade)].trade !== '3/4') throw new Error('conduit fill calculator: the default trade size moved');

/** The sizes and trade sizes "How many fit" offers for the current choices. */
export function optionsFor(i: Pick<Inputs, 'raceway' | 'type' | 'compact'>) {
  const compact = i.compact === 'yes' && conductorType(i.type).compactGroup !== null;
  return { compact, sizes: sizesFor(i.raceway, i.type, compact), trades: racewayTradeIndexes(i.raceway).map(String) };
}

/** Keeps sizes and trade size valid after another choice changed: the nearest the reader had. */
export function settle(i: Inputs): Inputs {
  const o = optionsFor(i);
  const size = o.sizes.includes(i.size) ? i.size : o.sizes.includes('12') ? '12' : o.sizes[0];
  const trade = o.trades.includes(i.trade) ? i.trade : o.trades[0];
  return { ...i, size, trade, compact: o.compact ? 'yes' : 'no', wires: i.wires.map(settleRow) };
}
function settleRow(w: WireRow): WireRow {
  const sizes = pullSizes(w.type);
  return sizes.length === 0 || sizes.includes(w.size) ? w : { ...w, size: sizes.find((s) => s === '12' || s === '12/2') ?? sizes[0] };
}

const countOk = (text: string) => {
  const n = fieldNumber(text);
  return Number.isInteger(n) && n >= 1 && n <= PULL_LIMITS.wires;
};
const widthOk = (text: string) => {
  const w = fieldNumber(text);
  return w >= PULL_LIMITS.widthIn[0] && w <= PULL_LIMITS.widthIn[1];
};
/** The first thing wrong with each line of the list, by field: "n0", "w0", … */
export function errorsOf(i: Inputs): Record<string, string> {
  const errors: Record<string, string> = {};
  if (i.mode !== 'size') return errors;
  i.wires.forEach((w, k) => {
    if (!countOk(w.n)) errors[`n${k}`] = 'Enter a whole number of wires.';
    if (w.type === 'cable' && !widthOk(w.width)) errors[`w${k}`] = 'Enter the cable’s wider side in inches.';
  });
  return errors;
}

// ── The link ──────────────────────────────────────────────────────────────────────────────────────────────────────

const RACEWAY_IDS = RACEWAYS.map((r) => r.id);
const TYPE_IDS = CONDUCTOR_TYPES.map((t) => t.id);
const ALL_SIZES = Array.from(new Set(RACEWAYS.flatMap((r) => CONDUCTOR_TYPES.flatMap((t) => [...sizesFor(r.id, t.id, false), ...sizesFor(r.id, t.id, true)]))));
const TRADE_IDS = TRADE_SIZES.map((_, k) => String(k));

/** "3~6~thhn,1~10~bare,2~0.41~cable" */
const listOf = (wires: WireRow[]) => wires.map((w) => [w.n.trim(), w.type === 'cable' ? w.width.trim() : w.size, w.type].join('~')).join(',');
function listFrom(params: URLSearchParams): WireRow[] | null {
  const rows = (params.get('w') ?? '')
    .split(',')
    .slice(0, PULL_LIMITS.kinds)
    .flatMap((part): WireRow[] => {
      const [n, what, type] = part.split('~');
      if (!n || !what || !type || !PULL_KINDS.some((k) => k.id === type) || !countOk(n)) return [];
      if (type === 'cable') return widthOk(what) ? [{ n, type, size: '12', width: what }] : [];
      return pullSizes(type).includes(what) ? [{ n, type, size: what, width: '' }] : [];
    });
  return rows.length > 0 ? rows : null;
}

export function inputsFromQuery(params: URLSearchParams): Inputs {
  const type = choiceParam(params, 't', TYPE_IDS) ?? DEFAULTS.type;
  const compact = choiceParam(params, 'c', ['no', 'yes'] as const) ?? 'no';
  const size = choiceParam(params, 's', ALL_SIZES);
  // links from before the list named one wire: m=size&t=…&s=…&n=…
  const n = params.get('n');
  const kind = compact === 'yes' && conductorType(type).compactGroup !== null ? `${type}-compact` : type;
  const old = params.get('w') === null && size !== null && n !== null && countOk(n) ? [{ n: n.trim(), type: kind, size, width: '' }] : null;
  const mode = choiceParam(params, 'm', ['count', 'size'] as const) ?? (params.has('ts') ? 'count' : DEFAULTS.mode);
  return settle({
    mode,
    raceway: choiceParam(params, 'r', RACEWAY_IDS) ?? DEFAULTS.raceway,
    wires: listFrom(params) ?? old ?? DEFAULTS.wires,
    type,
    compact,
    size: size ?? DEFAULTS.size,
    trade: choiceParam(params, 'ts', TRADE_IDS) ?? DEFAULTS.trade,
  });
}

export const queryOf = (i: Inputs) =>
  i.mode === 'size'
    ? buildQuery({ m: 'size', r: i.raceway, w: listOf(i.wires) })
    : buildQuery({ m: 'count', r: i.raceway, t: i.type, c: i.compact === 'yes' ? 'yes' : '', s: i.size, ts: i.trade });
