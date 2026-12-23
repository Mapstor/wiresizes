// The chart pictures (WSZ-054, D-58): each reference table of the site as one PNG a reader can save or print, and the
// only picture files Google can show for a "… chart" search. A picture is described here from the same data modules and
// engines as the page it stands on; scripts/render-chart-pictures.mjs draws it (1600 × 1200 px, public/charts/<id>.png)
// and writes src/data/chart-pictures.json. tests/wsz054-chart-pictures.test.ts fails when a description no longer
// matches its drawn file, and check-structure fails when a page and its picture disagree. Pure data, no JSX.
import { AWG_TABLE, conductor, formatSize, isKcmil, sizeKeyFromAwgName } from './verified/awg';
import type { Material, SizeKey } from './verified/awg';
import { ROWS_240_4_D } from './verified/nec-240-4-d';
import { TABLE_250_122_ROWS } from './verified/nec-250-122';
import { TABLE_250_66_ROWS } from './verified/nec-250-66';
import { TABLE_310_16_ROWS, TABLE_310_16_SIZES, TABLE_AMBIENT, columnKey, table31016 } from './verified/nec-310-16';
import { METAL_BOXES } from './verified/nec-314-16';
import type { MetalBox } from './verified/nec-314-16';
import { flcTable } from './verified/nec-430-440-2023';
import { FILL_PERCENT } from './verified/nec-annex-c';
import { VOLTAGE_DROP_NOTE } from './verified/nec-continuous-load-2023';
import { attribution, attributionParts } from './verified/registry';
import { lowVoltageSize } from './calculations/dc-sizing';
import { formatFixed, formatSignificant, formatUpTo, formatValue, partsText } from './calculations/format';
import type { TextPart } from './calculations/format';
import { LIGHT_CHART_LIGHTS, LIGHT_MARGIN_PCT, lightChartSize } from './calculations/lighting-run';
import { TP_SIG, ampsOf } from './calculations/power';
import { insideDiameter } from './calculations/fill-areas';
import { runCover } from './calculations/burial-depth';
import type { RunPlace } from './calculations/burial-depth';
import { resistanceAt, resistanceSig } from './calculations/resistance';
import { serviceLookup } from './calculations/service-lookup';
import { GUIDE_50 } from './amp-guide';
import { GUIDE_15, GUIDE_20, GUIDE_30, GUIDE_40, GUIDE_60, GUIDE_7090, GUIDE_125, LIMIT_ROWS } from './amp-guides';
import { VOLUME_ROWS } from './box-fill-page';
import { COVER_TABLE, METHOD_NAMES, RUN_PLACES, coversOf } from './burial-page';
import { PICTURE_TABLES, STATIC_TRADES } from './conduit-chart-page';
import { MIX, SIZE_CHART, SIZE_COUNTS } from './conduit-fill-page';
import { EV_ROWS, EV_VOLTS } from './ev-guide';
import { CHART_FT as LIGHT_FEET, CHART_WATTS as LIGHT_WATTS, LOWEST_12 } from './landscape-lighting-page';
import { NUMBER_DOMAINS, NUMBER_GROUPS } from './exam-numbers';
import { topic } from './practice/types';
import { SER_CABLES } from './ser-cable';
import { SERVICE_CONDUIT_ROWS, commonTrade } from './service-conduit';
import { GUIDE_200 } from './service-guides';
import { GUIDE_100 } from './subpanel-guide';
import type { LadderRow } from './subpanel-guide';
import { REACH_TABLES, chartReach, sizeForRun, supplyOf } from './vd-chart-page';
import type { ReachTable } from './vd-chart-page';
import { RATING_ROWS } from './wire-size-page';
import type { Insulation } from './insulation';
import { WIRE_COLORS } from './wire-colors';
import { CABLE_ROWS, COLOR_ROWS, FAN_DIMS, SYSTEM_ROWS } from './wire-colors-page';
import type { FanDims } from './wire-fan';
import { NM_CABLES } from './verified/nm-cable-southwire';
import { PHASE_OWNERS } from './verified/phase-color-owners';

/** A cell: text, a conductor size with the wire drawn beside it at the table's scale, a figure marked as the answer, pieces of
 *  wire in their insulation (or of cable in its jacket) before the words, several figures (v holds each as the page prints
 *  it), null for no value, or '' for a place the table doesn't use. */
export type PictureCell =
  | string
  | { t: string; d: SizeKey; metal?: 'al' }
  | { t: string; mark: true }
  | { t: string; ins: Insulation[]; jacket?: true }
  | { t: string; v: string[] }
  | null;

export interface PictureColumn {
  /** "\n" breaks the heading into two lines. */
  label: string;
  /** Share of the table's width; 1 when left out. */
  w?: number;
  /** Columns with the same group share a heading over them. */
  group?: string;
  /** Text columns (box names, uses) are set in Archivo and left-aligned. */
  words?: boolean;
  /** Figures set bold in Archivo and left-aligned, as the lists of numbers on a page are. */
  strong?: boolean;
  /** A further column of names, set like the first: the aluminum sizes beside the copper ones. */
  names?: boolean;
  /** The picture's own words for a row, which the page puts differently: pictureValues leaves them out. */
  own?: boolean;
}

export interface PictureTable {
  title?: string;
  /** The largest type size, px, for a table of words whose rows would take more. */
  maxPx?: number;
  columns: PictureColumn[];
  rows: PictureCell[][];
  /** Headings inside the table, each over the row with this index. */
  groups?: { at: number; title: string }[];
  /** Scale of the conductors drawn in the cells, pixels per inch of diameter. */
  pxPerIn?: number;
}

export interface PictureDisc {
  size: SizeKey;
  metal: 'cu' | 'al';
  label: string;
  note?: string;
}

export type PictureArt =
  | { kind: 'spiral' }
  /** Two conductors side by side, or a row of them on one line, all to one scale. */
  | { kind: 'discs'; discs: PictureDisc[]; caption: string }
  /** A raceway with `wires` equal circles that cover exactly `fillPercent` of it. */
  | { kind: 'raceway'; wires: number; fillPercent: number; caption: string }
  /** A conduit cut across with a pull of wires at rest in it, diameters in inches, to scale. */
  | { kind: 'pull'; inside: number; wires: PulledWires[]; caption: string }
  | { kind: 'bars'; title: string; rows: { label: string; value: number; text: string }[] }
  | { kind: 'table'; table: PictureTable }
  /** Resistance by gauge on a logarithmic scale. */
  | { kind: 'gauge-line'; points: { label: string; value: number }[]; caption: string }
  | { kind: 'formulas'; items: { name: string; top: string; bottom: string }[]; example: string }
  /** A cable's cross section: insulated conductors and a bare ground, the metal to scale. */
  | { kind: 'cable'; insulated: SizeKey[]; bare: SizeKey; caption: string }
  /** Things buried under one ground line, each at its depth, to scale. */
  | { kind: 'depths'; items: { name: [string, string]; inches: number; pipe: 'cable' | 'plastic' | 'steel' }[]; caption: string }
  /** The wires of the color guide led out of a conduit, each named, with their jobs under them. */
  | { kind: 'fan'; dims: FanDims; wires: { name: string; ins: Insulation }[]; jobs: { name: string; n: number }[]; caption: string }
  /** Bundles of hanging wires, one per voltage system. */
  | { kind: 'bundles'; dims: FanDims; bundles: { name: string; wires: { label: string; ins: Insulation }[] }[]; caption: string }
  /** The practice test's panel: a topic on every breaker, one of them tripped, words on the main breaker. */
  | { kind: 'panel'; breakers: string[]; tripped: number; main: string; caption: string }
  /** NM cables with their jackets cut back, inches, to scale. */
  | { kind: 'jackets'; cables: { name: string; jacket: Insulation; widthIn: number; wireIn: number; copperIn: number; groundIn: number; wires: Insulation[] }[]; caption: string };

/** Wires of one kind in a cut conduit: how many, across the insulation and across the copper, in. */
export interface PulledWires {
  n: number;
  od: number;
  cu: number;
}

interface DrawnWire {
  size: SizeKey;
  metal: 'cu' | 'al';
  ground?: boolean;
}

/** A drawing without a word on it, for a page's sharing tags and structured data: Google asks for an image that stands
 *  for the page and carries no text. */
export interface PictureDrawing {
  art:
    | { kind: 'spiral' }
    | { kind: 'wires'; wires: DrawnWire[] }
    | { kind: 'raceway'; wires: number; fillPercent: number }
    | { kind: 'pull'; inside: number; wires: PulledWires[] }
    /** The conduit through every place of the burial guide, cover in inches from the house outward. */
    | { kind: 'run'; places: { place: RunPlace; inches: number }[] }
    /** The dressed wires of the color guide. */
    | { kind: 'fan'; dims: FanDims; wires: { ins: Insulation }[] }
    /** The practice test's panel, nothing written on it. */
    | { kind: 'panel'; breakers: number; tripped: number };
  alt: string;
}

export interface ChartPicture {
  /** The file's name: public/charts/<id>.png. */
  id: string;
  /** The page it stands on. */
  route: string;
  title: string[];
  sub: string;
  art: PictureArt;
  tables: PictureTable[];
  /** Sentences under the tables. */
  notes: string[];
  /** Registry domains, printed as the picture's source line and under it on the page. */
  domains: string[];
  /** The source line in the picture's own words, where every row of its table names its section. */
  source?: string;
  /** What the picture shows, for screen readers and image search. */
  alt: string;
  /** The name in the page's caption: "The <name> as one picture". */
  name: string;
  /** The wires of the page's drawing, where they are not the panel's own. */
  wires?: DrawnWire[];
}

const NBSP = ' ';

/** "14", "1/0", "250": a size without its unit, for columns whose heading or note names it. */
const bare = (key: SizeKey): string => key;
/** "14 AWG", "250 kcmil". */
const full = (key: SizeKey): string => `${key}${NBSP}${isKcmil(key) ? 'kcmil' : 'AWG'}`;
const amps = (v: number | null): string | null => (v === null ? null : String(v));
const wire = (key: SizeKey, metal?: 'al'): PictureCell => ({ t: bare(key), d: key, ...(metal ? { metal } : {}) });

const SIZES_NOTE = 'Sizes in AWG; 250 and up in kcmil.';

/** 240.4(D): the copper sizes and the breaker each stops at, as one sentence. */
const SMALL_COPPER = (() => {
  const rows = ROWS_240_4_D.filter((r) => r.material === 'Cu' && r.conditions === null).sort((a, b) => a.max_ocpd_a - b.max_ocpd_a);
  if (rows.length !== 3) throw new Error('chart pictures: 240.4(D) no longer lists three copper sizes');
  const list = (items: (string | number)[]) => `${items[0]}, ${items[1]} and ${items[2]}`;
  return `On most circuits ${list(rows.map((r) => r.size))}${NBSP}AWG copper stops at a ${list(rows.map((r) => r.max_ocpd_a))}${NBSP}A breaker, 240.4(D).`;
})();

