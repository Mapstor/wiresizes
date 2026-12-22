// data/verified/nec-300-5-2023.json: NEC 2023 Table 300.5(A), minimum cover for underground wiring of 0 to 1000 V ac
// (registry domain nec-300-5-burial; VERIFIED-2023 since WSZ-056: three of NFPA's 2026-cycle public inputs reprint it). First
// the three wiring methods a feeder uses and the five places a garage run meets (WSZ-008f); below them the whole table for the
// burial depth guide: six things to bury, seven places, EMT in column 3 with Note 6 and the row for runs under a building
// with its condition.
import data from '../../../data/verified/nec-300-5-2023.json';

export const NEC_300_5_DOMAIN = 'nec-300-5-burial';

/** The wiring methods, by Table 300.5(A) column. */
export type BurialMethod = 'direct' | 'rmc' | 'nonmetallic';
/** The locations, by Table 300.5(A) row. */
export type BurialPlace = 'general' | 'trench-concrete' | 'slab' | 'dwelling-driveway' | 'street';

export const BURIAL_METHODS: { id: BurialMethod; column: 1 | 2 | 3; label: string; pick: string }[] = [
  { id: 'direct', column: 1, label: 'Cable or conductors buried directly', pick: 'Buried directly' },
  { id: 'nonmetallic', column: 3, label: 'Nonmetallic conduit listed for direct burial', pick: 'Nonmetallic conduit' },
  { id: 'rmc', column: 2, label: 'Rigid or intermediate metal conduit', pick: 'RMC or IMC conduit' },
];

/** label: the place as Table 300.5(A) words it, for lists; pick: the same place in a select box a phone can show whole;
 *  short: the same place in a sentence, without numbers. */
export const BURIAL_PLACES: { id: BurialPlace; row: number; label: string; pick: string; short: string }[] = [
  { id: 'general', row: 1, label: 'Lawn or open ground (any place not listed below)', pick: 'Lawn or open ground', short: 'under open ground' },
  {
    id: 'trench-concrete',
    row: 2,
    label: 'In a trench below 2 in thick concrete or equivalent',
    pick: 'Trench, 2 in concrete',
    short: 'in a trench under concrete',
  },
  {
    id: 'slab',
    row: 4,
    label: 'Under an exterior concrete slab at least 4 in thick with no vehicle traffic, extending at least 6 in past the run',
    pick: 'Under a 4 in slab',
    short: 'under an exterior concrete slab with no vehicle traffic',
  },
  {
    id: 'dwelling-driveway',
    row: 6,
    label: 'Under a one- or two-family dwelling driveway or parking area',
    pick: 'Home driveway or parking',
    short: 'under a dwelling driveway',
  },
  {
    id: 'street',
    row: 5,
    label: 'Under a street, road, alley, or other driveway or parking lot',
    pick: 'Street or other driveway',
    short: 'under a street or other driveway',
  },
];

interface RawRow {
  row: number;
  location: string;
  all_columns_in?: number;
  all_columns_mm?: number;
  [key: string]: unknown;
}

const table = data.table_300_5_A as unknown as { status: string; rows: RawRow[]; notes: Record<string, string> };
if (!table.status.startsWith('VERIFIED-2023')) throw new Error('nec-300-5-2023.json: Table 300.5(A) is not verified as 2023');

export interface Cover {
  inches: number;
  mm: number;
}

function cell(row: RawRow, column: 1 | 2 | 3): Cover {
  const inches = row.all_columns_in ?? row[`col${column}_in`];
  const mm = row.all_columns_mm ?? row[`col${column}_mm`];
  if (typeof inches !== 'number' || typeof mm !== 'number') throw new Error(`Table 300.5(A): no column ${column} value in row ${row.row}`);
  return { inches, mm };
}

/** The minimum cover for a method and a location, Table 300.5(A). */
export function burialCover(method: BurialMethod, place: BurialPlace): Cover {
  const m = BURIAL_METHODS.find((x) => x.id === method);
  const p = BURIAL_PLACES.find((x) => x.id === place);
  if (!m || !p) throw new Error(`Table 300.5(A): unknown ${method} or ${place}`);
  const row = table.rows.find((r) => r.row === p.row);
  if (!row) throw new Error(`Table 300.5(A): no row ${p.row}`);
  return cell(row, m.column);
}

