// What to buy for a breaker, as a drawing (WSZ-059; DESIGN.md "Wire Lineup"): the Romex, the wires in conduit and the aluminum
// SER cable that fit, and beside them the size people often take that is too thin. This file turns cable names and wire sizes
// into diameters, colors and amps from the verified tables; src/components/look/WireLineup.tsx draws them. Pure data, no JSX.
import type { Insulation } from './insulation';
import { boreOf } from './burial-page';
import { wireDiameter } from './calculations/fill-areas';
import { isPullError, pullSize } from './calculations/pull-size';
import { SER_CABLES } from './ser-cable';
import type { SerCable } from './ser-cable';
import { conductor, areaCmil } from './verified/awg';
import type { Material, SizeKey } from './verified/awg';
import { max240_4D } from './verified/nec-240-4-d';
import { columnKey, table31016 } from './verified/nec-310-16';
import type { AmpacityColumn } from './verified/nec-310-16';
import { table8Row } from './verified/nec-ch9-table8';
import { COLORED_THROUGH } from './verified/nec-wire-colors';
import { NM_CABLES } from './verified/nm-cable-southwire';

export interface LineWire {
  tone: Insulation;
  /** A stripe along the insulation: the second hot and the neutral of an SER cable. */
  stripe?: Insulation;
  /** Tape near the end: how large black wires are told apart. */
  tape?: Insulation;
  /** Across the insulation, or across the metal of a bare wire, in. */
  wireIn: number;
  metalIn: number;
}

export interface LineupItem {
  id: string;
  kind: 'cable' | 'conduit' | 'ser';
  metal: Material;
  /** The jacket's or the pipe's width, in, and the jacket's color. */
  coverIn: number;
  jacket: Insulation;
  wires: LineWire[];
  size: SizeKey;
  /** What the size is called in the store: "6/3", "8 gauge", "2-2-2-4". */
  name: string;
  /** "Romex", "in conduit", "aluminum SER". */
  as: string;
  /** What it carries on this circuit, A. */
  amps: number;
  /** "at 75 °C", "too thin", "house service": a fourth line under it. */
  note: string | null;
  /** The size people often take that is too small: crossed out. */
  thin: boolean;
  /** Shown on phones too, which have room for three. */
  phone: boolean;
}

interface Options {
  note?: string;
  thin?: boolean;
  phone?: boolean;
}

const solidIn = (size: SizeKey): number => {
  const c = conductor(size);
  if (!c) throw new Error(`wire lineup: no ${size} AWG`);
  return c.diameterMm / 25.4;
};
const metalIn = (size: SizeKey): number => table8Row(size)?.od_in ?? solidIn(size);
const insulatedIn = (type: 'thhn' | 'xhhw', size: SizeKey): number => {
  const d = wireDiameter(type, size);
  if (d === null) throw new Error(`wire lineup: no ${type} diameter for ${size}`);
  return d;
};

/** What a size may carry behind a breaker: Table 310.16 at the column, held down by 240.4(D) for the small sizes. */
export function circuitAmps(size: SizeKey, material: Material, column: AmpacityColumn): number {
  const table = table31016(size, columnKey(material, column));
  if (table === null) throw new Error(`wire lineup: ${size} ${material} has no ${column} °C ampacity`);
  const limit = max240_4D(size, material);
  return limit === null ? table : Math.min(table, limit.max_ocpd_a);
}

const rest = (o: Options) => ({ note: o.note ?? null, thin: o.thin ?? false, phone: o.phone ?? true });

/** NM-B cable from Southwire's sheet, "6/3": its amps are the 60 °C column's (334.80). */
export function romex(name: string, o: Options = {}): LineupItem {
  const c = NM_CABLES.find((x) => x.name === name);
  if (!c) throw new Error(`wire lineup: Southwire lists no ${name} NM-B`);
  const ground = solidIn(c.ground);
  const wire = (tone: Insulation): LineWire => ({ tone, wireIn: c.insulatedIn, metalIn: c.copperIn });
  const hots = c.wires.filter((w) => w !== 'white').map(wire);
  return {
    id: `nm-${name.replace('/', '-')}`,
    kind: 'cable',
    metal: 'Cu',
    coverIn: c.widthIn,
    jacket: c.jacket,
    wires: [...hots, wire('white'), { tone: 'bare', wireIn: ground, metalIn: ground }],
    size: c.size,
    name,
    as: 'Romex',
    amps: circuitAmps(c.size, 'Cu', 60),
    ...rest(o),
  };
}