const CONDITIONS = `For up to three current-carrying conductors together at ${TABLE_AMBIENT.c}${NBSP}°C (${TABLE_AMBIENT.f}${NBSP}°F).`;

// ── AWG wire size chart ──────────────────────────────────────────────────────────────────────────────────────────

/** The gauges of the picture: every size from 4/0 to 4, then the even ones, which building wire and cord come in. */
export const AWG_PICTURE_SIZES: SizeKey[] = AWG_TABLE.map((r) => sizeKeyFromAwgName(r.awg)).filter((k) => {
  const n = Number(k);
  return k.includes('/') || n <= 4 || (n <= 30 && n % 2 === 0);
});

function awgRowOf(key: SizeKey) {
  const row = AWG_TABLE.find((r) => sizeKeyFromAwgName(r.awg) === key);
  if (!row) throw new Error(`chart pictures: no AWG row for ${key}`);
  return row;
}

const AWG_CHART: ChartPicture = {
  id: 'awg-wire-size-chart',
  route: '/guides/awg-wire-size-chart',
  title: ['AWG', 'Wire Size', 'Chart'],
  sub: 'Solid copper wire from 4/0 to 30 AWG: diameter, area, amps and resistance',
  art: { kind: 'spiral' },
  tables: [
    {
      columns: [
        { label: 'AWG', w: 0.75 },
        { label: 'in', group: 'Diameter', w: 1.1 },
        { label: 'mm', group: 'Diameter', w: 1.1 },
        { label: 'Area,\nmm²', w: 1.15 },
        { label: '60 °C', group: 'Copper ampacity, A', w: 0.8 },
        { label: '75 °C', group: 'Copper ampacity, A', w: 0.8 },
        { label: '90 °C', group: 'Copper ampacity, A', w: 0.8 },
        { label: 'Ω per 1,000 ft,\n20 °C', w: 1.35 },
      ],
      rows: AWG_PICTURE_SIZES.map((key) => {
        const r = awgRowOf(key);
        return [
          key,
          formatFixed(r.diameter_in, 4),
          formatFixed(r.diameter_mm, 3),
          formatUpTo(r.area_mm2, 5),
          amps(table31016(key, 'cu_60')),
          amps(table31016(key, 'cu_75')),
          amps(table31016(key, 'cu_90')),
          formatUpTo(r.r20_cu_ohm_per_1000ft, 5),
        ];
      }),
    },
  ],
  notes: [SMALL_COPPER],
  domains: ['awg-geometry', 'nec-310-16', 'nec-240-4-d'],
  alt: 'AWG wire size chart from 4/0 to 30 AWG with diameter in inches and millimeters, area, copper ampacity at 60, 75 and 90 °C and resistance per 1,000 ft, beside copper wire ends drawn to scale',
  name: 'AWG wire size chart',
};

// ── Table 310.16 ─────────────────────────────────────────────────────────────────────────────────────────────────

const AMPACITY_FROM = TABLE_310_16_ROWS.findIndex((r) => r.size === '14');
const AMPACITY_TO = TABLE_310_16_ROWS.findIndex((r) => r.size === '1000');

/** The first size of a metal whose 75 °C ampacity reaches a rating, with that ampacity. */
function firstAt75(ratingA: number, material: Material): { size: SizeKey; amps: number } {
  for (const row of TABLE_310_16_ROWS) {
    const a = row[columnKey(material, 75)];
    if (a !== null && a >= ratingA) return { size: row.size, amps: a };
  }
  throw new Error(`chart pictures: nothing carries ${ratingA} A at 75 °C`);
}
const CU_200 = firstAt75(200, 'Cu');
const AL_200 = firstAt75(200, 'Al');

const AMPACITY_CHART: ChartPicture = {
  id: 'wire-ampacity-chart-nec-table-310-16',
  route: '/guides/nec-table-310-16',
  title: ['Wire', 'Ampacity', 'Chart'],
  sub: 'Amps by wire size, copper and aluminum: NEC 2023, Table 310.16',
  art: {
    kind: 'discs',
    discs: [
      { size: CU_200.size, metal: 'cu', label: full(CU_200.size), note: `copper, ${CU_200.amps} A` },
      { size: AL_200.size, metal: 'al', label: full(AL_200.size), note: `aluminum, ${AL_200.amps} A` },
    ],
    caption: 'Aluminum needs a bigger wire for the same amps. Both at 75 °C, drawn to one scale.',
  },
  tables: [
    {
      columns: [
        { label: 'Size' },
        { label: '60 °C', group: 'Copper' },
        { label: '75 °C', group: 'Copper' },
        { label: '90 °C', group: 'Copper' },
        { label: '60 °C', group: 'Aluminum or copper-clad' },
        { label: '75 °C', group: 'Aluminum or copper-clad' },
        { label: '90 °C', group: 'Aluminum or copper-clad' },
      ],
      rows: TABLE_310_16_ROWS.slice(AMPACITY_FROM, AMPACITY_TO + 1).map((r) => [
        bare(r.size),
        amps(r.cu_60),
        amps(r.cu_75),
        amps(r.cu_90),
        amps(r.al_60),
        amps(r.al_75),
        amps(r.al_90),
      ]),
    },
  ],
  notes: [`Amps per conductor. ${CONDITIONS}`, `${SMALL_COPPER} ${SIZES_NOTE}`],
  domains: ['nec-310-16', 'nec-240-4-d'],
  alt: 'Wire ampacity chart: NEC 2023 Table 310.16 amps for copper and aluminum wire from 14 AWG to 1000 kcmil in the 60, 75 and 90 °C columns, beside a copper and an aluminum wire for 200 A drawn to scale',
  name: 'wire ampacity chart',
};

// ── Wire size by breaker ─────────────────────────────────────────────────────────────────────────────────────────

function ratingRow(material: Material, ratingA: number) {
  const row = RATING_ROWS[material].find((r) => r.ratingA === ratingA);
  if (!row) throw new Error(`chart pictures: no row for ${ratingA} A`);
  return row;
}
/** The breakers of the drawing, their copper at 60 °C. */
const LINE_UP = [15, 20, 30, 50, 100];

const BREAKER_CHART: ChartPicture = {
  id: 'breaker-wire-size-chart',
  route: '/calculators/wire-size-calculator',
  title: ['Breaker', 'Wire Size', 'Chart'],
  sub: 'Wire that carries each breaker’s full rating, 15 to 400 A, NEC 2023',
  art: {
    kind: 'discs',
    discs: LINE_UP.map((a) => ({ size: ratingRow('Cu', a).c60.size, metal: 'cu' as const, label: `${a}${NBSP}A`, note: bare(ratingRow('Cu', a).c60.size) })),
    caption: 'Copper in NM cable for five breakers: AWG, drawn to one scale',
  },
  tables: [
    {
      columns: [
        { label: 'Breaker', w: 1.1 },
        { label: '60 °C', group: 'Copper' },
        { label: '75 °C', group: 'Copper' },
        { label: '60 °C', group: 'Aluminum' },
        { label: '75 °C', group: 'Aluminum' },
        { label: 'Copper', group: 'Ground wire' },
        { label: 'Aluminum', group: 'Ground wire' },
      ],
      rows: RATING_ROWS.Cu.map((r, i) => {
        const al = RATING_ROWS.Al[i];
        if (al.ratingA !== r.ratingA) throw new Error('chart pictures: the copper and aluminum ratings differ');
        return [`${r.ratingA}${NBSP}A`, bare(r.c60.size), bare(r.c75.size), bare(al.c60.size), bare(al.c75.size), bare(r.egc), bare(al.egc)];
      }),
    },
  ],
  notes: ['60 °C: NM and UF cable, and terminals rated 60 °C. 75 °C: single conductors with every terminal listed for 75 °C.', SIZES_NOTE],
  domains: ['nec-310-16', 'nec-240-4-d', 'nec-250-grounding'],
  alt: 'Breaker wire size chart: the copper and aluminum wire that carries the full rating of each breaker from 15 to 400 A at 60 and 75 °C under the 2023 NEC, with the ground wire, beside copper wires for five breakers drawn to scale',
  name: 'breaker wire size chart',
};

// ── Ground wires ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Copper from the table for five ratings: the page's drawing. */
const GROUND_DRAWN = [20, 100, 400, 1000, 2000].map((a) => {
  const row = TABLE_250_122_ROWS.find((r) => r.rowA === a);
  if (!row) throw new Error(`chart pictures: Table 250.122 has no ${a} A row`);
  return row.cu;
});

const GROUND_CHART: ChartPicture = {
  id: 'ground-wire-size-chart-nec-table-250-122',
  route: '/calculators/ground-wire-calculator',
  title: ['Ground', 'Wire Size', 'Chart'],
  sub: 'Equipment ground by breaker, and the grounding electrode conductor by service wire',
  art: {
    kind: 'table',
    table: {
      title: 'Grounding electrode conductor, Table 250.66',
      columns: [
        { label: 'Copper', group: 'Service wire', words: true, w: 1.62 },
        { label: 'Aluminum', group: 'Service wire', words: true, w: 1.62 },
        { label: 'Cu', group: 'Electrode', w: 0.55 },
        { label: 'Al', group: 'Electrode', w: 0.55 },
      ],
      rows: TABLE_250_66_ROWS.map((r) => [r.service_cu, r.service_al_cca, bare(r.gec_cu), bare(r.gec_al_cca)]),
    },
  },
  tables: [
    {
      title: 'Equipment grounding conductor, Table 250.122',
      columns: [{ label: 'Breaker or fuse up to', w: 1.2 }, { label: 'Copper' }, { label: 'Aluminum or copper-clad' }],
      rows: TABLE_250_122_ROWS.map((r) => [`${formatFixed(r.rowA, 0)}${NBSP}A`, wire(r.cu), wire(r.alCca, 'al')]),
      pxPerIn: 36,
    },
  ],
  notes: ['A breaker between two rows takes the next row down the chart. Circuit wires made larger for distance need a larger ground too, 250.122(B).', SIZES_NOTE],
  domains: ['nec-250-grounding'],
  alt: 'Ground wire size chart: NEC Table 250.122 copper and aluminum equipment grounding conductors for breakers from 15 to 6,000 A, with the Table 250.66 grounding electrode conductor sizes by service wire',
  name: 'ground wire size chart',
  wires: GROUND_DRAWN.map((size) => ({ size, metal: 'cu' })),
};

// ── Conduit fill ─────────────────────────────────────────────────────────────────────────────────────────────────