/** Table 300.5(A) Note 1: cover is measured from the top of the cable, conductor or raceway to the top of finished grade. */
export const COVER_NOTE = (() => {
  const n = table.notes['1'];
  if (!n || !n.includes('top surface of any direct-buried conductor, cable, conduit, or other raceway') || !n.includes('finished grade')) {
    throw new Error('nec-300-5-2023.json: Note 1 changed');
  }
  return n;
})();

// ── The whole table (WSZ-056, /guides/conduit-burial-depth) ─────────────────────────────────────────────────────────

/** What can be buried, by Table 300.5(A) column. EMT and nonmetallic raceways share column 3. */
export type BuryWhat = 'direct' | 'nonmetallic' | 'rmc' | 'emt' | 'gfci' | 'low-voltage';
/** Where it runs, by Table 300.5(A) row. */
export type BuryWhere = BurialPlace | 'building' | 'runway';

export const BURY_COLUMN: Record<BuryWhat, 1 | 2 | 3 | 4 | 5> = { direct: 1, rmc: 2, nonmetallic: 3, emt: 3, gfci: 4, 'low-voltage': 5 };
export const BURY_ROW: Record<BuryWhere, number> = { general: 1, 'trench-concrete': 2, building: 3, slab: 4, street: 5, 'dwelling-driveway': 6, runway: 7 };

export interface BuryCover {
  cover: Cover;
  /** Columns 4 and 5 under a slab: a raceway may lie less deep than the cable itself. */
  inRaceway?: Cover;
  /** Under a building, columns 1, 4 and 5: only in a raceway, or Type MC or MI cable identified for direct burial. */
  onlyInRaceway?: true;
}

const inMm = (row: RawRow, key: string): Cover | null => {
  const inches = row[`${key}_in`];
  const mm = row[`${key}_mm`];
  return typeof inches === 'number' && typeof mm === 'number' ? { inches, mm } : null;
};

/** Table 300.5(A)'s minimum cover for anything it lists, anywhere it lists. */
export function buryCover(what: BuryWhat, where: BuryWhere): BuryCover {
  const column = BURY_COLUMN[what];
  const row = table.rows.find((r) => r.row === BURY_ROW[where]);
  if (!row) throw new Error(`Table 300.5(A): no row for ${where}`);
  const cover = inMm(row, 'all_columns') ?? inMm(row, `col${column}`) ?? inMm(row, `col${column}_direct_burial`);
  if (!cover) throw new Error(`Table 300.5(A): no cover for ${what} ${where}`);
  const inRaceway = inMm(row, `col${column}_in_raceway`);
  const held = (row.qualifier_columns as number[] | undefined)?.includes(column);
  return { cover, ...(inRaceway ? { inRaceway } : {}), ...(held ? { onlyInRaceway: true as const } : {}) };
}

function rule<K extends 'rule_300_5_D' | 'rule_300_5_G' | 'rule_300_5_J' | 'uf_cable'>(key: K) {
  const r = data[key];
  if (!/VERIFIED-2023/.test(r.status)) throw new Error(`nec-300-5-2023.json: ${key} is not verified as 2023`);
  return r;
}

/** 300.5(D)(3): the warning ribbon over buried service conductors. */
export const RIBBON = (() => {
  const r = rule('rule_300_5_D').warning_ribbon;
  return { above: { inches: r.above_in, mm: r.above_mm }, from: { inches: r.from_depth_in, mm: r.from_depth_mm } };
})();
/** Conductors coming out of the ground: protected from this far below grade (two states' guides to the 2023 code). */
export const PROTECT_FROM_IN: number = rule('rule_300_5_D').values.protection_from_below_grade_in;
rule('rule_300_5_G');
rule('rule_300_5_J');
rule('uf_cable');

/** The concrete Notes 2 and 5 ask for, and the slab and trench of rows 2 and 4, in. */
export const CONCRETE = { trench: 2, slab: 4, slabPast: 6, overRock: 2 } as const;
if (!/2 in\./.test(table.notes['5']) || !/2 in\./.test(table.notes['2'])) throw new Error('nec-300-5-2023.json: Notes 2 and 5 changed');

/** The section's number in the 2026 edition. */
export const EDITION_2026 = data.edition_2026;