/** Single wires in EMT, as THHN (aluminum as XHHW): two hots (one at 120 V), a neutral and the ground wire; a service has no ground wire. */
export function inConduit(size: SizeKey, ground: SizeKey | null, column: AmpacityColumn, o: Options & { metal?: Material; hots?: 1 | 2 } = {}): LineupItem {
  const { metal = 'Cu', hots = 2 } = o;
  const type = metal === 'Cu' ? 'thhn' : 'xhhw';
  const pull = pullSize({ raceway: 'emt', wires: [{ n: hots + 1, type, size }, ...(ground ? [{ n: 1, type, size: ground } as const] : [])] });
  if (isPullError(pull) || !pull.smallest) throw new Error(`wire lineup: no EMT for ${size}`);
  const pipe = boreOf('emt', pull.smallest.trade.trade);
  if (!pipe) throw new Error('wire lineup: no EMT diameters');
  // colored all along up to 6 AWG, black with tape at the ends above it, as 200.6 and 250.119 allow
  const colored = (s: SizeKey) => areaCmil(s) <= areaCmil(COLORED_THROUGH);
  const wire = (color: Insulation, s: SizeKey): LineWire => ({
    ...(colored(s) || color === 'black' ? { tone: color } : { tone: 'black' as const, tape: color }),
    wireIn: insulatedIn(type, s),
    metalIn: metalIn(s),
  });
  return {
    id: `pipe-${size.replace('/', '-')}`,
    kind: 'conduit',
    metal,
    coverIn: pipe.od,
    jacket: 'gray',
    wires: [wire('black', size), ...(hots === 2 ? [wire('red', size)] : []), wire('white', size), ...(ground ? [wire('green', ground)] : [])],
    size,
    name: /^\d+$/.test(size) && Number(size) < 40 ? `${size} gauge` : Number(size) >= 250 ? `${size} kcmil` : size,
    as: 'in conduit',
    amps: circuitAmps(size, metal, column),
    ...rest(o),
  };
}

/** Aluminum SER cable from Southwire's list, "2-2-2-4", at the amps the use gives it. */
export function serCable(name: string, amps: (c: SerCable) => number, o: Options = {}): LineupItem {
  const c = SER_CABLES.find((x) => x.name === name);
  if (!c) throw new Error(`wire lineup: Southwire lists no ${name} SER`);
  const wire = (stripe?: Insulation): LineWire => ({ tone: 'black', stripe, wireIn: insulatedIn('xhhw', c.size), metalIn: metalIn(c.size) });
  const bare = metalIn(c.ground);
  const wires = [wire(), wire('red'), wire('white')];
  // three round wires side by side in the jacket's shorter lay: as wide as two of them and the jacket's walls
  return {
    id: `ser-${name.replace(/\//g, '')}`,
    kind: 'ser',
    metal: 'Al',
    coverIn: 2 * wires[0].wireIn + 0.12,
    jacket: 'gray',
    wires: [...wires, { tone: 'bare', wireIn: bare, metalIn: bare }],
    size: c.size,
    name,
    as: 'aluminum SER',
    amps: amps(c),
    ...rest(o),
  };
}

// ── One lineup for each guide ─────────────────────────────────────────────────────────────────────────────────────

export interface Lineup {
  items: LineupItem[];
  /** Pixels per inch, wide and on a phone. */
  perIn: { wide: number; phone: number };
}
const AT_75 = 'at 75 °C';
const THIN = 'too thin';
const SERVICE = 'house service';
const SUBPANEL = 'subpanel';
const small = { wide: 128, phone: 74 };
const middle = { wide: 108, phone: 64 };