const RACEWAY_WIRES = PICTURE_TABLES[0].rows.find((r) => r.size === '12')?.counts[0] as number;

const CONDUIT_CHART: ChartPicture = {
  id: 'conduit-fill-chart',
  route: '/guides/conduit-fill-chart',
  title: ['Conduit', 'Fill Chart'],
  sub: 'How many THHN wires fit in EMT and in PVC conduit, NEC 2023 Annex C',
  art: {
    kind: 'raceway',
    wires: RACEWAY_WIRES,
    fillPercent: FILL_PERCENT.overTwo,
    caption: `More than two wires may fill ${FILL_PERCENT.overTwo} % of the conduit, as these do`,
  },
  tables: PICTURE_TABLES.map((q) => ({
    title: q.raceway.id === 'emt' ? 'EMT' : 'PVC, Schedule 40',
    columns: [{ label: 'AWG' }, ...STATIC_TRADES.map((t) => ({ label: t, group: 'Trade size' }))],
    rows: q.rows.map((r) => [r.size, ...r.counts.map(String)]),
  })),
  notes: ['Counts are for wires all of one size, a ground wire of that size included.'],
  domains: ['nec-ch9-fill'],
  alt: 'Conduit fill chart: how many THHN wires from 14 AWG to 4/0 fit in EMT and in Schedule 40 PVC conduit from 1/2 to 2 inch, from NEC 2023 Annex C, beside a conduit filled to 40 %',
  name: 'conduit fill chart',
};

const PULL_AT = MIX.r.smallest;
const PULL_INSIDE = insideDiameter('emt', MIX.trade);
if (!PULL_AT || PULL_INSIDE === null) throw new Error('chart pictures: no conduit for the pull on the size chart');
const PULLED: PulledWires[] = MIX.r.rooms.map((x) => ({ n: x.n, od: x.od, cu: x.metal ?? 0 }));

const CONDUIT_SIZE_CHART: ChartPicture = {
  id: 'conduit-size-chart',
  route: '/calculators/conduit-fill-calculator',
  title: ['Conduit', 'Size Chart'],
  sub: `The smallest conduit for ${SIZE_COUNTS[0]} to ${SIZE_COUNTS[SIZE_COUNTS.length - 1]} THHN wires of one size, NEC 2023`,
  art: {
    kind: 'pull',
    inside: PULL_INSIDE,
    wires: PULLED,
    caption: `Three ${MIX.wire.size}${NBSP}AWG wires and an ${MIX.ground.size}${NBSP}AWG ground in a trade size ${MIX.trade} EMT, to scale`,
  },
  tables: SIZE_CHART.map((c) => ({
    title: c.raceway.id === 'emt' ? 'EMT' : 'PVC, Schedule 40',
    columns: [{ label: 'AWG' }, ...SIZE_COUNTS.map((n) => ({ label: String(n), group: 'Number of wires' }))],
    rows: c.rows.map((r) => [r.size, ...r.trades]),
  })),
  notes: ['A ground wire of the same size is one of the wires. With a smaller one the pull takes less room, and sometimes a smaller conduit.'],
  domains: ['nec-ch9-fill'],
  alt: 'Conduit size chart: the smallest trade size of EMT and of Schedule 40 PVC conduit for 2 to 8 THHN wires from 14 AWG to 4/0, from NEC 2023 Annex C, beside a conduit with three 3 AWG wires and a ground',
  name: 'conduit size chart',
};

// ── Burial depth ─────────────────────────────────────────────────────────────────────────────────────────────────

const lawn = (method: 'direct' | 'nonmetallic' | 'rmc', circuit: 'any' | 'gfci' | 'low-voltage' = 'any') => runCover(method, circuit, 'general').cover.inches;
/** Table 300.5(A)'s places on the picture; the page words them for a list, these for a narrow column. */
const COVER_NAMES: Record<string, string> = {
  general: 'Lawn or other open ground',
  'trench-concrete': `Trench under 2${NBSP}in of concrete`,
  building: 'Under a building, in conduit',
  slab: `Under a 4${NBSP}in outdoor slab, no vehicles`,
  street: 'Street, road, alley, driveway, parking lot',
  'dwelling-driveway': 'Driveway of a one- or two-family home',
  runway: 'Airport runway',
};
const UNDER_SLAB = COVER_TABLE.find((r) => r.where === 'slab')?.cells.find((c) => c.what === 'gfci')?.c.inRaceway?.inches;
if (UNDER_SLAB === undefined) throw new Error('chart pictures: no conduit depth for a small circuit under a slab');

const BURIAL_CHART: ChartPicture = {
  id: 'burial-depth-chart',
  route: '/guides/conduit-burial-depth',
  title: ['Burial', 'Depth Chart'],
  sub: 'How deep to bury conduit and cable, NEC 2023 Table 300.5(A)',
  art: {
    kind: 'depths',
    items: [
      { name: ['Cable', 'no conduit'], inches: lawn('direct'), pipe: 'cable' },
      { name: ['PVC', 'or EMT'], inches: lawn('nonmetallic'), pipe: 'plastic' },
      { name: ['GFCI', `20${NBSP}A, 120${NBSP}V`], inches: lawn('direct', 'gfci'), pipe: 'cable' },
      { name: ['Rigid', 'or IMC'], inches: lawn('rmc'), pipe: 'steel' },
      { name: ['Lights', `30${NBSP}V`], inches: lawn('direct', 'low-voltage'), pipe: 'cable' },
    ],
    caption: 'Least cover under a lawn, to scale',
  },
  tables: [
    {
      title: 'Minimum cover, inches',
      columns: [
        { label: 'Where it runs', words: true, w: 2.5, own: true },
        { label: 'Cable, no\nconduit' },
        { label: 'Rigid\nor IMC' },
        { label: 'PVC\nor EMT' },
        { label: `GFCI,\n20${NBSP}A, 120${NBSP}V`, w: 1.15 },
        { label: `Lights,\n30${NBSP}V` },
      ],
      rows: COVER_TABLE.map((r) => [COVER_NAMES[r.where], ...r.cells.map(({ c }) => String(c.cover.inches))]),
    },
  ],
  notes: [
    'Cover runs from the top of the conduit or cable to the top of the finished surface. Where two columns fit a run, the lesser depth counts (Note 4).',
    `The two columns at the right are for home circuits with GFCI protection and for landscape lighting and irrigation; in conduit both need ${UNDER_SLAB}${NBSP}in under a slab.`,
  ],
  domains: ['nec-300-5-burial'],
  alt: 'Burial depth chart: minimum cover in inches for direct-buried cable, rigid metal conduit, PVC and EMT, GFCI home circuits and low-voltage lights under lawns, driveways, streets and slabs, from NEC 2023 Table 300.5(A)',
  name: 'burial depth chart',
};

// ── Box fill ─────────────────────────────────────────────────────────────────────────────────────────────────────

const BOX_KIND: Record<MetalBox['kind'], string> = {
  device: 'device',
  square: 'square',
  'round/octagonal': 'round',
  'masonry box/gang': 'masonry',
  'FS/FD box': 'FS/FD',
};
/** The boxes of the picture: every device, square and round box of Table 314.16(A). */
const PICTURE_BOXES = (['device', 'square', 'round/octagonal', 'masonry box/gang'] as const).flatMap((kind) => METAL_BOXES.filter((b) => b.kind === kind));
const BOX_COLUMNS = ['18', '16', '14', '12', '10', '8', '6'] as const;

const BOX_CHART: ChartPicture = {
  id: 'box-fill-chart-nec-314-16',
  route: '/calculators/box-fill-calculator',
  title: ['Box Fill', 'Chart'],
  sub: 'How many wires fit in each metal box, NEC 2023, Table 314.16(A)',
  art: {
    kind: 'bars',
    title: 'Space one wire takes, in³',
    rows: VOLUME_ROWS.map((r) => ({ label: full(r.size), value: r.in3, text: formatFixed(r.in3, 2) })),
  },
  tables: [
    {
      columns: [
        { label: 'Box, inches', words: true, w: 1.75 },
        { label: 'Type', words: true, w: 1.25 },
        { label: 'in³', w: 0.9 },
        ...BOX_COLUMNS.map((s) => ({ label: s, group: 'Most wires of one size, AWG', w: 0.64 })),
      ],
      rows: PICTURE_BOXES.map((b) => [b.inches, BOX_KIND[b.kind], formatFixed(b.in3, 1), ...BOX_COLUMNS.map((s) => String(b.max[s]))]),
    },
  ],
  notes: ['For a box that holds only these wires. A switch or receptacle takes the space of two of them, internal cable clamps one, and up to four ground wires together one, 314.16(B).'],
  domains: ['nec-314-16-box-fill'],
  alt: 'Box fill chart: NEC 2023 Table 314.16(A) metal box volumes and the most 18 to 6 AWG wires each device, square, round and masonry box may hold, with the volume one wire of each size takes',
  name: 'box fill chart',
};

// ── Motors ───────────────────────────────────────────────────────────────────────────────────────────────────────

const flcCell = (v: number | null | undefined): string | null => (v === null || v === undefined ? null : formatUpTo(v, 1));
/** "1-1/2" and "7-1/2" as the page prints them: "1 1/2". */
const hpText = (hp: string): string => hp.replace('-', NBSP);
const ONE_PHASE = flcTable('430.248');
const THREE_PHASE = flcTable('430.250');
const ONE_COLUMNS = ['115', '200', '208', '230'];
const THREE_COLUMNS = ['200', '208', '230', '460', '575'];

const MOTOR_CHART: ChartPicture = {
  id: 'motor-full-load-amps-chart',
  route: '/calculators/horsepower-to-amps-calculator',
  title: ['Motor Full-', 'Load Amps'],
  sub: 'Horsepower to amps, NEC 2023, Tables 430.248 and 430.250',
  art: {
    kind: 'table',
    table: {
      title: 'Single-phase motors',
      columns: [{ label: 'hp' }, ...ONE_COLUMNS.map((c) => ({ label: `${c} V` }))],
      rows: ONE_PHASE.rows.map((r) => [hpText(r.hp), ...ONE_COLUMNS.map((c) => flcCell(r.amps[c]))]),
    },
  },
  tables: [
    {
      title: 'Three-phase induction motors',
      columns: [{ label: 'hp' }, ...THREE_COLUMNS.map((c) => ({ label: `${c} V` }))],
      rows: THREE_PHASE.rows.map((r) => [hpText(r.hp), ...THREE_COLUMNS.map((c) => flcCell(r.amps[c]))]),
    },
  ],
  notes: ['The NEC sizes a motor’s wire and short-circuit protection from these amps, not from the nameplate, 430.6(A).'],
  domains: ['nec-430-flc'],
  alt: 'Motor full-load amps chart: NEC 2023 Table 430.248 single-phase currents for 1/6 to 10 hp at 115 to 230 V and Table 430.250 three-phase currents for 1/2 to 500 hp at 200 to 575 V',
  name: 'motor full-load amps chart',
};

// ── Services ─────────────────────────────────────────────────────────────────────────────────────────────────────

const SERVICE_200 = serviceLookup(200);
if (!SERVICE_200) throw new Error('chart pictures: Table 310.12 has no 200 A row');

const SERVICE_CHART: ChartPicture = {
  id: 'service-wire-size-chart-nec-table-310-12',
  route: '/calculators/service-entrance-calculator',
  title: ['Service', 'Wire Size', 'Chart'],
  sub: 'Dwelling services and main feeders from 100 to 400 A, NEC 2023, Table 310.12',
  art: {
    kind: 'discs',
    discs: [
      { size: SERVICE_200.cu, metal: 'cu', label: full(SERVICE_200.cu), note: 'copper' },
      { size: SERVICE_200.alCca, metal: 'al', label: full(SERVICE_200.alCca), note: 'aluminum' },
    ],
    caption: 'The two wires for a 200 A dwelling service, drawn to one scale',
  },
  tables: [
    {
      columns: [
        { label: 'Service' },
        { label: 'Wire', group: 'Copper' },
        { label: 'Conduit', group: 'Copper' },
        { label: 'Wire', group: 'Aluminum' },
        { label: 'Conduit', group: 'Aluminum' },
        { label: 'Electrode,\ncopper' },
      ],
      rows: SERVICE_CONDUIT_ROWS.map((r) => [
        `${r.service.ratingA}${NBSP}A`,
        wire(r.service.cu),
        commonTrade(r.cu).trade,
        wire(r.service.alCca, 'al'),
        commonTrade(r.al).trade,
        bare(r.service.gecForCuService.cu),
      ]),
      pxPerIn: 62,
    },
  ],
  notes: [
    'Conduit: the trade size that holds three THWN-2 copper or compact XHHW-2 aluminum wires in EMT, RMC and Schedule 40 PVC. Your utility may ask for more.',
    `Electrode: the copper grounding electrode conductor, Table 250.66. ${SIZES_NOTE}`,
  ],
  domains: ['nec-310-12', 'nec-250-grounding', 'nec-ch9-fill'],
  alt: 'Service wire size chart: copper and aluminum wire, conduit and grounding electrode conductor for dwelling services from 100 to 400 A, NEC 2023 Table 310.12, beside the 2/0 copper and 4/0 aluminum wires of a 200 A service drawn to scale',
  name: 'service wire size chart',
};

// ── SER cable ────────────────────────────────────────────────────────────────────────────────────────────────────

const SER_DRAWN = SER_CABLES.find((c) => c.name === '2-2-2-4');
if (!SER_DRAWN) throw new Error('chart pictures: 2-2-2-4 SER is gone');

const SER_CHART: ChartPicture = {
  id: 'ser-cable-size-chart',
  route: '/calculators/service-entrance-calculator',
  title: ['SER Cable', 'Size Chart'],
  sub: 'Aluminum SER cable by its numbers: amps, subpanel breaker and dwelling service',
  art: { kind: 'cable', insulated: [SER_DRAWN.size, SER_DRAWN.size, SER_DRAWN.size], bare: SER_DRAWN.ground, caption: `${SER_DRAWN.name} SER: three insulated ${full(SER_DRAWN.size)} wires and a bare ${full(SER_DRAWN.ground)} ground, the metal to scale` },
  tables: [
    {
      columns: [
        { label: 'SER cable', w: 2.3 },
        { label: '60 °C', group: 'Ampacity, A', w: 0.8 },
        { label: '75 °C', group: 'Ampacity, A', w: 0.8 },
        { label: 'Subpanel\nbreaker', w: 1.05 },
        { label: 'Whole\ndwelling', w: 1.05 },
      ],
      rows: SER_CABLES.map((c) => [c.name, String(c.a60), String(c.a75), `${c.breakerA}${NBSP}A`, c.serviceA === null ? null : `${c.serviceA}${NBSP}A`]),
    },
  ],
  notes: ['Subpanel breaker: the largest for the 75 °C ampacity, every terminal listed for 75 °C and the calculated load within that ampacity. Whole dwelling: a service or main feeder, Table 310.12.'],
  domains: ['mfr-southwire-ser', 'nec-310-16', 'nec-310-12'],
  alt: 'SER cable size chart: aluminum SER cables from 8-8-8-8 to 250-250-250-3/0 with their ampacity at 60 and 75 °C, the largest subpanel breaker and the dwelling service each may feed',
  name: 'SER cable size chart',
};

// ── Resistance ───────────────────────────────────────────────────────────────────────────────────────────────────

function conductorOf(key: SizeKey) {
  const c = conductor(key);
  if (!c) throw new Error(`chart pictures: no conductor data for ${key}`);
  return c;
}

const RESISTANCE_CHART: ChartPicture = {
  id: 'wire-resistance-chart',
  route: '/calculators/wire-resistance-calculator',
  title: ['Wire', 'Resistance', 'Chart'],
  sub: 'Ohms per 1,000 ft of copper and aluminum wire, 4/0 to 30 AWG',
  art: {
    kind: 'gauge-line',
    points: AWG_TABLE.filter((r) => r.awg.startsWith('0') || Number(r.awg) <= 30).map((r) => ({ label: sizeKeyFromAwgName(r.awg), value: r.r20_cu_ohm_per_1000ft })),
    caption: 'Copper at 20 °C. Every three gauge steps double the ohms.',
  },
  tables: [
    {
      columns: [
        { label: 'AWG' },
        { label: '20 °C', group: 'Copper, Ω per 1,000 ft' },
        { label: '75 °C', group: 'Copper, Ω per 1,000 ft' },
        { label: '20 °C', group: 'Aluminum, Ω per 1,000 ft' },
        { label: '75 °C', group: 'Aluminum, Ω per 1,000 ft' },
      ],
      rows: AWG_PICTURE_SIZES.map((key) => {
        const at = (material: Material, tempC: number): string | null => {
          const v = resistanceAt(key, material, tempC);
          return v === null ? null : formatSignificant(v, resistanceSig(key, material));
        };
        // NIST's own value as awg.json writes it; the others at the figures their source carries, as on the page
        return [key, formatUpTo(awgRowOf(key).r20_cu_ohm_per_1000ft, 5), at('Cu', 75), at('Al', 20), at('Al', 75)];
      }),
    },
  ],
  notes: ['Solid wire. Divide by ten for 100 ft. A circuit runs out and back, so count its length twice.'],
  domains: ['awg-geometry', 'conductor-resistance-20c'],
  alt: 'Wire resistance chart in ohms per 1,000 ft for copper wire from 4/0 to 30 AWG and aluminum wire from 4/0 to 12 AWG at 20 and 75 °C, with a line chart of copper resistance by gauge',
  name: 'wire resistance chart',
  wires: (['4/0', '1/0', '3', '6', '9', '12'] as SizeKey[]).map((size) => ({ size, metal: 'cu' })), // every third gauge: half the copper, twice the ohms
};

// ── kVA and kW to amps ───────────────────────────────────────────────────────────────────────────────────────────

/** The kVA page's rows and columns (the page reads them from here). */
export const KVA_ROWS = [5, 10, 15, 25, 30, 37.5, 45, 50, 75, 100, 112.5, 125, 150, 200, 225, 300, 500, 750, 1000, 1500, 2000, 2500];
export const KVA_COLUMNS = [
  { key: '240-1', phases: 1 as const, volts: 240 },
  { key: '208-3', phases: 3 as const, volts: 208 },
  { key: '240-3', phases: 3 as const, volts: 240 },
  { key: '480-3', phases: 3 as const, volts: 480 },
  { key: '600-3', phases: 3 as const, volts: 600 },
];
const phaseName = (phases: 1 | 3) => (phases === 1 ? 'Single-phase' : 'Three-phase');
const KVA_EXAMPLE = { kva: 75, volts: 480, amps: ampsOf(75, 480, 3) };

const KVA_CHART: ChartPicture = {
  id: 'kva-to-amps-chart',
  route: '/calculators/kva-to-amps-calculator',
  title: ['kVA to', 'Amps Chart'],
  sub: 'Transformer and generator ratings from 5 to 2,500 kVA in amps',
  art: {
    kind: 'formulas',
    items: [
      { name: 'Single-phase', top: 'kVA × 1,000', bottom: 'V' },
      { name: 'Three-phase', top: 'kVA × 1,000', bottom: '√3 × V' },
    ],
    example: `${KVA_EXAMPLE.kva} kVA at ${KVA_EXAMPLE.volts} V three-phase is ${formatSignificant(KVA_EXAMPLE.amps, TP_SIG)} A`,
  },
  tables: [
    {
      columns: [{ label: 'kVA' }, ...KVA_COLUMNS.map((c) => ({ label: `${c.volts} V`, group: phaseName(c.phases) }))],
      rows: KVA_ROWS.map((kva) => [formatUpTo(kva, 1), ...KVA_COLUMNS.map((c) => formatSignificant(ampsOf(kva, c.volts, c.phases), TP_SIG))]),
    },
  ],
  notes: ['Amps in each line at the full rating. The power factor doesn’t enter: kVA is already volts times amps.'],
  domains: ['mit-polyphase-networks', 'eia-power-glossary'],
  alt: 'kVA to amps chart: full-load amps for 5 to 2,500 kVA at 240 V single-phase and at 208, 240, 480 and 600 V three-phase, with the two formulas',
  name: 'kVA to amps chart',
};

/** The kW page's chart rows and columns (the page reads them from here). */
export const KW_ROWS = [1, 1.5, 2, 3, 4.5, 5, 6, 7.2, 7.5, 9.6, 10, 11.5, 12, 15, 18, 20, 22, 25, 30, 40, 50, 75, 100];
export const KW_COLUMNS: { phases: 1 | 3; volts: number }[] = [
  { phases: 1, volts: 120 },
  { phases: 1, volts: 208 },
  { phases: 1, volts: 240 },
  { phases: 3, volts: 208 },
  { phases: 3, volts: 480 },
];
const KW_EXAMPLE = { kw: 7.2, volts: 240, amps: ampsOf(7.2, 240, 1) };