export type LineupId = '15' | '20' | '30' | '40' | '50' | '60' | '70-90' | '100' | '125' | '200';
export const LINEUPS: Record<LineupId, Lineup> = {
  '15': { items: [romex('14/2'), romex('14/3'), inConduit('14', '14', 60, { hots: 1, phone: false }), romex('12/2', { note: 'runs farther' })], perIn: small },
  '20': { items: [romex('12/2'), romex('12/3'), inConduit('12', '12', 60, { hots: 1, phone: false }), romex('14/2', { note: THIN, thin: true })], perIn: small },
  '30': { items: [romex('10/2'), romex('10/3'), inConduit('10', '10', 60, { phone: false }), romex('12/2', { note: THIN, thin: true })], perIn: small },
  '40': { items: [romex('8/3'), romex('8/2', { phone: false }), inConduit('8', '10', 60), romex('10/3', { note: THIN, thin: true })], perIn: middle },
  '50': { items: [romex('6/3'), inConduit('8', '10', 75, { note: AT_75 }), serCable('6-6-6-6', (c) => c.a75, { note: AT_75, phone: false }), romex('8/3', { note: THIN, thin: true })], perIn: middle },
  '60': { items: [romex('4/3'), inConduit('6', '10', 75, { note: AT_75 }), serCable('4-4-4-6', (c) => c.a75, { note: AT_75, phone: false }), romex('6/3', { note: 'smaller loads' })], perIn: { wide: 104, phone: 60 } },
  '70-90': { items: [romex('4/3', { note: 'for 70 amps' }), romex('2/3', { note: 'for 80 and 90' }), inConduit('3', '8', 75, { note: AT_75, phone: false }), romex('6/3', { note: THIN, thin: true })], perIn: { wide: 92, phone: 56 } },
  '100': { items: [inConduit('3', '8', 75, { note: AT_75 }), serCable('1-1-1-3', (c) => c.a75, { note: AT_75 }), inConduit('4', null, 75, { note: SERVICE, phone: false }), serCable('2-2-2-4', (c) => c.a75, { note: SERVICE })], perIn: { wide: 88, phone: 56 } },
  '125': { items: [inConduit('1', '6', 75, { note: SUBPANEL }), serCable('2/0-2/0-2/0-1', (c) => c.a75, { note: SUBPANEL }), serCable('1/0-1/0-1/0-2', (c) => c.a75, { note: SERVICE })], perIn: { wide: 90, phone: 48 } },
  '200': { items: [inConduit('2/0', null, 75, { note: SERVICE }), serCable('4/0-4/0-4/0-2/0', (c) => c.a75, { note: SERVICE }), serCable('250-250-250-3/0', (c) => c.a75, { note: SUBPANEL })], perIn: { wide: 78, phone: 40 } },
};

// ── How far they run ──────────────────────────────────────────────────────────────────────────────────────────────

/** A line of the opening's distance table: a circuit of so many amps on one copper and one aluminum size. */
export interface ReachLine {
  amps: number;
  cu: SizeKey;
  al: SizeKey;
}
const at = (amps: number, ...pairs: [SizeKey, SizeKey][]): ReachLine[] => pairs.map(([cu, al]) => ({ amps, cu, al }));

/** The sizes that answer the breaker, and a size up for a long run. */
export const REACH: Record<LineupId, ReachLine[]> = {
  '15': at(15, ['14', '12'], ['12', '10'], ['10', '8']),
  '20': at(20, ['12', '10'], ['10', '8'], ['8', '6']),
  '30': at(30, ['10', '8'], ['8', '6'], ['6', '4']),
  '40': at(40, ['8', '8'], ['6', '6'], ['4', '4']),
  '50': at(50, ['8', '6'], ['6', '4'], ['4', '2']),
  '60': at(60, ['6', '4'], ['4', '3'], ['3', '2']),
  '70-90': [...at(70, ['4', '2']), ...at(80, ['3', '1']), ...at(90, ['2', '1/0'])],
  '100': at(100, ['3', '1'], ['1', '1/0'], ['1/0', '2/0']),
  '125': at(125, ['2', '1/0'], ['1', '2/0'], ['1/0', '3/0']),
  '200': at(200, ['2/0', '4/0'], ['3/0', '250'], ['4/0', '300']),
};