const KW_CHART: ChartPicture = {
  id: 'kw-to-amps-chart',
  route: '/calculators/kilowatts-to-amps-calculator',
  title: ['kW to', 'Amps Chart'],
  sub: 'Kilowatts from 1 to 100 in amps, by voltage, at power factor 1',
  art: {
    kind: 'formulas',
    items: [
      { name: 'Single-phase', top: 'kW × 1,000', bottom: 'V × PF' },
      { name: 'Three-phase', top: 'kW × 1,000', bottom: '√3 × V × PF' },
    ],
    example: `${KW_EXAMPLE.kw} kW at ${KW_EXAMPLE.volts} V single-phase is ${formatFixed(KW_EXAMPLE.amps, 1)} A`,
  },
  tables: [
    {
      columns: [{ label: 'kW' }, ...KW_COLUMNS.map((c) => ({ label: `${c.volts} V`, group: phaseName(c.phases) }))],
      rows: KW_ROWS.map((kw) => [formatUpTo(kw, 1), ...KW_COLUMNS.map((c) => formatFixed(ampsOf(kw, c.volts, c.phases), 1))]),
    },
  ],
  notes: ['At a lower power factor, divide the amps by it.'],
  domains: ['mit-polyphase-networks', 'eia-power-glossary'],
  alt: 'kW to amps chart: amps for 1 to 100 kilowatts at 120, 208 and 240 V single-phase and at 208 and 480 V three-phase at power factor 1, with the two formulas',
  name: 'kW to amps chart',
};

// ── 12 V ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The low voltage page's 12 V chart: currents down, one-way feet across (the page reads them from here). */
export const LV_AMPS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50];
export const LV_FEET = [5, 10, 15, 20, 25, 30, 40, 50];
function size12(a: number, lengthFt: number): SizeKey {
  const s = lowVoltageSize({ volts: 12, amps: a, lengthFt, dropPct: VOLTAGE_DROP_NOTE.feederPct, tempC: 75 })?.resultSize;
  if (!s) throw new Error(`chart pictures: no 12 V size for ${a} A over ${lengthFt} ft`);
  return s;
}
const LV_LINE_FT = [5, 10, 20, 30, 40];

const LV_CHART: ChartPicture = {
  id: '12-volt-wire-size-chart',
  route: '/calculators/low-voltage-calculator',
  title: ['12 Volt', 'Wire Size', 'Chart'],
  sub: `Copper wire by amps and distance for a ${VOLTAGE_DROP_NOTE.feederPct} % voltage drop, 12 V DC`,
  art: {
    kind: 'discs',
    discs: LV_LINE_FT.map((d) => ({ size: size12(10, d), metal: 'cu' as const, label: `${d}${NBSP}ft`, note: bare(size12(10, d)) })),
    caption: 'The wire for 10 A grows with the distance: AWG, drawn to one scale',
  },
  tables: [
    {
      columns: [{ label: 'Amps' }, ...LV_FEET.map((f) => ({ label: `${f} ft`, group: 'One-way distance to the load' }))],
      rows: LV_AMPS.map((a) => [`${a}${NBSP}A`, ...LV_FEET.map((f) => bare(size12(a, f)))]),
    },
  ],
  notes: ['Sizes in AWG, for copper at 75 °C; the wire back is counted. Each size also carries the current in the 60 °C column of Table 310.16, and 14 AWG is the smallest it lists.'],
  domains: ['conductor-resistance-20c', 'awg-geometry', 'nec-310-16'],
  alt: '12 volt wire size chart: the AWG copper wire for 1 to 50 A over 5 to 50 ft one way at a 3 % voltage drop, beside the wires for 10 A at five distances drawn to scale',
  name: '12 volt wire size chart',
};

// ── Voltage drop ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The page's two household tables: 120 V and 240 V, 14 AWG to 2/0. */
const VD_TABLES = REACH_TABLES.filter((t) => t.supply.circuit === 'single');
const VD_TARGET = VOLTAGE_DROP_NOTE.feederPct;
const VD_LINE = { supply: supplyOf('s120'), amps: 20, feet: [25, 50, 100, 150, 200] };

function vdSize(ft: number): SizeKey {
  const run = sizeForRun(VD_LINE.supply, 'Cu', VD_LINE.amps, ft, VD_TARGET);
  if (!run) throw new Error(`chart pictures: no size for ${VD_LINE.amps} A over ${ft} ft`);
  return run.input.size;
}

const reachTable = (t: ReachTable): PictureTable => ({
  title: `${t.supply.volts}${NBSP}V, ${t.supply.name}: feet to the load`,
  columns: [{ label: 'AWG', w: 0.72 }, ...t.amps.map((a) => ({ label: `${a}${NBSP}A` }))],
  rows: t.sizes.map((size) => [
    bare(size),
    ...t.amps.map((a) => {
      const ft = chartReach(t.supply, 'Cu', size, a, VD_TARGET);
      return ft === null ? null : formatValue(ft);
    }),
  ]),
});

const VD_CHART: ChartPicture = {
  id: 'voltage-drop-chart',
  route: '/guides/voltage-drop-chart',
  title: ['Voltage', 'Drop', 'Chart'],
  sub: `How far copper wire runs within a ${VD_TARGET} % voltage drop, by wire size and amps`,
  art: {
    kind: 'discs',
    discs: VD_LINE.feet.map((ft) => ({ size: vdSize(ft), metal: 'cu' as const, label: `${ft}${NBSP}ft`, note: bare(vdSize(ft)) })),
    caption: `The wire for ${VD_LINE.amps} A at ${VD_LINE.supply.volts} V grows with the distance: AWG, drawn to one scale`,
  },
  tables: VD_TABLES.map(reachTable),
  notes: [
    'One way, in PVC conduit, at any power factor; the wire back is counted. A dash: the size may not carry the current (Table 310.16 at 75 °C, and 240.4(D)).',
  ],
  domains: ['nec-ch9-t8-t9', 'nec-310-16', 'nec-240-4-d'],
  alt: `Voltage drop chart: how many feet copper wire from 14 AWG to 2/0 runs within ${VD_TARGET} % at 15 to 100 A on 120 V and 240 V, beside the wires for 20 A at five distances drawn to scale`,
  name: 'voltage drop chart',
};

// ── Landscape lighting ───────────────────────────────────────────────────────────────────────────────────────────

const LIGHT_LINE = { watts: 100, feet: [25, 50, 75, 125] };

function lightSize(ft: number): SizeKey {
  const size = lightChartSize(12, LIGHT_LINE.watts, ft, LOWEST_12);
  if (!size) throw new Error(`chart pictures: no size for ${LIGHT_LINE.watts} W over ${ft} ft`);
  return size;
}

const LIGHT_CHART: ChartPicture = {
  id: 'landscape-lighting-wire-size-chart',
  route: '/calculators/landscape-lighting-voltage-drop-calculator',
  title: ['Landscape', 'Lighting', 'Wire Size', 'Chart'],
  sub: 'Copper wire for 12 V lights, by their total watts and the length of the cable',
  art: {
    kind: 'discs',
    discs: LIGHT_LINE.feet.map((ft) => ({ size: lightSize(ft), metal: 'cu' as const, label: `${ft}${NBSP}ft`, note: bare(lightSize(ft)) })),
    caption: `The wire for ${LIGHT_LINE.watts} W grows with the length: AWG, drawn to one scale`,
  },
  tables: [
    {
      columns: [{ label: 'All lights', w: 1.5 }, ...LIGHT_FEET.map((ft) => ({ label: `${ft} ft`, group: 'Cable to the last light' }))],
      rows: LIGHT_WATTS.map((w) => [
        `${w}${NBSP}W`,
        ...LIGHT_FEET.map((ft) => {
          const size = lightChartSize(12, w, ft, LOWEST_12);
          return size ? wire(size) : null;
        }),
      ]),
      pxPerIn: 200,
    },
  ],
  notes: [
    `Sizes in AWG for ${LIGHT_CHART_LIGHTS} evenly spaced lights, the last at ${LOWEST_12} V or more, ${LIGHT_MARGIN_PCT} % under 12 V; the wire back is counted, and each size carries the current.`,
    'A dash: 8 AWG is not enough. Split the lights over two cables, or use 24 V.',
  ],
  domains: ['nec-ch9-t8-t9', 'nec-310-16', 'nec-240-4-d'],
  alt: 'Landscape lighting wire size chart: the AWG copper wire for 25 to 300 W of 12 V lights on 25 to 250 ft of cable, beside the wires for 100 W at four lengths drawn to scale',
  name: 'landscape lighting wire size chart',
};

// ── EV chargers ──────────────────────────────────────────────────────────────────────────────────────────────────

const TWO_COLUMNS = ['60 °C', '75 °C'];
const AMPS_TITLE = 'Amps each size carries, NEC Table 310.16';
const DISTANCE_NOTE = 'A long run may need a larger size for voltage drop.';

/** The copper sizes the chargers use, smallest first. */
const EV_SIZES = TABLE_310_16_SIZES.filter((k) => EV_ROWS.some((r) => r.nm.size === k || r.c75.size === k));

const EV_CHART: ChartPicture = {
  id: 'ev-charger-wire-size-chart',
  route: '/guides/wire-size-for-ev-charger',
  title: ['EV Charger', 'Wire Size', 'Chart'],
  sub: `Breaker and copper wire for 16 to 48 A chargers at ${EV_VOLTS} V, NEC 2023`,
  art: {
    kind: 'discs',
    discs: EV_ROWS.map((r) => ({ size: r.nm.size, metal: 'cu' as const, label: `${r.outputA}${NBSP}A`, note: bare(r.nm.size) })),
    caption: 'Copper in NM cable for each charger output, AWG, drawn to one scale',
  },
  tables: [
    {
      columns: [
        { label: 'Charger' },
        { label: `kW at ${EV_VOLTS} V` },
        { label: 'Breaker' },
        { label: 'NM cable', group: 'Copper wire, AWG' },
        { label: '75 °C terminals', group: 'Copper wire, AWG', w: 1.25 },
        { label: 'Ground', group: 'Copper wire, AWG' },
      ],
      rows: EV_ROWS.map((r) => [`${r.outputA}${NBSP}A`, formatUpTo(r.kw, 3), `${r.breakerA}${NBSP}A`, wire(r.nm.size), wire(r.c75.size), wire(r.egc)]),
      pxPerIn: 240,
    },
    {
      title: 'Amps each copper size carries, NEC Table 310.16',
      columns: [{ label: 'Size' }, ...TWO_COLUMNS.map((label) => ({ label }))],
      rows: EV_SIZES.map((k) => [full(k), amps(table31016(k, 'cu_60')), amps(table31016(k, 'cu_75'))]),
    },
  ],
  notes: ['The breaker is 125 % of the charger’s output (625.41).', DISTANCE_NOTE],
  domains: ['mfr-evse', 'nec-625-ev', 'nec-310-16', 'nec-250-grounding'],
  alt: 'EV charger wire size chart: breaker, copper wire in NM cable and at 75 °C, ground wire and kilowatts for 16, 24, 32, 40 and 48 A chargers at 240 V, beside the wires drawn to scale',
  name: 'EV charger wire size chart',
};

// ── One picture for each amp guide ───────────────────────────────────────────────────────────────────────────────

type Pair = { cu: SizeKey; al: SizeKey };
interface UseRow extends Pair {
  use: string;
}

/** "250 kcmil" is wider than "1/0 AWG": where a kcmil size appears, the words give the figures more room. */
const pairColumns = (rows: UseRow[]): PictureColumn[] => {
  const kcmil = rows.some((r) => isKcmil(r.cu) || isKcmil(r.al));
  return [{ label: 'Wire for', words: true, own: true, w: kcmil ? 1.4 : 1.72 }, { label: 'Copper' }, { label: 'Aluminum', w: kcmil ? 1.32 : 1.14 }];
};
/** The drawings beside the sizes share one scale in a picture: the larger the rating, the smaller the scale. */
const pairScale = (rows: UseRow[]): number => {
  const widest = Math.max(...rows.flatMap((r) => [r.cu, r.al]).map((k) => conductorOf(k).diameterMm / 25.4));
  return Math.min(240, Math.round(56 / widest));
};
function pairTable(rows: UseRow[]): PictureTable {
  return {
    columns: pairColumns(rows),
    rows: rows.map((r) => [r.use, { t: full(r.cu), d: r.cu }, { t: full(r.al), d: r.al, metal: 'al' }]),
    pxPerIn: pairScale(rows),
  };
}

interface LadderSide {
  size: SizeKey;
  /** One figure per column, in amperes; null where the table has none. */
  a: (number | null)[];
}
/** The sizes around the answer with the amps of each column: copper on the left, aluminum on the right, each side its own
 *  sizes. `marks` picks the figures that decide the answer, or the size itself (column -1). */
function ladderTable(title: string, columns: string[], cu: LadderSide[], al: LadderSide[], marks: (side: 'cu' | 'al', size: SizeKey, column: number) => boolean = () => false): PictureTable {
  const cell = (side: 'cu' | 'al', size: SizeKey, column: number, t: string): PictureCell => (marks(side, size, column) ? { t, mark: true } : t);
  const half = (side: 'cu' | 'al', r: LadderSide | undefined): PictureCell[] =>
    r ? [cell(side, r.size, -1, full(r.size)), ...r.a.map((v, k) => (v === null ? null : cell(side, r.size, k, String(v))))] : ['', ...columns.map(() => '')];
  const size = columns.length > 2 ? 1.5 : 1.35;
  return {
    title,
    columns: [
      { label: 'Copper', w: size },
      ...columns.map((label) => ({ label })),
      { label: 'Aluminum', names: true, w: size + 0.3 },
      ...columns.map((label) => ({ label })),
    ],
    rows: Array.from({ length: Math.max(cu.length, al.length) }, (_, k) => [...half('cu', cu[k]), ...half('al', al[k])]),
  };
}
const both = (rows: LadderRow[]): LadderSide[] => rows.map((r) => ({ size: r.size, a: [r.a60, r.a75] }));
const at75 = (rows: LadderRow[]): LadderSide[] => rows.map((r) => ({ size: r.size, a: [r.a75] }));

const NM_60 = `NM cable, or 60${NBSP}°C terminals`;
const ALL_75 = `Single wires, 75${NBSP}°C terminals`;
const GROUND = 'Ground wire';

interface AmpPictureInput {
  ratingA: number;
  rows: UseRow[];
  drawn: Pair;
  drawnFor: string;
  ground: SizeKey;
  ladder: PictureTable;
  notes: string[];
  sub?: string;
  extraDomains?: string[];
}

function ampPicture({ ratingA, rows, drawn, drawnFor, ground, ladder, notes, sub, extraDomains = [] }: AmpPictureInput): ChartPicture {
  return {
    id: `${ratingA}-amp-wire-size-chart`,
    route: `/guides/wire-size-for-${ratingA}-amp`,
    title: [`${ratingA} Amp`, 'Wire Size', 'Chart'],
    sub: sub ?? `Copper and aluminum wire for a ${ratingA} A breaker, NEC 2023`,
    art: {
      kind: 'discs',
      discs: [
        { size: drawn.cu, metal: 'cu', label: full(drawn.cu), note: 'copper' },
        { size: drawn.al, metal: 'al', label: full(drawn.al), note: 'aluminum' },
      ],
      caption: `${drawnFor}, drawn to one scale`,
    },
    tables: [pairTable(rows), ladder],
    notes: [...notes, DISTANCE_NOTE],
    domains: ['nec-310-16', ...extraDomains, 'nec-250-grounding'],
    alt: `${ratingA} amp wire size chart: copper and aluminum wire and the ground wire for a ${ratingA} A breaker under the 2023 NEC, and the amps of the sizes around them, beside ${full(drawn.cu)} copper and ${full(drawn.al)} aluminum drawn to scale`,
    name: `${ratingA} amp wire size chart`,
    // the page's drawing adds the ground wire, which tells one rating from another
    wires: [
      { size: drawn.cu, metal: 'cu' },
      { size: drawn.al, metal: 'al' },
      { size: ground, metal: 'cu', ground: true },
    ],
  };
}

/** The sizes that 240.4(D) limits, with the largest breaker it allows; the answer too where it is a size above them. */
function smallSide(material: Material, answer: SizeKey): LadderSide[] {
  const limited = LIMIT_ROWS.filter((r) => r.material === material).map((r) => ({ size: r.size, a: [r.a60, r.a75, r.maxA] as (number | null)[] }));
  if (limited.some((r) => r.size === answer)) return limited;
  return [...limited, { size: answer, a: [table31016(answer, columnKey(material, 60)), table31016(answer, columnKey(material, 75)), null] }];
}

const smallAmp = (g: { ratingA: number; cu: SizeKey; al: SizeKey; egc: { cu: SizeKey; al: SizeKey } }): ChartPicture =>
  ampPicture({
    ratingA: g.ratingA,
    rows: [
      { use: 'The circuit', cu: g.cu, al: g.al },
      { use: GROUND, cu: g.egc.cu, al: g.egc.al },
    ],
    drawn: g,
    drawnFor: `The wire for ${g.ratingA} A`,
    ground: g.egc.cu,
    ladder: ladderTable(
      'Amps by NEC Table 310.16, and the largest breaker by 240.4(D)',
      [...TWO_COLUMNS, 'Breaker'],
      smallSide('Cu', g.cu),
      smallSide('Al', g.al),
      (side, size, column) => size === g[side] && column === -1,
    ),
    notes: [`Marked: the wire for a ${g.ratingA} A breaker, the same in NM cable and with 75 °C terminals.`],
    extraDomains: ['nec-240-4-d'],
  });

const midAmp = (g: { ratingA: number; nm: { cu: { size: SizeKey }; al: { size: SizeKey } }; c75: { cu: { size: SizeKey }; al: { size: SizeKey } }; egc: { cu: SizeKey; al: SizeKey }; ladder: { cu: LadderRow[]; al: LadderRow[] } }): ChartPicture =>
  ampPicture({
    ratingA: g.ratingA,
    rows: [
      { use: NM_60, cu: g.nm.cu.size, al: g.nm.al.size },
      { use: ALL_75, cu: g.c75.cu.size, al: g.c75.al.size },
      { use: GROUND, cu: g.egc.cu, al: g.egc.al },
    ],
    drawn: { cu: g.nm.cu.size, al: g.nm.al.size },
    drawnFor: `The wire for ${g.ratingA} A in NM cable`,
    ground: g.egc.cu,
    ladder: ladderTable(AMPS_TITLE, TWO_COLUMNS, both(g.ladder.cu), both(g.ladder.al), (side, size, column) => size === [g.nm, g.c75][column]?.[side].size),
    notes: [`Marked: the first size that reaches ${g.ratingA} A in its column.`],
  });

const AMP_100 = ampPicture({
  ratingA: 100,
  sub: 'Copper and aluminum wire for a 100 A subpanel or dwelling service, NEC 2023',
  rows: [
    { use: `Subpanel, 60${NBSP}°C or NM cable`, cu: GUIDE_100.at60.cu.size, al: GUIDE_100.at60.al.size },
    { use: `Subpanel, 75${NBSP}°C terminals`, cu: GUIDE_100.at75.cu.size, al: GUIDE_100.at75.al.size },
    { use: 'Dwelling service', cu: GUIDE_100.service.cu, al: GUIDE_100.service.alCca },
    { use: 'Subpanel’s ground wire', cu: GUIDE_100.egc.table.cu, al: GUIDE_100.egc.table.alCca },
  ],
  drawn: { cu: GUIDE_100.at60.cu.size, al: GUIDE_100.at60.al.size },
  drawnFor: 'The wire for a 100 A subpanel at 60 °C',
  ground: GUIDE_100.egc.table.cu,
  ladder: ladderTable(AMPS_TITLE, TWO_COLUMNS, both(GUIDE_100.ladder.cu), both(GUIDE_100.ladder.al), (side, size, column) => size === [GUIDE_100.at60, GUIDE_100.at75][column]?.[side].size),
  notes: ['Marked: the first size that reaches 100 A in its column. A dwelling service is sized from Table 310.12.'],
  extraDomains: ['nec-310-12'],
});

const AMP_125 = ampPicture({
  ratingA: 125,
  sub: 'Copper and aluminum wire for a 125 A dwelling service or subpanel, NEC 2023',
  rows: [
    { use: 'Dwelling service', cu: GUIDE_125.service.cu, al: GUIDE_125.service.alCca },
    { use: 'Subpanel or other feeder', cu: GUIDE_125.feeder.cu.size, al: GUIDE_125.feeder.al.size },
    { use: 'Feeder’s ground wire', cu: GUIDE_125.egc.cu, al: GUIDE_125.egc.al },
  ],
  drawn: { cu: GUIDE_125.service.cu, al: GUIDE_125.service.alCca },
  drawnFor: 'The wire for a 125 A dwelling service',
  ground: GUIDE_125.egc.cu,
  ladder: ladderTable(AMPS_TITLE, ['75 °C'], at75(GUIDE_125.ladder.cu), at75(GUIDE_125.ladder.al), (side, size, column) => column === 0 && size === GUIDE_125.feeder[side].size),
  notes: ['Marked: the first size that reaches 125 A. A dwelling service is sized from Table 310.12.'],
  extraDomains: ['nec-310-12'],
});

const AMP_200 = ampPicture({
  ratingA: 200,
  sub: 'Copper and aluminum wire for a 200 A dwelling service or feeder, NEC 2023',
  rows: [
    { use: 'Dwelling service', cu: GUIDE_200.cu.dwelling, al: GUIDE_200.al.dwelling },
    { use: 'Other 200 A feeder', cu: GUIDE_200.cu.feeder, al: GUIDE_200.al.feeder },
    { use: 'Feeder’s ground wire', cu: GUIDE_200.egc.table.cu, al: GUIDE_200.egc.table.alCca },
    { use: 'Grounding electrode', cu: GUIDE_200.service.gecForCuService.cu, al: GUIDE_200.service.gecForAlService.alCca },
  ],
  drawn: { cu: GUIDE_200.cu.dwelling, al: GUIDE_200.al.dwelling },
  drawnFor: 'The wire for a 200 A dwelling service',
  ground: GUIDE_200.egc.table.cu,
  ladder: ladderTable(
    AMPS_TITLE,
    ['75 °C'],
    GUIDE_200.cu.ladder.map((r) => ({ size: r.size, a: [r.amps] })),
    GUIDE_200.al.ladder.map((r) => ({ size: r.size, a: [r.amps] })),
    (side, size, column) => column === 0 && size === GUIDE_200[side].feeder,
  ),
  notes: ['Marked: the first size that reaches 200 A. A dwelling service is sized from Table 310.12.'],
  extraDomains: ['nec-310-12'],
});

const AMP_7090: ChartPicture = {
  id: '70-80-90-amp-wire-size-chart',
  route: '/guides/wire-size-for-70-80-90-amp',
  title: ['70, 80, 90', 'Amp Wire', 'Size Chart'],
  sub: 'Copper and aluminum wire for 70, 80 and 90 A breakers, NEC 2023',
  art: {
    kind: 'discs',
    discs: GUIDE_7090.rows.map((r) => ({ size: r.nm.cu.size, metal: 'cu' as const, label: `${r.ratingA}${NBSP}A`, note: full(r.nm.cu.size) })),
    caption: 'Copper at 60 °C for each breaker, drawn to one scale',
  },
  tables: [
    {
      columns: [
        { label: 'Breaker' },
        { label: '60 °C', group: 'Copper, AWG' },
        { label: '75 °C', group: 'Copper, AWG' },
        { label: '60 °C', group: 'Aluminum, AWG' },
        { label: '75 °C', group: 'Aluminum, AWG' },
      ],
      rows: GUIDE_7090.rows.map((r) => [
        `${r.ratingA}${NBSP}A`,
        wire(r.nm.cu.size),
        wire(r.c75.cu.size),
        wire(r.nm.al.size, 'al'),
        wire(r.c75.al.size, 'al'),
      ]),
      pxPerIn: 200,
    },
    ladderTable(AMPS_TITLE, TWO_COLUMNS, both(GUIDE_7090.ladder.cu), both(GUIDE_7090.ladder.al)),
  ],
  notes: ['60 °C: NM cable, or terminals rated 60 °C. 75 °C: single wires with every terminal listed for 75 °C.', DISTANCE_NOTE],
  domains: ['nec-310-16'],
  alt: '70, 80 and 90 amp wire size chart: copper and aluminum wire for each breaker at 60 and 75 °C under the 2023 NEC, and the amps of the sizes around them, beside the copper wires drawn to scale',
  name: '70, 80 and 90 amp wire size chart',
};

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const withArticle = (size: SizeKey): string => `${/^(8|11|18)/.test(size) ? 'an' : 'a'} ${full(size)}`;

/** The page's drawing: the panel's wires without their labels, or null where the panel holds a table or a formula. */
export function pictureDrawing(p: ChartPicture): PictureDrawing | null {
  const { art } = p;
  if (art.kind === 'spiral') return { art, alt: 'Cut copper wires from 4/0 to 40 AWG in a spiral, drawn to one scale' };
  if (art.kind === 'raceway') {
    return {
      art: { kind: 'raceway', wires: art.wires, fillPercent: art.fillPercent },
      alt: `A conduit cut across, with ${COUNT_WORDS[art.wires]} insulated wires that fill ${art.fillPercent} % of it`,
    };
  }
  if (art.kind === 'pull') {
    const n = art.wires.reduce((sum, w) => sum + w.n, 0);
    return { art: { kind: 'pull', inside: art.inside, wires: art.wires }, alt: `A steel conduit cut across with ${COUNT_WORDS[n]} insulated copper wires lying in it, one of them smaller, drawn to scale` };
  }
  if (art.kind === 'depths') {
    const covers = coversOf('nonmetallic', 'any');
    return {
      art: { kind: 'run', places: RUN_PLACES.map((place) => ({ place, inches: covers[place] })) },
      alt: `${METHOD_NAMES.nonmetallic.head} leaving a house and running at its minimum depth under a patio slab, a driveway, a lawn and a street, depths to scale`,
    };
  }
  if (art.kind === 'fan') {
    return {
      art: { kind: 'fan', dims: art.dims, wires: art.wires.map(({ ins }) => ({ ins })) },
      alt: `Twelve wires led out of a conduit and bent at right angles, in ${art.wires.map((w) => w.name.toLowerCase()).join(', ')}, drawn to scale`,
    };
  }
  if (art.kind === 'panel') {
    return {
      art: { kind: 'panel', breakers: art.breakers.length, tripped: art.tripped },
      alt: `An open breaker panel with ${COUNT_WORDS[art.breakers.length]} breakers and their black and red wires: ${COUNT_WORDS[art.breakers.length - 1]} are on, one has tripped`,
    };
  }
  const wires: DrawnWire[] | null = p.wires ?? (art.kind === 'discs' ? art.discs.map(({ size, metal }) => ({ size, metal })) : null);
  if (!wires) return null;
  const list = (items: string[]) => `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
  const metals = { cu: 'copper', al: 'aluminum' };
  const what = wires.every((w) => w.metal === 'cu' && !w.ground)
    ? `${COUNT_WORDS[wires.length]} copper wires, ${list(wires.map((w) => full(w.size)))}`
    : list(wires.map((w) => `${withArticle(w.size)} ${metals[w.metal]} ${w.ground ? 'ground wire' : 'wire'}`));
  return { art: { kind: 'wires', wires }, alt: `The cut ends of ${what}, drawn to one scale` };
}

// ── Wire colors ────────────────────────────────────────────────────────────────

const chipCell = (t: string, ...ins: Insulation[]): PictureCell => ({ t, ins });

const COLOR_CHART: ChartPicture = {
  id: 'wire-color-code-chart',
  route: '/guides/wire-color-code',
  title: ['Wire Color', 'Code Chart'],
  sub: 'What each electrical wire color means in the United States',
  art: {
    kind: 'fan',
    dims: FAN_DIMS,
    wires: WIRE_COLORS.map((c) => ({ name: c.name, ins: c.insulation })),
    jobs: [
      { name: 'hot', n: 7 },
      { name: 'neutral', n: 2 },
      { name: 'ground', n: 3 },
    ],
    caption: '12 AWG wires from a 3/4 in conduit, drawn to scale',
  },
  tables: [
    {
      maxPx: 23,
      columns: [
        { label: 'Wire', words: true, w: 1.62 },
        { label: 'What it is', words: true, w: 2.95 },
        { label: 'Fixed by', words: true, w: 1.35 },
      ],
      rows: COLOR_ROWS.map((r) => [chipCell(r.name, ...r.chips), r.what, r.by]),
    },
  ],
  notes: ['Numbers in the last column are sections of the 2023 NEC. Custom means the code names no color.', 'A color says what a wire should be. Test before you touch it.'],
  domains: ['nec-conductor-colors', 'nec-phase-colors', 'nec-high-leg', 'nec-cord-colors'],
  alt: 'Electrical wire color code chart: what white, gray, green, bare, black, red, blue, brown, orange, yellow and purple wires mean in the United States and whether the NEC or custom fixes it, beside twelve wires drawn in their colors',
  name: 'wire color code chart',
};

const PHASE_BUNDLES = SYSTEM_ROWS.filter((r) => r.id === 'y208' || r.id === 'y480');
const COLOR_WORDS = (list: readonly string[]) => list.join(', ');

const PHASE_CHART: ChartPicture = {
  id: '3-phase-wire-color-code-chart',
  route: '/guides/wire-color-code',
  title: ['3-Phase Wire', 'Color Chart'],
  sub: 'Hot, neutral and ground colors by voltage, and whose rule they are',
  art: {
    kind: 'bundles',
    dims: FAN_DIMS,
    bundles: PHASE_BUNDLES.map((r) => ({
      name: r.name.replace(' V', `${NBSP}V`),
      wires: [...r.phases.map((ins, i) => ({ label: 'ABC'[i], ins: ins as Insulation })), { label: 'N', ins: r.neutral }, { label: 'G', ins: 'green' as const }],
    })),
    caption: 'Phases A, B and C, neutral and ground as custom has them',
  },
  tables: [
    {
      title: 'By voltage, as custom has it',
      maxPx: 24,
      columns: [
        { label: 'System', words: true, w: 1.7 },
        { label: 'Phase A', words: true, w: 1.2 },
        { label: 'Phase B', words: true, w: 1.2 },
        { label: 'Phase C', words: true, w: 1.2 },
        { label: 'Neutral', words: true, w: 1.2 },
      ],
      rows: SYSTEM_ROWS.map((r) => [r.name, ...r.phases.map((c) => (c ? chipCell(c, c) : null)), chipCell(r.neutral, r.neutral)]),
    },
    {
      title: 'By rule: phases A, B, C',
      maxPx: 21,
      columns: [
        { label: 'Whose rule', words: true, w: 1.6 },
        { label: `120/208${NBSP}V`, words: true, own: true, w: 1.75 },
        { label: `277/480${NBSP}V`, words: true, own: true, w: 1.75 },
        { label: 'High leg', words: true, w: 1.05 },
      ],
      rows: PHASE_OWNERS.map((o) => [o.name, chipCell(COLOR_WORDS(o.y208.colors), ...o.y208.colors), chipCell(COLOR_WORDS(o.y480.colors), ...o.y480.colors), o.high ? chipCell(o.high, o.high) : null]),
    },
  ],
  notes: ['The ground is green or bare in every system. The NEC names no phase colors, only orange for the high leg of a 120/240 V delta (110.15).', 'Chicago lists its colors without naming phases. Read the label on the panel before you read the wires.'],
  domains: ['phase-color-owners', 'nec-high-leg'],
  alt: '3-phase wire color code chart: black, red and blue for 120/208 V, brown, orange and yellow for 277/480 V, the orange high leg of a delta system, and the colors seven owners and cities ask for, beside two bundles of wires',
  name: '3-phase wire color chart',
};

const JACKET_CABLES = ['14/2', '14/3', '12/2', '12/3', '10/2', '10/3', '8/2', '8/3'].map((name) => {
  const c = NM_CABLES.find((x) => x.name === name);
  if (!c) throw new Error(`chart pictures: no ${name} cable`);
  return c;
});
const groundIn = (size: SizeKey): number => {
  const c = conductor(size);
  if (!c) throw new Error(`chart pictures: no ${size} AWG`);
  return c.diameterMm / 25.4;
};

const ROMEX_CHART: ChartPicture = {
  id: 'romex-color-code-chart',
  route: '/guides/wire-color-code',
  title: ['Romex Color', 'Code Chart'],
  sub: 'NM-B cable by the color of its jacket, and the wires inside',
  art: {
    kind: 'jackets',
    cables: JACKET_CABLES.map((c) => ({
      name: c.name,
      jacket: c.jacket,
      widthIn: c.widthIn,
      wireIn: c.insulatedIn,
      copperIn: c.copperIn,
      groundIn: groundIn(c.ground),
      wires: c.conductors === 2 ? ['black', 'bare', 'white'] : ['black', 'red', 'white', 'bare'],
    })),
    caption: '14/2: 14 AWG, two insulated wires and a bare ground. Widths to scale.',
  },
  tables: [
    {
      title: 'The jacket tells the wire size',
      maxPx: 27,
      columns: [
        { label: 'Wire size', words: true, w: 1.1 },
        { label: 'Two wires and ground', words: true, w: 1.7 },
        { label: 'Three wires and ground', words: true, w: 1.75 },
        { label: 'Carries', w: 0.9 },
      ],
      rows: CABLE_ROWS.map((r) => [
        full(r.size),
        ...[2, 3].map((n): PictureCell => {
          const c = r.cables.find((x) => x.conductors === n);
          return c ? { t: `${c.name} ${c.jacket}`, ins: [c.jacket], jacket: true } : null;
        }),
        `${r.amps}${NBSP}A`,
      ]),
    },
    {
      title: 'The wires inside',
      maxPx: 25,
      columns: [
        { label: 'Wire', words: true, own: true, w: 1.1 },
        { label: 'Its job', words: true, own: true, w: 3.4 },
      ],
      rows: [
        [chipCell('Black', 'black'), 'Hot'],
        [chipCell('White', 'white'), `Neutral. In a 240${NBSP}V circuit without a neutral it is the second hot wire and has to be taped`],
        [chipCell('Red', 'red'), 'The second hot wire of a cable with three'],
        [chipCell('Bare', 'bare'), 'Ground'],
      ],
    },
  ],
  notes: ['Two-wire jackets of 14 to 10 AWG by NEMA Bulletin 94, the others as Southwire and Cerrowire make them. No code requires the colors: the print on the jacket decides.', `Amps in the 60${NBSP}°C column of Table 310.16, which NM cable is held to.`],
  domains: ['nema-nm-jackets', 'mfr-southwire-nm', 'nec-310-16'],
  alt: 'Romex color code chart: NM-B cable jackets white for 14 AWG, yellow for 12 AWG, orange for 10 AWG and black for 8 and 6 AWG, blue, purple and pink for the three-wire cables, with the wires inside, beside eight cables drawn to scale',
  name: 'Romex cable color chart',
};

// ── The numbers of an electrician exam ─────────────────────────────────────────

/** The rows of the practice test's page in the few words a sheet has room for; the figures in them come from the same rows. */
const SHEET_WORDS: Record<string, string> = {
  depth: 'Space before a panel that faces nothing, grounded parts or live parts; up to {0} to ground always {1}',
  width: 'Least width of that space',
  height: 'Least height of that space',
  handle: 'Highest place for the handle of a switch or breaker',
  sight: 'The most “in sight from” can mean',
  drop: 'Overhead service above a walk, a driveway, a street',
  'eighty-three': 'Of a dwelling’s service rating: what its wires must carry',
  wall: 'No point along a wall is farther from a receptacle',
  counter: 'The same along a kitchen countertop',
  kitchen: 'Small-appliance circuits a dwelling needs at least',
  yoke: 'Load of a receptacle, per yoke',
  lighting: 'Dwelling lighting load per square foot; {0} in the 2026 NEC',
  tier: 'Of that load above {0}, up to {1}',
  range: 'One household range of up to {0}',
  dryer: 'The least a dryer counts for',
  rod: 'Of a ground rod in touch with the soil',
  ohms: 'The most a single rod may measure on its own',
  spacing: 'Least distance between two rods',
  'rod-wire': 'The largest copper wire a rod ever asks for',
  tape: 'From here up, tape may mark a neutral or a ground',
  nm: 'Between the staples of NM cable, and {0} from a box',
  emt: 'Between the straps of EMT, and {0} from a box',
  hole: 'From a bored hole to the edge of the stud',
  free: 'Of free wire left in a box',
  fill: 'Conduit fill for one, two and more than two wires',
  nipple: 'A nipple up to this length: {0} fill, no bundling factor',
  angle: 'Largest conduit, plus the others in its row: angle pull box',
  continuous: 'Wires and breaker for a load of {0} hours or more',
  'motor-wire': 'Wires of one motor, from the code’s table current',
  'motor-breaker': 'Its inverse-time breaker at most, same current',
  overload: 'Its overload device; the higher from service factor {0}',
  heaters: 'Water heater up to {0} gallons, electric heat, car charger',
  notes: 'Voltage drop, branch and with feeder: advice, not a rule',
  'round-up': 'Up to here the next standard breaker above is allowed',
  small: 'Largest breaker on {0}, {1} and {2} copper',
};
const SHEET_REFS: Record<string, string> = { fill: 'Ch. 9, Table 1', nipple: 'Ch. 9, Note 4' };

const figures = (parts: TextPart[]) => parts.filter((p) => typeof p !== 'string').map((p) => partsText([p], formatSize));
const SHEET_ROWS = NUMBER_GROUPS.flatMap((g) => g.rows);
const EXAM_SHEET: ChartPicture = {
  id: 'electrical-code-cheat-sheet',
  route: '/guides/electrician-practice-test',
  title: ['Electrical Code', 'Cheat Sheet'],
  sub: `${SHEET_ROWS.length} numbers of the 2023 NEC worth knowing by heart for an electrician exam`,
  art: {
    kind: 'panel',
    // the topics of the test the page opens with
    breakers: (['wire', 'places', 'appliances', 'grounding', 'conduit', 'drop', 'loads', 'boxes', 'breakers', 'theory'] as const).map((id) => topic(id).name),
    tripped: 2,
    main: '9 of 10 right',
    caption: 'Then test yourself, free and with every answer worked out: wiresizes.com/guides/electrician-practice-test',
  },
  tables: [
    {
      maxPx: 20,
      columns: [
        { label: 'Number', strong: true, w: 1.42 },
        { label: 'What it is', words: true, own: true, w: 4.78 },
        { label: '2023 NEC', words: true, own: true, w: 2.22 },
      ],
      groups: NUMBER_GROUPS.map((g, k) => ({ at: NUMBER_GROUPS.slice(0, k).reduce((n, x) => n + x.rows.length, 0), title: g.title })),
      rows: SHEET_ROWS.map((r) => {
        const words = SHEET_WORDS[r.key];
        // no figure is typed in the words: each comes from the row
        if (!words || /\d/.test(words.replace(/\{\d\}|2026 NEC/g, ''))) throw new Error(`chart pictures: words for ${r.key}`);
        const inWords = figures(r.what);
        if (new Set(words.match(/\{\d\}/g) ?? []).size !== inWords.length) throw new Error(`chart pictures: ${r.key} has ${inWords.length} figures in its words`);
        return [{ t: partsText(r.value, formatSize), v: figures(r.value) }, words.replace(/\{(\d)\}/g, (_, i) => inWords[Number(i)]), SHEET_REFS[r.key] ?? r.ref];
      }),
    },
  ],
  notes: ['Each number is a rule’s plain case. The section beside it has the exceptions.'],
  domains: NUMBER_DOMAINS,
  source: 'NFPA 70 (NEC) 2023, the sections in the last column. Where each was read: wiresizes.com/methodology',
  alt: `Electrical code cheat sheet for the journeyman and master electrician exams: ${SHEET_ROWS.length} numbers of the 2023 NEC with their sections, from working space and receptacles to grounding, conduit fill and motors, beside an open breaker panel`,
  name: 'electrical code cheat sheet',
};

/** Every picture, in the order the script draws them. */
export const CHART_PICTURES: ChartPicture[] = [
  AWG_CHART,
  AMPACITY_CHART,
  BREAKER_CHART,
  GROUND_CHART,
  CONDUIT_CHART,
  CONDUIT_SIZE_CHART,
  BURIAL_CHART,
  BOX_CHART,
  MOTOR_CHART,
  SERVICE_CHART,
  SER_CHART,
  RESISTANCE_CHART,
  KVA_CHART,
  KW_CHART,
  LV_CHART,
  VD_CHART,
  LIGHT_CHART,
  EV_CHART,
  smallAmp(GUIDE_15),
  smallAmp(GUIDE_20),
  smallAmp(GUIDE_30),
  midAmp(GUIDE_40),
  midAmp(GUIDE_50),
  midAmp(GUIDE_60),
  AMP_7090,
  AMP_100,
  AMP_125,
  AMP_200,
  COLOR_CHART,
  PHASE_CHART,
  ROMEX_CHART,
  EXAM_SHEET,
];

const ids = new Set(CHART_PICTURES.map((p) => p.id));
if (ids.size !== CHART_PICTURES.length) throw new Error('chart pictures: two pictures share a file name');

export function chartPicture(id: string): ChartPicture {
  const p = CHART_PICTURES.find((x) => x.id === id);
  if (!p) throw new Error(`chart pictures: no picture ${id}`);
  return p;
}

/** The first picture of a page: the one its structured data and sharing tags name. */
export function pagePicture(route: string): ChartPicture | null {
  return CHART_PICTURES.find((p) => p.route === route) ?? null;
}

/** The picture's source line, from the registry. */
export function pictureSources(p: ChartPicture): string {
  if (p.source) return p.source;
  return p.domains.map((d) => attributionParts(attribution(d).text).short).join('; ');
}

/** Every figure in a picture's tables, once each and without its unit, for the check that the page prints them too. */
export function pictureValues(p: ChartPicture): string[] {
  const tables = [...p.tables, ...(p.art.kind === 'table' ? [p.art.table] : [])];
  const cells = tables.flatMap((t) => t.rows.flatMap((r) => r.filter((_, i) => !t.columns[i].own)));
  const texts = cells.flatMap((c) => (c === null || c === '' ? [] : typeof c === 'string' ? [c] : 'v' in c ? c.v : [c.t]));
  return [...new Set(texts.map((t) => t.replace(/\s(A|ft|AWG|kcmil)$/, '')))];
}
